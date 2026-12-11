import { computeMissing } from "@/domain/missing";
import type { DiagramState } from "@/domain/types";
import type { Intent } from "@/server/llm/clef";
import { cachedNodeExplanation } from "@/server/explain";
import { failReason, logGaveUp } from "@/server/llm/failReason";
import { createThinkStripper } from "@/server/llm/think";
import { matchUserTerms } from "@/server/glossary";
import { getNetworkKnowledge } from "@/server/network";
import { getOwnedInfraDiagram, NotFoundError, ValidationError } from "@/server/projects";
import { writeTurnLog } from "@/server/turnLogs";
import { getLatestInfraState } from "@/server/versions";

import { NODE_GONE_MESSAGE, SESSION_GONE_MESSAGE, sessionPayload, type ChatEvent, type MessageMeta } from "./events";
import { resolveIntent } from "./intent";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "./lock";
import { withUserTurnSlot } from "./userTurns";
import { endStatus, startTurnLog, type TurnRecorder } from "./turnLog";
import { createMessage, listMessages } from "./messages";
import {
  AI_UNAVAILABLE_MESSAGE,
  BUSY_MESSAGE,
  guardEmit,
  HISTORY_FETCH,
  streamFailure,
  turnSignals,
  type ChatDeps,
  type ChatTurnResult,
} from "./pipeline";
import { buildAskMessages } from "./prompt";
import { createSession, getSession, touchSession, type SessionRow } from "./sessions";

export const HANDOFF_REPLY = "구성을 바꾸려면 구성도 대화에서 말해 주세요.";
export { NODE_GONE_MESSAGE };

export type AskTurnResult = ChatTurnResult | { status: "gone" };

interface AskArgs {
  userId: string;
  diagramId: string;
  nodeId: string;
  /** null 이면 첫 질문(세션을 새로 만든다). */
  sessionId: string | null;
  text: string;
  signal: AbortSignal;
  emit(e: ChatEvent): void;
}

// 질문 대상은 노드이거나 영역이다. 노드 질문 세션(kind "node")의 node_id 에 영역 id 도 담는다(DB 를 바꾸지 않는다).
const hasNode = (state: DiagramState | undefined, nodeId: string) => !!state && (Object.hasOwn(state.nodes, nodeId) || Object.hasOwn(state.groups, nodeId));
const labelOf = (state: DiagramState, nodeId: string) => state.nodes[nodeId]?.label ?? state.groups[nodeId]!.label;

/**
 * 노드나 영역 하나에 대해 묻는 차례(§6.8). 구성도는 바꾸지 않고 버전도 만들지 않는다.
 * 구성도 대화와 같은 잠금을 써서 한 구성도에 한 차례만 돈다.
 * 노드가 지금 구성도에 없으면 `gone`(세션을 만들지 않는다), 잠금을 얻지 못하면 `busy`.
 * 남의 구성도·세션은 NotFoundError, 세션의 노드와 nodeId 가 다르면 ValidationError 를 던진다.
 */
