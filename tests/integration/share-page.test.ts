import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { diagrams, diagramVersions, projects, shareLinks, users } from "@/db/schema";
import { previewShareLink, createShareLink } from "@/server/share";

const tokenOf = (url: string) => url.split("/share/")[1];

describe("받는 화면의 미리보기", () => {
  test("미리보기는 아무것도 바꾸지 않는다", async () => {
    const [u] = await db.insert(users).values({ username: "pg1", email: "pg1@b.co", passwordHash: "x" }).returning();
    const [me] = await db.insert(users).values({ username: "pg1me", email: "pg1me@b.co", passwordHash: "x" }).returning();
    const [p] = await db.insert(projects).values({ ownerId: u.id, name: "p" }).returning();
    const [d] = await db.insert(diagrams).values({ projectId: p.id, name: "원본", kind: "infra" }).returning();
    await db.insert(diagramVersions).values({
      diagramId: d.id,
      number: 1,
      state: { groups: {}, nodes: { n1: { id: "n1", kind: "server", label: "A", attrs: {} } }, edges: {}, assumptions: {} } as never,
      source: "import",
    });
    const link = await createShareLink(u.id, d.id);

    const before = { diagrams: (await db.select().from(diagrams)).length, projects: (await db.select().from(projects)).length };
    const pv = await previewShareLink(tokenOf(link.url));
    expect(pv).toMatchObject({ name: "원본", kind: "infra", senderName: "pg1", counts: { nodes: 1, edges: 0, flows: 0, lines: 0 } });
    await previewShareLink(tokenOf(link.url));

    const [row] = await db.select().from(shareLinks).where(eq(shareLinks.id, link.id));
    expect(row.receivedCount).toBe(0);
    expect((await db.select().from(diagrams)).length).toBe(before.diagrams);
    expect((await db.select().from(projects)).length).toBe(before.projects);
    expect((await db.select().from(projects).where(eq(projects.ownerId, me.id))).length).toBe(0);
  });

  test("쓸 수 없거나 모양이 틀린 토큰은 null", async () => {
    expect(await previewShareLink("x")).toBeNull();
    expect(await previewShareLink("A".repeat(43))).toBeNull();
  });
});
