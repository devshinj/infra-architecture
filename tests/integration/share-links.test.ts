import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { diagrams, diagramVersions, explanations, flows, projects, shareLinks, users } from "@/db/schema";
import { SHARE_LIMITS, SHARE_MESSAGES, SHARE_TOKEN_RE } from "@/domain/share";
import type { ShareSnapshot } from "@/domain/share";
import { env } from "@/env";
import { NotFoundError, ValidationError } from "@/server/projects";
import { createShareLink, findUsableLink, listShareLinks, previewShareLink, revokeShareLink } from "@/server/share";

const flowData = (id: string) => ({ id, name: id, steps: [] }) as never;

async function seed(name: string, kind: "infra" | "sequence" = "infra") {
  const [u] = await db.insert(users).values({ username: name, email: `${name}@b.co`, passwordHash: "x" }).returning();
  const [p] = await db.insert(projects).values({ ownerId: u.id, name: "p" }).returning();
  const [d] = await db.insert(diagrams).values({ projectId: p.id, name: "d", kind }).returning();
  const state =
    kind === "infra"
      ? { groups: {}, nodes: { n1: { id: "n1", label: "A" }, n2: { id: "n2", label: "B" } }, edges: { e1: { id: "e1" } }, assumptions: {} }
      : { format: "mermaid", text: "a->b\n\nb->c\n" };
  await db.insert(diagramVersions).values({ diagramId: d.id, number: 1, state: state as never, source: "import" });
  return { u, d };
}

const tokenOf = (url: string) => url.split("/share/")[1];
const snapOf = async (url: string) => {
  const [r] = await db.select().from(shareLinks).where(eq(shareLinks.token, tokenOf(url)));
  return r;
};

