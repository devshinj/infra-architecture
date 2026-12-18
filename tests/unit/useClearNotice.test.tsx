// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { useClearNotice } from "@/ui/useClearNotice";

const TOKEN = "A".repeat(43);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("useClearNotice", () => {
  test("notice 만 빼고 next 는 그대로 둔다", () => {
    window.history.replaceState(null, "", `/login?notice=reset&next=%2Fshare%2F${TOKEN}`);
    const spy = vi.spyOn(window.history, "replaceState");
    renderHook(() => useClearNotice(true));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(window.location.pathname + window.location.search).toBe(`/login?next=%2Fshare%2F${TOKEN}`);
  });

  test("notice 만 있으면 쿼리가 통째로 사라진다", () => {
    window.history.replaceState(null, "", "/account?notice=email");
    renderHook(() => useClearNotice(true));
    expect(window.location.pathname + window.location.search).toBe("/account");
  });

  test("해시와 기존 history.state 를 유지한다", () => {
    const state = { __NA: true, tree: [1] };
    window.history.replaceState(state, "", "/account?notice=password#sec");
    const spy = vi.spyOn(window.history, "replaceState");
    renderHook(() => useClearNotice(true));
    expect(window.location.hash).toBe("#sec");
    expect(window.location.search).toBe("");
    expect(spy.mock.calls[0][0]).toEqual(state);
  });

  test("active 가 false 거나 notice 가 없으면 replaceState 를 부르지 않는다", () => {
    window.history.replaceState(null, "", "/account?notice=email");
    const spy = vi.spyOn(window.history, "replaceState");
    renderHook(() => useClearNotice(false));
    expect(spy).not.toHaveBeenCalled();
    window.history.replaceState(null, "", "/login?next=%2Fshare%2Fx");
    spy.mockClear();
    renderHook(() => useClearNotice(true));
    expect(spy).not.toHaveBeenCalled();
  });
});
