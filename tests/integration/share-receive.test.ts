import { and, eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { authAttempts, diagrams, diagramVersions, explanations, flows, projects, shareLinks, users } from "@/db/schema";
import { signatureOf } from "@/domain/explain";
import { RECEIVED_PROJECT_NAME, SHARE_MESSAGES } from "@/domain/share";
import type { DiagramState } from "@/domain/types";
import { MESSAGES } from "@/server/auth/rules";
import { NotFoundError, ValidationError } from "@/server/projects";
import { listFlows } from "@/server/flows";
import { createShareLink, receiveShareLink, revokeShareLink } from "@/server/share";

const tokenOf = (url: string) => url.split("/share/")[1];
const flowData = (id: string) => ({ id, name: id, steps: [] }) as never;

const infraState = {
  groups: {},
  nodes: { n1: { id: "n1", kind: "server", label: "A", attrs: {} }, n2: { id: "n2", kind: "db", label: "B", attrs: {} } },
  edges: { e1: { id: "e1", from: "n1", to: "n2", edgeKind: "link" } },
  assumptions: {},
};

async function mkUser(name: string) {
  const [u] = await db.insert(users).values({ username: name, email: `${name}@b.co`, passwordHash: "x" }).returning();
  return u;
}

async function seed(name: string, kind: "infra" | "sequence" = "infra") {
  const u = await mkUser(name);
  const [p] = await db.insert(projects).values({ ownerId: u.id, name: "p" }).returning();
  const [d] = await db.insert(diagrams).values({ projectId: p.id, name: "원본", kind, layoutDirection: "right" }).returning();
  const state = kind === "infra" ? infraState : { format: "mermaid", text: "a->b\nb->c\n" };
  await db.insert(diagramVersions).values({ diagramId: d.id, number: 1, state: state as never, source: "import" });
  return { u, d };
}

async function seedInfraDetail(dId: string) {
  await db.insert(flows).values([
    { diagramId: dId, key: "f1", data: flowData("f1"), source: "ai" },
    { diagramId: dId, key: "f2", data: flowData("f2"), source: "user", reviewed: true },
  ]);
  const sig = signatureOf(infraState as unknown as DiagramState, "node", "n1")!;
  await db.insert(explanations).values({ diagramId: dId, targetKind: "node", targetId: "n1", signature: sig, data: { summary: "x" } as never });
  await db.update(diagrams).set({ pinnedPositions: { n1: { x: 1, y: 2 } } }).where(eq(diagrams.id, dId));
}

const countDiagrams = async (userId: string) =>
  (await db.select({ id: diagrams.id }).from(diagrams).innerJoin(projects, eq(projects.id, diagrams.projectId)).where(eq(projects.ownerId, userId))).length;

describe("공유 링크로 받기", () => {
  test("받으면 「받은 구성도」에 같은 상태·흐름·고정 위치·설명·배치 방향·종류로 생기고 받은 수가 오른다", async () => {
    const { u, d } = await seed("rc1");
    await seedInfraDetail(d.id);
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc1me");
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });

    const [p] = await db.select().from(projects).where(eq(projects.id, r.projectId));
    expect(p).toMatchObject({ ownerId: me.id, name: RECEIVED_PROJECT_NAME });
    const [nd] = await db.select().from(diagrams).where(eq(diagrams.id, r.diagramId));
    expect(nd).toMatchObject({ name: "원본", kind: "infra", layoutDirection: "right", pinnedPositions: { n1: { x: 1, y: 2 } } });
    const [v] = await db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, r.diagramId));
    expect(v.state).toEqual(infraState);
    expect(v.source).toBe("import");
    const fl = await db.select().from(flows).where(eq(flows.diagramId, r.diagramId));
    expect(fl.map((f) => [f.key, f.source, f.reviewed]).sort()).toEqual([["f1", "ai", false], ["f2", "user", true]]);
    expect(await db.select().from(explanations).where(eq(explanations.diagramId, r.diagramId))).toHaveLength(1);
    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    expect(row.receivedCount).toBe(1);
  });

  test("「받은 구성도」가 있으면 재사용하고, 두 번 받으면 '이름 사본' 으로 하나 더 생긴다", async () => {
    const { u, d } = await seed("rc2");
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc2me");
    const a = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    const b = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    expect(b.projectId).toBe(a.projectId);
    const names = (await db.select({ n: diagrams.name }).from(diagrams).where(eq(diagrams.projectId, a.projectId))).map((x) => x.n).sort();
    expect(names).toEqual(["원본", "원본 사본"]);
    expect(await db.select().from(projects).where(and(eq(projects.ownerId, me.id)))).toHaveLength(1);
  });

  test("고른 내 프로젝트에 넣는다, 남의 프로젝트 id 는 NotFoundError 이고 아무것도 생기지 않는다", async () => {
    const { u, d } = await seed("rc3");
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc3me");
    const [mine] = await db.insert(projects).values({ ownerId: me.id, name: "내것" }).returning();
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "project", projectId: mine.id });
    expect(r.projectId).toBe(mine.id);

    const [others] = await db.select().from(projects).where(eq(projects.ownerId, u.id));
    const before = await countDiagrams(me.id);
    await expect(receiveShareLink(me.id, tokenOf(link.url), { kind: "project", projectId: others.id })).rejects.toBeInstanceOf(NotFoundError);
    expect(await countDiagrams(me.id)).toBe(before);
    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    expect(row.receivedCount).toBe(1);
  });

  test("받은 복사본을 고치거나 지워도 원본과 스냅숏은 그대로(행을 공유하지 않음)", async () => {
    const { u, d } = await seed("rc4");
    await seedInfraDetail(d.id);
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc4me");
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    await db.update(flows).set({ reviewed: true }).where(eq(flows.diagramId, r.diagramId));
    await db.delete(diagrams).where(eq(diagrams.id, r.diagramId));
    expect(await db.select().from(flows).where(eq(flows.diagramId, d.id))).toHaveLength(2);
    expect((await db.select().from(flows).where(and(eq(flows.diagramId, d.id), eq(flows.key, "f1"))))[0].reviewed).toBe(false);
    expect(await db.select().from(explanations).where(eq(explanations.diagramId, d.id))).toHaveLength(1);
    const again = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    expect(await db.select().from(flows).where(eq(flows.diagramId, again.diagramId))).toHaveLength(2);
  });

  test("멈춘·만료·없는 링크·만든 사람 멈춤은 unusable, 아무것도 생기지 않는다", async () => {
    const { u, d } = await seed("rc5");
    const me = await mkUser("rc5me");
    const expired = await createShareLink(u.id, d.id);
    await db.update(shareLinks).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(shareLinks.id, expired.id));
    const revoked = await createShareLink(u.id, d.id);
    await revokeShareLink(u.id, revoked.id);
    const suspendedLink = await createShareLink(u.id, d.id);
    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, u.id));
    const missing = "A".repeat(43);
    for (const t of [tokenOf(expired.url), tokenOf(revoked.url), tokenOf(suspendedLink.url), missing, "bad"]) {
      await expect(receiveShareLink(me.id, t, { kind: "received" })).rejects.toThrow(SHARE_MESSAGES.unusable);
    }
    expect(await countDiagrams(me.id)).toBe(0);
    expect(await db.select().from(projects).where(eq(projects.ownerId, me.id))).toHaveLength(0);
    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, expired.id));
    expect(row.receivedCount).toBe(0);
  });

  test("flows_suggested_at 이 채워져 있고, 첫 버전 summary 에 보낸 사람 아이디", async () => {
    const { u, d } = await seed("rc6");
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc6me");
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    const [nd] = await db.select().from(diagrams).where(eq(diagrams.id, r.diagramId));
    expect(nd.flowsSuggestedAt).not.toBeNull();
    const [v] = await db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, r.diagramId));
    expect(v.summary).toBe("공유 링크로 받음(rc6)");
    expect(v.number).toBe(1);
  });

  test("설명 signature 가 그대로라 받은 상태로 다시 계산한 서명과 같다", async () => {
    const { u, d } = await seed("rc7");
    await seedInfraDetail(d.id);
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc7me");
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    const [v] = await db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, r.diagramId));
    const [e] = await db.select().from(explanations).where(eq(explanations.diagramId, r.diagramId));
    expect(e.signature).toBe(signatureOf(v.state as DiagramState, "node", "n1"));
  });

  test("받기 31번째는 tooManyAttempts", async () => {
    const { u, d } = await seed("rc8");
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc8me");
    for (let i = 0; i < 30; i++) await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    await expect(receiveShareLink(me.id, tokenOf(link.url), { kind: "received" })).rejects.toThrow(MESSAGES.tooManyAttempts);
    expect(await countDiagrams(me.id)).toBe(30);
  });

  test("실패한 받기는 한도를 쓰지 않는다", async () => {
    const me = await mkUser("rc8b");
    await expect(receiveShareLink(me.id, "A".repeat(43), { kind: "received" })).rejects.toBeInstanceOf(ValidationError);
    expect(await db.select().from(authAttempts).where(eq(authAttempts.key, `share:receive:${me.id}`))).toHaveLength(0);
  });

  test("글 다이어그램 링크도 받는다(글 그대로, 흐름 없음)", async () => {
    const { u, d } = await seed("rc9", "sequence");
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc9me");
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    const [nd] = await db.select().from(diagrams).where(eq(diagrams.id, r.diagramId));
    expect(nd.kind).toBe("sequence");
    const [v] = await db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, r.diagramId));
    expect(v.state).toEqual({ format: "mermaid", text: "a->b\nb->c\n" });
    expect(await db.select().from(flows).where(eq(flows.diagramId, r.diagramId))).toHaveLength(0);
  });

  test("중간에 실패하면 만든 구성도·프로젝트·받은 수가 남지 않는다", async () => {
    const { u, d } = await seed("rc10");
    const link = await createShareLink(u.id, d.id);
    // 스냅숏의 흐름 key 를 중복시켜 흐름 삽입에서 실패하게 한다.
    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    const snap = row.snapshot;
    const f = { key: "dup", data: flowData("dup"), source: "ai" as const, reviewed: false };
    await db.update(shareLinks).set({ snapshot: { ...snap, flows: [f, f] } }).where(eq(shareLinks.id, link.id));
    const me = await mkUser("rc10me");
    await expect(receiveShareLink(me.id, tokenOf(link.url), { kind: "received" })).rejects.toThrow();
    expect(await countDiagrams(me.id)).toBe(0);
    expect(await db.select().from(projects).where(eq(projects.ownerId, me.id))).toHaveLength(0);
    const [after] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    expect(after.receivedCount).toBe(0);
  });

  test("받은 흐름은 원래 만든 순서 그대로 listFlows 에 나온다(정렬 없이)", async () => {
    const { u, d } = await seed("rc11");
    const keys = Array.from({ length: 8 }, (_, i) => `f${i}`);
    const t0 = Date.now() - 100_000;
    await db.insert(flows).values(keys.map((k, i) => ({ diagramId: d.id, key: k, data: flowData(k), source: "ai" as const, createdAt: new Date(t0 + i * 1000) })));
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc11me");
    const r = await receiveShareLink(me.id, tokenOf(link.url), { kind: "received" });
    expect((await listFlows(me.id, r.diagramId)).map((f) => f.id)).toEqual(keys);
  });

  test("프로젝트 id 모양이 틀리면 NotFoundError 이고 아무것도 생기지 않는다", async () => {
    const { u, d } = await seed("rc12");
    const link = await createShareLink(u.id, d.id);
    const me = await mkUser("rc12me");
    await expect(receiveShareLink(me.id, tokenOf(link.url), { kind: "project", projectId: "not-a-uuid" })).rejects.toBeInstanceOf(NotFoundError);
    expect(await countDiagrams(me.id)).toBe(0);
    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    expect(row.receivedCount).toBe(0);
  });

  test("스냅숏 버전이 1 이 아니면 쓸 수 없는 링크로 본다", async () => {
    const { u, d } = await seed("rc13");
    const link = await createShareLink(u.id, d.id);
    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    await db.update(shareLinks).set({ snapshot: { ...row.snapshot, v: 2 } as never }).where(eq(shareLinks.id, link.id));
    const me = await mkUser("rc13me");
    await expect(receiveShareLink(me.id, tokenOf(link.url), { kind: "received" })).rejects.toThrow(SHARE_MESSAGES.unusable);
    expect(await countDiagrams(me.id)).toBe(0);
    const [after] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    expect(after.receivedCount).toBe(0);
  });
});