describe("공유 링크 만들기", () => {
  test("만든 순간을 고정한다", async () => {
    const { u, d } = await seed("sl1");
    await db.insert(flows).values([
      { diagramId: d.id, key: "f1", data: flowData("f1"), source: "ai", createdAt: new Date(Date.now() - 2000) },
      { diagramId: d.id, key: "f2", data: flowData("f2"), source: "user", reviewed: true, createdAt: new Date(Date.now() - 1000) },
    ]);
    await db.insert(explanations).values({ diagramId: d.id, targetKind: "node", targetId: "n1", signature: "s", data: { summary: "x" } as never });
    await db.update(diagrams).set({ pinnedPositions: { n1: { x: 1, y: 2 } } }).where(eq(diagrams.id, d.id));
    const link = await createShareLink(u.id, d.id);
    expect(tokenOf(link.url)).toMatch(SHARE_TOKEN_RE);
    await db.insert(diagramVersions).values({ diagramId: d.id, number: 2, state: { groups: {}, nodes: {}, edges: {}, assumptions: {} }, source: "import" });
    await db.delete(flows).where(eq(flows.diagramId, d.id));
    await db.update(diagrams).set({ pinnedPositions: {} }).where(eq(diagrams.id, d.id));
    const row = await snapOf(link.url);
    const s = row.snapshot as ShareSnapshot;
    expect(Object.keys((s.state as { nodes: object }).nodes)).toEqual(["n1", "n2"]);
    expect(s.flows.map((f) => f.key)).toEqual(["f1", "f2"]);
    expect(s.flows[1]).toMatchObject({ source: "user", reviewed: true });
    expect(s.pinnedPositions).toEqual({ n1: { x: 1, y: 2 } });
    expect(s.explanations).toHaveLength(1);
    expect(s.counts).toEqual({ nodes: 2, edges: 1, flows: 2, lines: 0 });
    expect(row.expiresAt.getTime() - Date.now()).toBeGreaterThan(6.9 * 86_400_000);
  });

  test("남의 구성도로 만들면 NotFoundError", async () => {
    const { d } = await seed("sl2");
    const other = await seed("sl2b");
    await expect(createShareLink(other.u.id, d.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(createShareLink(other.u.id, "nope")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("살아 있는 링크 10개면 11번째는 tooManyLinks, 하나 멈추면 다시 된다", async () => {
    const { u, d } = await seed("sl3");
    const made = [];
    for (let i = 0; i < SHARE_LIMITS.perDiagram; i++) made.push(await createShareLink(u.id, d.id));
    await expect(createShareLink(u.id, d.id)).rejects.toThrow(SHARE_MESSAGES.tooManyLinks);
    await expect(createShareLink(u.id, d.id)).rejects.toBeInstanceOf(ValidationError);
    await revokeShareLink(u.id, made[0].id);
    await expect(createShareLink(u.id, d.id)).resolves.toBeDefined();
  });

  test("동시에 만들어도 10개를 넘지 않는다", async () => {
    const { u, d } = await seed("sl3c");
    await Promise.allSettled(Array.from({ length: 14 }, () => createShareLink(u.id, d.id)));
    expect((await listShareLinks(u.id, d.id)).length).toBe(SHARE_LIMITS.perDiagram);
  });

  test("스냅숏이 1MB 를 넘으면 tooBig", async () => {
    const { u, d } = await seed("sl4");
    const big = "x".repeat(1_100_000);
    await db.insert(diagramVersions).values({
      diagramId: d.id,
      number: 2,
      state: { groups: {}, nodes: { n1: { id: "n1", label: big } }, edges: {}, assumptions: {} } as never,
      source: "import",
    });
    await expect(createShareLink(u.id, d.id)).rejects.toThrow(SHARE_MESSAGES.tooBig);
  });

  test("글 다이어그램 링크: lines 수, flows/explanations 비어 있음", async () => {
    const { u, d } = await seed("sl5", "sequence");
    const link = await createShareLink(u.id, d.id);
    const s = (await snapOf(link.url)).snapshot as ShareSnapshot;
    expect(s.counts).toEqual({ nodes: 0, edges: 0, flows: 0, lines: 2 });
    expect(s.flows).toEqual([]);
    expect(s.explanations).toEqual([]);
    expect(s.pinnedPositions).toEqual({});
  });
});

describe("목록·멈추기", () => {
  test("목록은 살아 있는 것만 최신순, url 은 APP_URL/share/<token>", async () => {
    const { u, d } = await seed("sl6");
    const a = await createShareLink(u.id, d.id);
    const b = await createShareLink(u.id, d.id);
    const c = await createShareLink(u.id, d.id);
    await db.update(shareLinks).set({ createdAt: new Date(Date.now() - 3000) }).where(eq(shareLinks.id, a.id));
    await db.update(shareLinks).set({ createdAt: new Date(Date.now() - 2000) }).where(eq(shareLinks.id, b.id));
    await db.update(shareLinks).set({ createdAt: new Date(Date.now() - 1000), expiresAt: new Date(Date.now() - 1) }).where(eq(shareLinks.id, c.id));
    const list = await listShareLinks(u.id, d.id);
    expect(list.map((l) => l.id)).toEqual([b.id, a.id]);
    expect(list[0].url).toBe(`${env.APP_URL}/share/${tokenOf(list[0].url)}`);
    expect(list[0].receivedCount).toBe(0);
    await expect(listShareLinks((await seed("sl6b")).u.id, d.id)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("남의 링크 멈추기는 NotFoundError, 내 링크 멈추면 목록에서 빠지고 미리보기 null", async () => {
    const { u, d } = await seed("sl7");
    const other = await seed("sl7b");
    const link = await createShareLink(u.id, d.id);
    await expect(revokeShareLink(other.u.id, link.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(revokeShareLink(u.id, "nope")).rejects.toBeInstanceOf(NotFoundError);
    await expect(revokeShareLink(u.id, "00000000-0000-4000-8000-000000000000")).rejects.toBeInstanceOf(NotFoundError);
    expect(await previewShareLink(tokenOf(link.url))).not.toBeNull();
    await revokeShareLink(u.id, link.id);
    expect(await listShareLinks(u.id, d.id)).toEqual([]);
    expect(await previewShareLink(tokenOf(link.url))).toBeNull();
  });
});

describe("미리보기", () => {
  test("이름·종류·보낸 사람·수·만료, 쓸 수 없는 링크는 null", async () => {
    const { u, d } = await seed("sl8");
    const link = await createShareLink(u.id, d.id);
    const t = tokenOf(link.url);
    const p = await previewShareLink(t);
    expect(p).toMatchObject({ name: "d", kind: "infra", senderName: "sl8", counts: { nodes: 2, edges: 1, flows: 0, lines: 0 } });
    expect(p?.expiresAt.getTime()).toBe(link.expiresAt.getTime());

    expect(await previewShareLink("short")).toBeNull();
    expect(await previewShareLink("A".repeat(43))).toBeNull();

    await db.update(shareLinks).set({ expiresAt: new Date(Date.now() - 1) }).where(eq(shareLinks.id, link.id));
    expect(await previewShareLink(t)).toBeNull();
    await db.update(shareLinks).set({ expiresAt: new Date(Date.now() + 100_000) }).where(eq(shareLinks.id, link.id));
    expect(await previewShareLink(t)).not.toBeNull();
    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, u.id));
    expect(await previewShareLink(t)).toBeNull();
    expect(await findUsableLink(t)).toBeNull();
  });

  test("미리보기는 아무것도 바꾸지 않는다", async () => {
    const { u, d } = await seed("sl9");
    const link = await createShareLink(u.id, d.id);
    await previewShareLink(tokenOf(link.url));
    await previewShareLink(tokenOf(link.url));
    const row = await snapOf(link.url);
    expect(row.receivedCount).toBe(0);
    const found = await findUsableLink(tokenOf(link.url));
    expect(found?.senderName).toBe("sl9");
  });
});
