// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { useLlmHealth } from "@/ui/chat/useLlmHealth";

type Step = "ok" | "down" | "throw";

/** 응답 순서를 배열로 주는 fetch 목. 다 쓰면 마지막 값을 반복한다. */
function stubFetch(steps: Step[]) {
  let i = 0;
  const fn = vi.fn(async () => {
    const s = steps[Math.min(i++, steps.length - 1)];
    if (s === "throw") throw new Error("network");
    return { ok: true, json: async () => ({ qwen: s, clef: s }) } as Response;
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useLlmHealth", () => {
  test("while down it rechecks every 30s and calls onRecovered once when it comes back", async () => {
    const fetchMock = stubFetch(["down", "down", "ok"]);
    const onRecovered = vi.fn();
    const { result } = renderHook(() => useLlmHealth(0, { onRecovered }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current?.qwen).toBe("down");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(onRecovered).toHaveBeenCalledTimes(1);
    expect(result.current?.qwen).toBe("ok");
  });

  test("when ok there is no interval and no focus recheck", async () => {
    const fetchMock = stubFetch(["ok"]);
    const { result } = renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current?.qwen).toBe("ok");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
      window.dispatchEvent(new Event("focus"));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("returning to the window rechecks while down", async () => {
    const fetchMock = stubFetch(["down"]);
    renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test("a new error signal rechecks; first ok is not a recovery", async () => {
    const fetchMock = stubFetch(["ok"]);
    const onRecovered = vi.fn();
    const { rerender } = renderHook(({ s }) => useLlmHealth(s, { onRecovered }), { initialProps: { s: 0 } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    rerender({ s: 1 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onRecovered).toHaveBeenCalledTimes(0);
  });

  test("a failed fetch counts as down", async () => {
    stubFetch(["throw"]);
    const { result } = renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current).toEqual({ qwen: "down", clef: "down" });
  });
});
