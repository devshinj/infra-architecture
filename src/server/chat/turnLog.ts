// 차례 기록을 채워 가는 작은 객체. DB 는 불러오지 않는다(타입만). 넣는 일은 src/server/turnLogs.ts 가 한다.
// 사용자 글·AI 답 글·노드 이름은 어디에도 넣지 않는다.
import type { turnLogs } from "@/db/schema";
import { LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import type { GuideTurnEnd } from "@/server/guide/turn";
import { NotFoundError, ValidationError } from "@/server/projects";

export type TurnKind = "chat" | "ask";
export type TurnRoute = "draw" | "answer" | "history" | "layout" | "clarify" | "guide" | "text" | "none";
export type TurnStatus =
  | "complete"
  | "aborted"
  | "timeout"
  | "error"
  | "stale"
  | "busy"
  | "ai_unavailable"
  | "session_gone"
  | "rejected";
export type RejectReason = "not_found" | "learning" | "not_diagram_session" | "node_gone";

/** id·createdAt 은 DB 가 채운다. */
export type TurnLogRow = typeof turnLogs.$inferInsert;

export interface TurnRecorder {
  set(fields: Partial<TurnLogRow>): void;
  time<T>(key: "classifyMs" | "modelMs" | "checkMs" | "saveMs", fn: () => Promise<T>): Promise<T>;
  /** status 가 아직 없으면 "error" 와 error 글을 적는다. 이미 status 가 있으면 error 글만 더한다. */
  fail(err: unknown): void;
  /** rejectReasonOf 가 사유를 주면 rejected 로 두고 true. */
  reject(err: unknown): boolean;
  /** totalMs 를 채우고, route 가 없으면 "none", status 가 없으면 "error". */
  row(): TurnLogRow;
}

const ERROR_TEXT_MAX = 200;

/** 오류 이름과 메시지 앞 200자. */
export function errorText(err: unknown): string {
  const name = err instanceof Error ? err.name : "Error";
  const message = err instanceof Error ? err.message : String(err);
  return `${name}: ${message}`.slice(0, ERROR_TEXT_MAX);
}

export function rejectReasonOf(err: unknown): RejectReason | null {
  if (err instanceof NotFoundError) return "not_found";
  if (err instanceof ValidationError) {
    return err.message === LEARNING_LOCKED_MESSAGE ? "learning" : "not_diagram_session";
  }
  return null;
}

/** 끝난 모양을 정한다. 중단인데 상한만 abort 됐으면 사용자가 끊은 게 아니라 시간 초과다. */
export function endStatus(
  s: "complete" | "aborted" | "error",
  outer: AbortSignal,
  timeout: AbortSignal,
): TurnStatus {
  if (s === "aborted" && timeout.aborted && !outer.aborted) return "timeout";
  return s;
}

/**
 * 학습 차례가 끝난 모양을 기록 칸으로 바꾼다. 판정 중 중단은 일반 차례와 같은 규칙(endStatus)으로
 * 사용자 중단(aborted)과 차례 상한(timeout)을 나눈다. version 은 이 차례가 만든 버전(없으면 null)이다.
 */
export function guideLogFields(end: GuideTurnEnd, outer: AbortSignal, timeout: AbortSignal): Partial<TurnLogRow> {
  const status = end.status === "aborted" ? endStatus("aborted", outer, timeout) : end.status;
  return { route: "guide", status, version: end.version, ...(end.error ? { error: end.error } : {}) };
}

export function startTurnLog(
  kind: TurnKind,
  userId: string,
  diagramId: string,
  now: () => number = Date.now,
): TurnRecorder {
  const startedAt = now();
  const fields: Partial<TurnLogRow> = {};
  return {
    set(next) {
      Object.assign(fields, next);
    },
    async time(key, fn) {
      const t0 = now();
      try {
        return await fn();
      } finally {
        // 같은 칸을 여러 번 재면 더한다(글 차례의 다시 쓰기처럼 한 차례에 모델·검사를 여러 번 부를 때).
        fields[key] = (fields[key] ?? 0) + (now() - t0);
      }
    },
    fail(err) {
      if (!fields.status) fields.status = "error";
      fields.error = errorText(err);
    },
    reject(err) {
      const reason = rejectReasonOf(err);
      if (!reason) return false;
      fields.status = "rejected";
      fields.rejectReason = reason;
      if (reason === "not_found") fields.diagramId = null;
      return true;
    },
    row() {
      return {
        ...fields,
        kind,
        userId,
        diagramId: "diagramId" in fields ? fields.diagramId : diagramId,
        route: fields.route ?? "none",
        status: fields.status ?? "error",
        totalMs: now() - startedAt,
      };
    },
  };
}
