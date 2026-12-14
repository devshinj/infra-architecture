import { getOwnedDiagram, NotFoundError, ValidationError } from "@/server/projects";
import { writeTurnLog } from "@/server/turnLogs";

import { SESSION_GONE_MESSAGE, sessionPayload, type ChatEvent } from "./events";
import { BUSY_MESSAGE } from "./busy";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "./lock";
import { withUserTurnSlot } from "./userTurns";
import { createSession, getSession, touchSession } from "./sessions";
import { startTurnLog, type TurnRecorder } from "./turnLog";

/**
 * `busy` 면 잠금을 얻지 못한 것, `session_gone` 이면 잠금을 기다리는 사이 세션이 지워진 것(둘 다 이미 `error`
 * 이벤트를 보냈고 아무것도 저장하지 않았다). 호출자는 409·404 로 바꾼다.
 */
export type ChatTurnResult = { status: "ok" } | { status: "busy" } | { status: "session_gone" };

/**
 * 구성도 대화의 어느 줄기에 쌓을지: 없으면 기본 대화(session_id null), `{ id }` 면 그 구성도 대화 세션,
 * `"new"` 면 이 첫 메시지로 새 구성도 대화 세션을 만든다(만들면 session 이벤트로 id 를 알린다).
 */
export type ChatSessionTarget = { id: string } | "new";

export interface ShellArgs {
  userId: string;
  diagramId: string;
  text: string;
  session?: ChatSessionTarget;
  signal: AbortSignal;
  emit(e: ChatEvent): void;
}

export interface ShellHooks {
  /** 소유·세션 확인 뒤, 자리·잠금 전에 부른다(인프라는 학습 중 세션 거절). */
  precheck?(target: ChatSessionTarget | undefined): Promise<void>;
  /** 잠금 안의 차례 본문. emit 은 guardEmit 으로 감싼 것. */
  locked(ctx: { sessionId: string | null; followUp: boolean; emit(e: ChatEvent): void; log: TurnRecorder }): Promise<void>;
}

/** 전송이 끊겨 emit 이 던져도 차례는 끝까지 돌아 버전·메시지를 저장하게 감싼다. */
export function guardEmit(emit: (e: ChatEvent) => void, label = "chat"): (e: ChatEvent) => void {
  let emitFailed = false;
  return (e) => {
    try {
      emit(e);
    } catch (err) {
      if (!emitFailed) console.error(`${label} emit failed`, err);
      emitFailed = true;
    }
  };
}

/**
 * 대화 차례의 겉부분: 소유 확인 → 세션 확인 → precheck → 계정 자리 → 구성도 잠금 → 본문, 그리고 차례 기록.
 * 남의 구성도·세션은 NotFoundError, 노드 질문 세션 id 면 ValidationError 를 던진다.
 */
export async function runTurnShell(args: ShellArgs, hooks: ShellHooks): Promise<ChatTurnResult> {
  // 차례가 어떻게 끝나든(거절·바쁨·예외 포함) 기록 한 줄을 남긴다. 기록은 저장 트랜잭션 밖에서 넣고, 실패해도 던지지 않는다.
  const log = startTurnLog("chat", args.userId, args.diagramId);
  try {
    await getOwnedDiagram(args.userId, args.diagramId); // NotFoundError 는 그대로 던진다
    const target = args.session;
    if (target !== undefined && target !== "new") {
      const row = await getSession(args.diagramId, target.id);
      if (!row) throw new NotFoundError();
      // 노드 질문 세션은 /ask 로만 이어 간다(구성을 바꾸지 않는다).
      if (row.kind !== "diagram") throw new ValidationError("구성도 대화 세션이 아니에요");
    }
    if (hooks.precheck) await hooks.precheck(target);
    const emit = guardEmit(args.emit);
    const turnArgs = { ...args, emit };
    // 계정의 동시 차례 자리를 먼저 잡는다(자리가 없으면 잠금용 연결도 열지 않는다).
    const slot = await withUserTurnSlot(args.userId, () =>
      withDiagramLock(args.diagramId, () => sessionTurn(turnArgs, hooks, log), { waitMs: USER_TURN_LOCK_WAIT_MS }),
    );
    const locked = slot.ok ? slot.value : slot;
    if (!locked.ok) {
      log.set({ status: "busy" });
      emit({ t: "error", message: BUSY_MESSAGE });
      return { status: "busy" };
    }
    if (locked.value === "session_gone") {
      log.set({ status: "session_gone" });
      emit({ t: "error", message: SESSION_GONE_MESSAGE });
      return { status: "session_gone" };
    }
    return { status: "ok" };
  } catch (err) {
    if (!log.reject(err)) log.fail(err);
    throw err;
  } finally {
    await writeTurnLog(log);
  }
}

/** 잠금 안: 새 세션이면 만들고 알린 뒤 차례를 돌리고, 세션이면 최근 이어간 순서를 갱신한다. */
async function sessionTurn(args: ShellArgs, hooks: ShellHooks, log: TurnRecorder): Promise<"ok" | "session_gone"> {
  const target = args.session;
  if (target === undefined) {
    await hooks.locked({ sessionId: null, followUp: false, emit: args.emit, log });
    return "ok";
  }
  let sessionId: string;
  if (target === "new") {
    const row = await createSession(args.diagramId, { kind: "diagram" }, args.text);
    args.emit({ t: "session", session: sessionPayload(row) });
    sessionId = row.id;
  } else {
    // 잠금 전에 확인했지만, 잠금을 기다리는 사이 지워졌을 수 있다(삭제도 같은 잠금을 쓴다). 그러면 아무것도 쓰지 않는다.
    if (!(await getSession(args.diagramId, target.id))) return "session_gone";
    sessionId = target.id;
  }
  // 예상치 못한 예외로 끝나도 세션 순서(최근 이어감)는 갱신한다.
  try {
    await hooks.locked({ sessionId, followUp: target !== "new", emit: args.emit, log });
    return "ok";
  } finally {
    await touchSession(sessionId).catch((err) => console.error("chat touch session failed", err));
  }
}
