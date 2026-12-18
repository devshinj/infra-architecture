"use client";

import { useEffect } from "react";

/**
 * 화면에 안내(?notice=)를 한 번 보였으면 주소에서 notice 만 조용히 뺀다.
 * 새로고침·뒤로 가기 때 같은 안내가 다시 뜨지 않게 하려는 것이고, 지금 화면의 안내는 그대로 둔다.
 * next 같은 다른 쿼리와 해시는 건드리지 않는다. router.replace 는 서버 화면을 다시 그려
 * 안내가 사라질 수 있어 쓰지 않고, Next 가 쥔 history.state 를 그대로 넘겨 replaceState 한다.
 */
export function useClearNotice(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("notice")) return;
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [active]);
}
