import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { diagrams, turnLogs, users } from "@/db/schema";
import { startTurnLog } from "@/server/chat/turnLog";
import { purgeTurnLogs, writeTurnLog } from "@/server/turnLogs";

import { makeOwnedDiagram } from "./helpers";

afterEach(() => vi.restoreAllMocks());

describe("turn_logs", () => {
  test("writeTurnLog inserts one row", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { userId, diagramId } = await makeOwnedDiagram();
    const rec = startTurnLog("chat", userId, diagramId);
    rec.set({ route: "draw", status: "complete", intent: "draw", applied: 3, retried: false, skipCounts: { a: 2 }, clefConfidence: 0.5, version: 4 });
    await writeTurnLog(rec);
    const rows = await db.select().from(turnLogs).where(eq(turnLogs.userId, userId));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      kind: "chat",
      diagramId,
      route: "draw",
      status: "complete",
      intent: "draw",
      applied: 3,
      retried: false,
      skipCounts: { a: 2 },
      clefConfidence: 0.5,
      version: 4,
      rejectReason: null,
      error: null,
    });
    expect(rows[0].totalMs).toBeGreaterThanOrEqual(0);
  });

  test("writeTurnLog swallows a foreign key failure", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { userId } = await makeOwnedDiagram();
    const rec = startTurnLog("chat", userId, randomUUID());
    await expect(writeTurnLog(rec)).resolves.toBeUndefined();
    expect(err).toHaveBeenCalledTimes(1);
    // insert 가 실패해도 [turn] 줄은 남는다.
    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0]![0]).toBe("[turn]");
    expect(await db.select().from(turnLogs).where(eq(turnLogs.userId, userId))).toHaveLength(0);
  });

  test("purgeTurnLogs deletes rows older than 90 days only", async () => {
    const { userId, diagramId } = await makeOwnedDiagram();
    const day = 24 * 60 * 60 * 1000;
    const base = { userId, diagramId, kind: "chat" as const, route: "none" as const, status: "complete" as const, totalMs: 1 };
    await db.insert(turnLogs).values([
      { ...base, createdAt: new Date(Date.now() - 91 * day) },
      { ...base, createdAt: new Date(Date.now() - 89 * day) },
    ]);
    // 같은 DB 에 다른 테스트의 행이 있을 수 있어 이 사용자 몫만 본다.
    const deleted = await purgeTurnLogs();
    expect(deleted).toBeGreaterThanOrEqual(1);
    const left = await db.select().from(turnLogs).where(eq(turnLogs.userId, userId));
    expect(left).toHaveLength(1);
    expect(Date.now() - left[0].createdAt.getTime()).toBeLessThan(90 * day);
  });

  test("deleting the diagram keeps the row with null diagram_id; deleting the user removes it", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { userId, diagramId } = await makeOwnedDiagram();
    const rec = startTurnLog("ask", userId, diagramId);
    rec.set({ status: "complete" });
    await writeTurnLog(rec);
    await db.delete(diagrams).where(eq(diagrams.id, diagramId));
    const kept = await db.select().from(turnLogs).where(eq(turnLogs.userId, userId));
    expect(kept).toHaveLength(1);
    expect(kept[0].diagramId).toBeNull();
    await db.delete(users).where(eq(users.id, userId));
    expect(await db.select().from(turnLogs).where(eq(turnLogs.userId, userId))).toHaveLength(0);
  });
});