export async function runAskTurn(args: AskArgs, deps: ChatDeps): Promise<AskTurnResult> {
  // 차례가 어떻게 끝나든(거절·바쁨·예외 포함) 기록 한 줄을 남긴다. 기록은 실패해도 던지지 않는다.
  const log = startTurnLog("ask", args.userId, args.diagramId);
  try {
    await getOwnedInfraDiagram(args.userId, args.diagramId);
    let session: SessionRow | null = null;
    if (args.sessionId !== null) {
      session = await getSession(args.diagramId, args.sessionId);
      if (!session) throw new NotFoundError();
      // 구성도 대화 세션은 /chat 으로만 이어 간다.
      if (session.kind !== "node" || session.nodeId !== args.nodeId) throw new ValidationError("세션의 노드와 맞지 않아요");
    }
    const emit = guardEmit(args.emit, "ask");
    const gone = (): AskTurnResult => {
      log.set({ status: "rejected", rejectReason: "node_gone" });
      emit({ t: "error", message: NODE_GONE_MESSAGE });
      return { status: "gone" };
    };
    // 잠금 전에 노드를 확인해 없으면 세션을 만들지 않는다.
    if (!hasNode((await getLatestInfraState(args.diagramId))?.state, args.nodeId)) return gone();

    // 계정의 동시 차례 자리를 먼저 잡는다(구성도 대화와 같은 한도).
    const slot = await withUserTurnSlot(args.userId, () =>
      withDiagramLock(args.diagramId, () => lockedAsk({ ...args, emit }, session, deps, log), { waitMs: USER_TURN_LOCK_WAIT_MS }),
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
    return locked.value === "gone" ? gone() : { status: "ok" };
  } catch (err) {
    if (!log.reject(err)) log.fail(err);
    throw err;
  } finally {
    await writeTurnLog(log);
  }
}

async function lockedAsk(args: AskArgs, existing: SessionRow | null, deps: ChatDeps, log: TurnRecorder): Promise<"ok" | "gone" | "session_gone"> {
  const { diagramId, nodeId, emit } = args;

  // 잠금을 기다리는 사이 세션이 지워졌을 수 있다(삭제도 같은 잠금을 쓴다). 그러면 아무것도 쓰지 않는다.
  if (existing && !(await getSession(diagramId, existing.id))) return "session_gone";

  // 잠금을 기다리는 사이 구성도 대화가 노드를 지웠을 수 있어 다시 읽는다.
  const state = (await getLatestInfraState(diagramId))?.state;
  if (!state || !hasNode(state, nodeId)) return "gone";

  let session = existing;
  if (!session) {
    session = await createSession(diagramId, { kind: "node", nodeId, nodeLabel: labelOf(state, nodeId) }, args.text);
    emit({ t: "session", session: sessionPayload(session) });
  }
  const sessionId = session.id;
  // 예상치 못한 예외로 끝나도 세션 순서(최근 이어감)는 갱신한다.
  try {
    return await askInSession(args, state, sessionId, existing !== null, deps, log);
  } finally {
    await touchSession(sessionId).catch((err) => console.error("ask touch session failed", err));
  }
}

async function askInSession(
  args: AskArgs,
  state: DiagramState,
  sessionId: string,
  followUp: boolean,
  deps: ChatDeps,
  log: TurnRecorder,
): Promise<"ok"> {
  const { diagramId, nodeId, emit } = args;
  const { signal, timeout } = turnSignals(args.signal, deps);
  const history = followUp
    ? (await listMessages(diagramId, HISTORY_FETCH, sessionId))
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))
    : [];
  const lastAssistant = history.findLast((m) => m.role === "assistant")?.content;
  const userMsg = await createMessage(diagramId, "user", args.text, {}, sessionId);

  const counts = { nodes: Object.keys(state.nodes).length, edges: Object.keys(state.edges).length };
  log.set({ ...counts, version: null });
  // 빠진 정보 수는 화면 체크리스트와 같게 망 지식으로 센다. 못 읽으면 지식 없이 센다.
  const knowledge = await getNetworkKnowledge(args.userId).catch((err) => {
    console.error("ask network knowledge failed", err);
    return null;
  });
  const missing = computeMissing(state, knowledge ?? undefined).count;
  const done = (status: "complete" | "aborted", assistantMessageId: string): ChatEvent => ({
    t: "done",
    version: null,
    status,
    applied: 0,
    changed: 0,
    skipped: 0,
    missing,
    ...counts,
    assistantMessageId,
  });

  if (!deps.qwen) {
    emit({ t: "start", messageId: userMsg.id, intent: null });
    emit({ t: "error", message: AI_UNAVAILABLE_MESSAGE });
    emit(done("complete", ""));
    log.set({ route: "none", status: "ai_unavailable" });
    return "ok";
  }

  // Clef 가 실패하거나 확신이 낮으면 질문으로 친다.
  const intent: Intent | null = await log.time("classifyMs", () => resolveIntent(args.text, async () => {
    try {
      return await deps.clef.classifyIntent(args.text, { lastAssistant, openItems: [] }, signal);
    } catch (err) {
      logGaveUp("ask-intent", { stage: "classify", reason: failReason(err, signal), diagramId });
      return null;
    }
  }));
  log.set({ intent });
  emit({ t: "start", messageId: userMsg.id, intent });

  if (intent === "structure_change") {
    // 질문 세션에서는 구성을 바꾸지 않는다. 구성도 대화로 넘기도록 사용자 글을 돌려준다.
    emit({ t: "say", text: HANDOFF_REPLY });
    emit({ t: "handoff", text: args.text });
    const meta: MessageMeta = { intent, handoff: true, handoffText: args.text, says: [HANDOFF_REPLY] };
    const assistant = await createMessage(diagramId, "assistant", HANDOFF_REPLY, meta, sessionId);
    emit(done("complete", assistant.id));
    log.set({ route: "answer", status: "complete" });
    return "ok";
  }

  // 설명은 답의 근거일 뿐이라 못 읽어도 없이 답한다.
  const explanation = await cachedNodeExplanation(args.userId, diagramId, state, nodeId).catch((err) => {
    console.error("ask explanation lookup failed", { diagramId, nodeId, err: err instanceof Error ? err.message : String(err) });
    return undefined;
  });
  // 질문에 나온 사전 용어의 정의. 못 읽으면 없이 답한다.
  const terms = await matchUserTerms(args.userId, args.text).catch((err) => {
    console.error("ask glossary match failed", err);
    return [];
  });
  const messages = buildAskMessages({ state, nodeId, explanation, history, text: args.text, ...(terms.length ? { terms } : {}) });
  emit({ t: "status", phase: "thinking" });

  // <think> 를 지운 글만 보내고, 보낸 글 그대로 모아 저장한다(중단·오류여도).
  let status: "complete" | "aborted" | "error" = "complete";
  let answering = false;
  let shown = "";
  const stripper = createThinkStripper((text) => {
    if (signal.aborted) return;
    if (!answering) {
      answering = true;
      emit({ t: "status", phase: "answering" });
    }
    shown += text;
    emit({ t: "answer", delta: text });
  });
  const qwen = deps.qwen;
  await log.time("modelMs", async () => {
    try {
      await qwen.streamCompletion(messages, {
        signal,
        onDelta(delta) {
          if (!signal.aborted) stripper.push(delta);
        },
      });
      if (signal.aborted) throw new DOMException("The operation was aborted.", "AbortError");
      stripper.end();
    } catch (err) {
      status = streamFailure(err, { outer: args.signal, signal, timeout }, emit, "ask");
      if (status === "error") log.set({ error: failReason(err, args.signal) });
    }
  });

  const meta: MessageMeta = {
    ...(intent ? { intent } : {}),
    applied: 0,
    changed: 0,
    skipped: 0,
    version: null,
    status,
    says: [],
    ...counts,
  };
  const assistant = await createMessage(diagramId, "assistant", shown.trim(), meta, sessionId);
  emit(done(status === "complete" ? "complete" : "aborted", assistant.id));
  log.set({ route: "answer", status: endStatus(status, args.signal, timeout) });
  return "ok";
}
