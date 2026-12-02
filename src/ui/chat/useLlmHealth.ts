"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { LlmHealth } from "./ChatPanel";

/** 안내 띠가 떠 있는 동안 다시 확인하는 기본 간격(ms). 서버 쪽 캐시는 60초다. */
const RECHECK_MS = 30_000;

async function fetchHealth(): Promise<LlmHealth> {
  try {
    const r = await fetch("/api/llm/health");
    const j = (await r.json()) as Partial<LlmHealth>;
    if (!r.ok || typeof j.qwen !== "string") throw new Error("bad health");
    return { qwen: j.qwen, clef: typeof j.clef === "string" ? j.clef : "down" };
  } catch {
    // 못 불러도 내려간 것으로 본다.
    return { qwen: "down", clef: "down" };
  }
}

/**
 * AI 서버 상태. 처음 마운트할 때와 signal 이 바뀔 때 확인하고,
 * qwen 이 ok 가 아닌 동안에는 intervalMs 마다·창이 다시 보이거나 포커스를 받을 때 다시 확인한다.
 * 내려가 있다가 ok 가 되면 onRecovered 를 한 번 부른다(처음 받은 ok 는 회복이 아니다).
 */
export function useLlmHealth(
  signal: number,
  opts?: { intervalMs?: number; onRecovered?(): void },
): LlmHealth | null {
  const intervalMs = opts?.intervalMs ?? RECHECK_MS;
  const [health, setHealth] = useState<LlmHealth | null>(null);

  // 콜백이 바뀌어도 타이머를 다시 걸지 않도록 ref 로 읽는다.
  const onRecoveredRef = useRef(opts?.onRecovered);
  useEffect(() => {
    onRecoveredRef.current = opts?.onRecovered;
  });

  /** 가장 늦게 시작한 요청의 번호. 겹친 요청 중 이보다 앞선 결과와 언마운트 뒤 결과는 버린다. */
  const seqRef = useRef(0);
  /** 마지막으로 반영한 qwen 값. null 이면 아직 받은 적 없다. */
  const lastQwenRef = useRef<string | null>(null);

  /** 가장 늦게 시작한 요청이 아직 돌고 있는지. 느린 서버가 타이머에 계속 덮이지 않게 한다. */
  const inFlightRef = useRef(false);

  /** force 가 아니면 이미 돌고 있는 요청이 있을 때 새로 시작하지 않는다(signal 변화만 force). */
  const check = useCallback(async (force = false) => {
    if (!force && inFlightRef.current) return;
    const seq = ++seqRef.current;
    inFlightRef.current = true;
    const next = await fetchHealth();
    if (seq !== seqRef.current) return;
    inFlightRef.current = false;
    const prev = lastQwenRef.current;
    lastQwenRef.current = next.qwen;
    setHealth(next);
    if (prev !== null && prev !== "ok" && next.qwen === "ok") onRecoveredRef.current?.();
  }, []);

  useEffect(() => {
    void check(true);
  }, [check, signal]);

  useEffect(() => {
    const seqAtUnmount = seqRef;
    return () => {
      // 언마운트하면 진행 중인 결과를 버린다.
      seqAtUnmount.current++;
    };
  }, []);

  const down = health !== null && health.qwen !== "ok";
  useEffect(() => {
    if (!down) return;
    // 숨겨진 탭에서는 건너뛴다. 다시 보일 때 onVisible 이 확인한다.
    const timer = setInterval(() => {
      if (document.visibilityState !== "hidden") void check();
    }, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const onFocus = () => void check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [down, intervalMs, check]);

  return health;
}
