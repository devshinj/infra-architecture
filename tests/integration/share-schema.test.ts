import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { diagrams, projects, shareLinks, users } from "@/db/schema";
import type { ShareSnapshot } from "@/domain/share";

const snapshot: ShareSnapshot = {
  v: 1,
  name: "x",
  kind: "infra",
  layoutDirection: "down",
  state: { groups: {}, nodes: {}, edges: {}, assumptions: {} },
  flows: [],
  pinnedPositions: {},
  explanations: [],
  counts: { nodes: 0, edges: 0, flows: 0, lines: 0 },
};

async function seed(name: string) {
  const [u] = await db.insert(users).values({ username: name, email: `${name}@b.co`, passwordHash: "x" }).returning();
  const [p] = await db.insert(projects).values({ ownerId: u.id, name: "p" }).returning();
  const [d] = await db.insert(diagrams).values({ projectId: p.id, name: "d" }).returning();
  return { u, d };
}
const future = () => new Date(Date.now() + 86_400_000);

describe("공유 링크 스키마(0018)", () => {
  test("기본값: receivedCount 0, revokedAt null", async () => {
    const { u, d } = await seed("sh1");
    const [r] = await db
      .insert(shareLinks)
      .values({ token: "t-sh1", diagramId: d.id, createdBy: u.id, expiresAt: future(), snapshot })
      .returning();
    expect(r).toMatchObject({ receivedCount: 0, revokedAt: null });
  });

  test("같은 token 은 unique 위반", async () => {
    const { u, d } = await seed("sh2");
    const v = { token: "t-sh2", diagramId: d.id, createdBy: u.id, expiresAt: future(), snapshot };
    await db.insert(shareLinks).values(v);
    await expect(db.insert(shareLinks).values(v)).rejects.toThrow();
  });

  test("다이어그램을 지우면 줄이 사라진다", async () => {
    const { u, d } = await seed("sh3");
    await db.insert(shareLinks).values({ token: "t-sh3", diagramId: d.id, createdBy: u.id, expiresAt: future(), snapshot });
    await db.delete(diagrams).where(eq(diagrams.id, d.id));
    expect(await db.select().from(shareLinks).where(eq(shareLinks.token, "t-sh3"))).toHaveLength(0);
  });

  test("만든 사용자를 지워도 줄이 사라진다", async () => {
    const { u, d } = await seed("sh4");
    await db.insert(shareLinks).values({ token: "t-sh4", diagramId: d.id, createdBy: u.id, expiresAt: future(), snapshot });
    await db.delete(users).where(eq(users.id, u.id));
    expect(await db.select().from(shareLinks).where(eq(shareLinks.token, "t-sh4"))).toHaveLength(0);
  });
});
