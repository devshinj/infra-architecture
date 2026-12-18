import { describe, expect, test } from "vitest";

import { LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { NotFoundError, ValidationError } from "@/server/projects";
import { endStatus, errorText, guideLogFields, rejectReasonOf, startTurnLog } from "@/server/chat/turnLog";

const U = "00000000-0000-0000-0000-000000000001";
const D = "00000000-0000-0000-0000-000000000002";

function clock() {
  let t = 1000;
  return { now: () => t, tick: (ms: number) => (t += ms) };
}

describe("turnLog", () => {
  test("endStatus splits timeout from user abort", () => {
    const outer = new AbortController();
    const timeout = new AbortController();
    expect(endStatus("aborted", outer.signal, timeout.signal)).toBe("aborted");
    timeout.abort();
    expect(endStatus("aborted", outer.signal, timeout.signal)).toBe("timeout");
    outer.abort();
    expect(endStatus("aborted", outer.signal, timeout.signal)).toBe("aborted");
    expect(endStatus("complete", outer.signal, timeout.signal)).toBe("complete");
    expect(endStatus("error", outer.signal, timeout.signal)).toBe("error");
  });

  test("guideLogFields records the learning outcome, splitting timeout from user abort", () => {
    const outer = new AbortController();
    const timeout = new AbortController();
    const s = [outer.signal, timeout.signal] as const;
    expect(guideLogFields({ handled: true, status: "complete", version: 4 }, ...s)).toEqual({ route: "guide", status: "complete", version: 4 });
    expect(guideLogFields({ handled: true, status: "complete", version: null }, ...s)).toEqual({ route: "guide", status: "complete", version: null });
    expect(guideLogFields({ handled: true, status: "error", version: null, error: "guide broken" }, ...s)).toEqual({ route: "guide", status: "error", version: null, error: "guide broken" });
    expect(guideLogFields({ handled: true, status: "stale", version: null, error: "StaleVersionError: x" }, ...s)).toEqual({ route: "guide", status: "stale", version: null, error: "StaleVersionError: x" });
    expect(guideLogFields({ handled: true, status: "aborted", version: null }, ...s)).toEqual({ route: "guide", status: "aborted", version: null });
    timeout.abort();
    expect(guideLogFields({ handled: true, status: "aborted", version: null }, ...s)).toEqual({ route: "guide", status: "timeout", version: null });
  });

  test("rejectReasonOf maps errors", () => {
    expect(rejectReasonOf(new NotFoundError())).toBe("not_found");
    expect(rejectReasonOf(new ValidationError(LEARNING_LOCKED_MESSAGE))).toBe("learning");
    expect(rejectReasonOf(new ValidationError("x"))).toBe("not_diagram_session");
    expect(rejectReasonOf(new Error())).toBeNull();
  });

  test("reject not_found clears diagramId", () => {
    const rec = startTurnLog("chat", U, D);
    expect(rec.reject(new NotFoundError())).toBe(true);
    const row = rec.row();
    expect(row.diagramId).toBeNull();
    expect(row.status).toBe("rejected");
    expect(row.rejectReason).toBe("not_found");
  });

  test("reject returns false for other errors and leaves the row alone", () => {
    const rec = startTurnLog("chat", U, D);
    expect(rec.reject(new Error("x"))).toBe(false);
    expect(rec.row().status).toBe("error");
    expect(rec.row().diagramId).toBe(D);
  });

  test("fail keeps an earlier status and trims error to 200", () => {
    const rec = startTurnLog("chat", U, D);
    rec.set({ status: "stale" });
    rec.fail(new Error("a".repeat(300)));
    const row = rec.row();
    expect(row.status).toBe("stale");
    expect(row.error?.length).toBe(200);
    expect(errorText(new Error("boom"))).toBe("Error: boom");
  });

  test("fail sets status error when none yet", () => {
    const rec = startTurnLog("ask", U, D);
    rec.fail(new TypeError("bad"));
    expect(rec.row().status).toBe("error");
    expect(rec.row().error).toBe("TypeError: bad");
  });

  test("time records ms even when fn throws", async () => {
    const c = clock();
    const rec = startTurnLog("chat", U, D, c.now);
    await expect(
      rec.time("classifyMs", async () => {
        c.tick(120);
        throw new Error("x");
      }),
    ).rejects.toThrow("x");
    expect(rec.row().classifyMs).toBe(120);
  });

  test("row defaults route none and status error, fills totalMs", () => {
    const c = clock();
    const rec = startTurnLog("ask", U, D, c.now);
    c.tick(50);
    const row = rec.row();
    expect(row).toMatchObject({ kind: "ask", userId: U, diagramId: D, route: "none", status: "error", totalMs: 50 });
  });
});

describe("turnLog time", () => {
  test("같은 칸을 여러 번 재면 더한다", async () => {
    const c = clock();
    const rec = startTurnLog("chat", U, D, c.now);
    await rec.time("modelMs", async () => void c.tick(30));
    await rec.time("modelMs", async () => void c.tick(12));
    expect(rec.row().modelMs).toBe(42);
  });
});
