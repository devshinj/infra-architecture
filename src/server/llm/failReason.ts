/** AI 보조 작업이 포기한 원인을 한 줄 글로 줄인다. 사용자 글·AI 답은 담지 않는다. */
export function failReason(err: unknown, callerSignal?: AbortSignal): string {
  const name = err instanceof Error || (typeof err === "object" && err !== null && "name" in err) ? String((err as { name?: unknown }).name) : "";
  if (name === "AbortError" || name === "TimeoutError") {
    // 호출자가 끊지 않았는데 난 abort 는 안쪽 상한이 끊은 것이다.
    const r = callerSignal?.aborted ? (callerSignal.reason as { name?: unknown } | undefined) : undefined;
    if (callerSignal?.aborted && r?.name !== "TimeoutError") return "aborted";
    return "timeout";
  }
  const status = typeof err === "object" && err !== null ? (err as { status?: unknown }).status : undefined;
  if (typeof status === "number") return `http ${status}`;
  return `error ${err instanceof Error ? err.name : typeof err}`;
}

/** 포기 한 줄. reason 은 failReason 이 만든 값이나 "unreadable" 만 쓴다. */
export function logGaveUp(
  task: string,
  info: { stage: string; reason: string; diagramId?: string; failed?: number; reasons?: Record<string, number> },
): void {
  console.warn(`[${task}] gave up`, info);
}
