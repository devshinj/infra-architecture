import { afterEach, expect, test, vi } from "vitest";
import { failReason, logGaveUp } from "@/server/llm/failReason";

afterEach(() => vi.restoreAllMocks());

test("abort without caller abort is a timeout", () => {
  expect(failReason(new DOMException("x", "AbortError"))).toBe("timeout");
  expect(failReason(new DOMException("x", "AbortError"), new AbortController().signal)).toBe("timeout");
});
test("caller abort is aborted, caller timeout is timeout", () => {
  const c = new AbortController();
  c.abort();
  expect(failReason(new DOMException("x", "AbortError"), c.signal)).toBe("aborted");
  const t = AbortSignal.abort(new DOMException("t", "TimeoutError"));
  expect(failReason(new DOMException("x", "AbortError"), t)).toBe("timeout");
});
test("http status and other errors", () => {
  expect(failReason(Object.assign(new Error("x"), { status: 503 }))).toBe("http 503");
  expect(failReason(new TypeError("x"))).toBe("error TypeError");
  expect(failReason("boom")).toBe("error string");
});
test("logGaveUp writes one warn line without extra fields", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  logGaveUp("explain", { stage: "complete", reason: "timeout" });
  expect(warn).toHaveBeenCalledWith("[explain] gave up", { stage: "complete", reason: "timeout" });
});
