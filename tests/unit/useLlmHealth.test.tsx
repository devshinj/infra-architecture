// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { useLlmHealth } from "@/ui/chat/useLlmHealth";

type Step = "ok" | "down" | "throw" | "http500";

/** 응답 순서를 배열로 주는 fetch 목. 다 쓰면 마지막 값을 반복한다. */
function stubFetch(steps: Step[]) {
  let i = 0;
  const fn = vi.fn(async () => {
    const s = steps[Math.min(i++, steps.length - 1)];
    if (s === "throw") throw new Error("network");
    if (s === "http500") return { ok: false, json: async () => ({ qwen: "ok", clef: "ok" }) } as Response;
    return { ok: true, json: async () => ({ qwen: s, clef: s }) } as Response;
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => {
  vi.useFakeTimers({  });
});
afterEach(() => {
  cleanup();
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

  test("a non-ok HTTP response counts as down", async () => {
    stubFetch(["http500"]);
    const { result } = renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current).toEqual({ qwen: "down", clef: "down" });
  });

  test("after recovery the interval and listeners are gone", async () => {
    const fetchMock = stubFetch(["down", "ok"]);
    renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("visibilitychange while hidden does not fetch", async () => {
    const fetchMock = stubFetch(["down"]);
    renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const spy = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await vi.advanceTimersByTimeAsync(0);
    });
    spy.mockRestore();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("the interval tick does nothing while the tab is hidden", async () => {
    const fetchMock = stubFetch(["down"]);
    renderHook(() => useLlmHealth(0));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    const spy = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    spy.mockReturnValue("visible");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    spy.mockRestore();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("a slow fetch is not superseded by the interval tick", async () => {
    let resolveSlow!: (r: Response) => void;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ qwen: "down", clef: "down" }) })
      .mockImplementationOnce(() => new Promise<Response>((res) => (resolveSlow = res)));
    vi.stubGlobal("fetch", fetchMock);
    const onRecovered = vi.fn();
    const { result } = renderHook(() => useLlmHealth(0, { onRecovered }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000); // 둘째 요청이 멈춤
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000); // 틱이 더 와도 새 요청 없음
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(async () => {
      resolveSlow({ ok: true, json: async () => ({ qwen: "ok", clef: "ok" }) } as Response);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current?.qwen).toBe("ok");
    expect(onRecovered).toHaveBeenCalledTimes(1);
  });

  test("out of order: a newer signal fetch ok beats an older in-flight down", async () => {
    let resolveOld!: (r: Response) => void;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ qwen: "down", clef: "down" }) })
      .mockImplementationOnce(() => new Promise<Response>((res) => (resolveOld = res)))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ qwen: "ok", clef: "ok" }) });
    vi.stubGlobal("fetch", fetchMock);
    const onRecovered = vi.fn();
    const { result, rerender } = renderHook(({ s }) => useLlmHealth(s, { onRecovered }), { initialProps: { s: 0 } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000); // 둘째(오래된) 요청이 멈춤
    });
    rerender({ s: 1 });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current?.qwen).toBe("ok");
    await act(async () => {
      resolveOld({ ok: true, json: async () => ({ qwen: "down", clef: "down" }) } as Response);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(result.current?.qwen).toBe("ok");
    expect(onRecovered).toHaveBeenCalledTimes(1);
  });
});
