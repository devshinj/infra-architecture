import { computeMissing } from "@/domain/missing";
import { applyCommand } from "@/domain/apply";
import { COMMAND_OPS, createFlowRetarget, isFlowCommand, isStructural, parseCommand, SERVER_ONLY_OPS, toFlowOp, type Command, type FlowCommand } from "@/domain/commands";
import { parseLayoutRequest, type ArrangeChoice } from "@/domain/layoutRequest";
import { createEdgeCoalescer } from "@/domain/edgeCoalesce";
import { asksStepText, FLOW_LIMITS, keepStepText, type FlowOp } from "@/domain/flows";
import { splitFlowSteps, type StepSplit } from "@/domain/linkGuess";
import type { NetworkKnowledge } from "@/domain/network";
import { emptyState, type DiagramState, type Warning } from "@/domain/types";
import { turnVersionSummary } from "@/domain/versionSummary";
import { warningDelta, type WarningCounts } from "@/domain/warnings";
import type { ClefClient, Intent } from "@/server/llm/clef";
import { createJsonlParser } from "@/server/llm/jsonl";
import { createThinkStripper } from "@/server/llm/think";
import type { QwenClient } from "@/server/llm/qwen";
import { db } from "@/db/client";
import { getOwnedDiagram, NotFoundError, ValidationError } from "@/server/projects";
import { writeTurnLog } from "@/server/turnLogs";
import { createVersion, getLatestInfraState, lockLatestNumber, StaleVersionError } from "@/server/versions";
import { applyFlowOps, listFlows, rewriteFlows } from "@/server/flows";
import { choiceValue, choicesNote, CLARIFY_AUTO, CLARIFY_REPLY, detectForks, validChoices, type ClarifyQuestion } from "@/domain/clarify";
import { matchUserTerms } from "@/server/glossary";
import { getNetworkKnowledge } from "@/server/network";
import { getLiveGuideRun, isLearning, LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { runGuideTurn } from "@/server/guide/turn";

import { doneEvent, SESSION_GONE_MESSAGE, sessionPayload, type ChatEvent, type MessageMeta } from "./events";
import { BUSY_MESSAGE } from "./busy";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "./lock";
import { withUserTurnSlot } from "./userTurns";
import { clefOpenItems, resolveIntent } from "./intent";
import { createMessage, listMessages } from "./messages";
import { normalizeAiCommand } from "./normalize";
import { checkWarnings } from "./warnings";
import { settleTurn } from "./settle";
import { createSkipTally, skipKey } from "./skips";
import { buildMessages, parseMentions, REPLAY_COMMANDS_MAX, type HistoryItem } from "./prompt";
import { createSession, getSession, touchSession } from "./sessions";
import { failReason } from "@/server/llm/failReason";
import { endStatus, errorText, startTurnLog, type TurnRecorder } from "./turnLog";

export interface ChatDeps {
  qwen: QwenClient | null;
  clef: ClefClient;
  /** 차례 전체 상한(기본 240초, 이어 쓰기 포함). 테스트에서만 바꾼다. */
  turnTimeoutMs?: number;
}

/**
 * `busy` 면 잠금을 얻지 못한 것, `session_gone` 이면 잠금을 기다리는 사이 세션이 지워진 것(둘 다 이미 `error`
 * 이벤트를 보냈고 아무것도 저장하지 않았다). 호출자는 409·404 로 바꾼다.
 */
export type ChatTurnResult = { status: "ok" } | { status: "busy" } | { status: "session_gone" };

export { BUSY_MESSAGE };
export const AI_UNAVAILABLE_MESSAGE = "AI 서버에 연결할 수 없어요. 잠시 뒤 다시 시도하거나 관리자에게 문의해 주세요.";
export const HISTORY_REPLY = "변경 이력은 오른쪽 '이력' 탭에서 보고 되돌릴 수 있어요.";
/** 정렬 요청에 한 일을 그대로 알리는 답. 한 일과 다른 말을 하지 않는다. */
export function layoutReply(r: ArrangeChoice | "unsupported"): string {
  switch (r) {
    case "down":
      return "위에서 아래로 다시 정렬했어요.";
    case "right":
      return "왼쪽에서 오른쪽으로 다시 정렬했어요.";
    case "fit":
      return "화면에 맞는 방향으로 다시 정렬했어요.";
    case "unsupported":
      return "종류끼리 모으는 정렬은 아직 못 해요. '가로로 정렬'이나 '세로로 정렬'처럼 방향은 바꿀 수 있어요.";
  }
}
export const TIMEOUT_MESSAGE = "응답 시간이 너무 길어 중단했어요.";
export const GENERIC_ERROR_MESSAGE = "응답을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
/** 차례 도중 다른 쓰기가 버전을 만들어 이번 차례의 저장을 통째로 버렸을 때 남기는 안내. */
export const STALE_TURN_MESSAGE = "다른 곳에서 구성도가 바뀌어 이번 변경을 저장하지 못했어요. 바뀐 구성도를 보고 다시 보내 주세요.";

const TURN_TIMEOUT_MS = 240_000;
/** 출력 한도(finish_reason "length")로 끊긴 명령 차례를 이어 쓰게 하는 최대 횟수. 처음 요청까지 최대 1+2 번 부른다. */
export const MAX_CONTINUATIONS = 2;
export const HISTORY_FETCH = 40;
const OP_MAX = 40;

/**
 * 구성도 대화의 어느 줄기에 쌓을지: 없으면 기본 대화(session_id null), `{ id }` 면 그 구성도 대화 세션,
 * `"new"` 면 이 첫 메시지로 새 구성도 대화 세션을 만든다(만들면 session 이벤트로 id 를 알린다).
 */
export type ChatSessionTarget = { id: string } | "new";

interface TurnArgs {
  userId: string;
  diagramId: string;
  text: string;
  session?: ChatSessionTarget;
  /** 되묻기에 고른 답. 있으면 직전에 되물은 요청을 이 답으로 그린다. */
  choices?: Record<string, string>;
  signal: AbortSignal;
  emit(e: ChatEvent): void;
}

/**
 * 구성도 대화 한 차례. 구성도는 하나라 세션이 달라도 같은 상태를 바꾸고, 잠금도 구성도 하나에 하나다.
 * 남의 구성도·세션은 NotFoundError, 노드 질문 세션 id 면 ValidationError 를 던진다.
 */
export async function runChatTurn(args: TurnArgs, deps: ChatDeps): Promise<ChatTurnResult> {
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
    // 학습 대화는 기본 대화에만 쌓는다. 학습 중에는 구성도 대화 세션을 쓰지 않는다.
    if (target !== undefined && (await isLearning(args.diagramId))) throw new ValidationError(LEARNING_LOCKED_MESSAGE);
    const emit = guardEmit(args.emit);
    const turnArgs = { ...args, emit };
    // 계정의 동시 차례 자리를 먼저 잡는다(자리가 없으면 잠금용 연결도 열지 않는다).
    const slot = await withUserTurnSlot(args.userId, () =>
      withDiagramLock(args.diagramId, () => sessionTurn(turnArgs, deps, log), { waitMs: USER_TURN_LOCK_WAIT_MS }),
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

/** 차례 신호: 호출자 신호(연결 끊김) + 차례 전체 상한. */
export function turnSignals(outer: AbortSignal, deps: ChatDeps): { signal: AbortSignal; timeout: AbortSignal } {
  const timeout = AbortSignal.timeout(deps.turnTimeoutMs ?? TURN_TIMEOUT_MS);
  return { signal: AbortSignal.any([outer, timeout]), timeout };
}

/** 스트리밍 실패를 중단·오류로 나누고 알맞은 error 이벤트를 보낸다(원래 오류 글은 숨긴다). */
export function streamFailure(
  err: unknown,
  s: { outer: AbortSignal; signal: AbortSignal; timeout: AbortSignal },
  emit: (e: ChatEvent) => void,
  label = "chat",
): "aborted" | "error" {
  if (s.signal.aborted) {
    if (s.timeout.aborted && !s.outer.aborted) emit({ t: "error", message: TIMEOUT_MESSAGE });
    return "aborted";
  }
  console.error(`${label} turn failed`, err);
  emit({ t: "error", message: GENERIC_ERROR_MESSAGE });
  return "error";
}

const abortError = () => new DOMException("The operation was aborted.", "AbortError");

function opName(raw: unknown): string {
  const op = raw && typeof raw === "object" ? (raw as { op?: unknown }).op : undefined;
  return typeof op === "string" ? op.slice(0, OP_MAX) : "?";
}

const KNOWN_OPS: ReadonlySet<string> = new Set(COMMAND_OPS);
const SKIP_PREFIX = "건너뜀: ";
const SKIP_MAX = 120;

/** 잠금 안: 새 세션이면 만들고 알린 뒤 차례를 돌리고, 세션이면 최근 이어간 순서를 갱신한다. */
async function sessionTurn(args: TurnArgs, deps: ChatDeps, log: TurnRecorder): Promise<"ok" | "session_gone"> {
  const target = args.session;
  if (target === undefined) {
    await lockedTurn(args, null, false, deps, log);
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
    await lockedTurn(args, sessionId, target !== "new", deps, log);
    return "ok";
  } finally {
    await touchSession(sessionId).catch((err) => console.error("chat touch session failed", err));
  }
}

/** sessionId 가 null 이면 기본 대화. followUp 이 false 인 새 세션은 기록이 없어 읽지 않는다. */
async function lockedTurn(args: TurnArgs, sessionId: string | null, followUp: boolean, deps: ChatDeps, log: TurnRecorder): Promise<void> {
  const { diagramId, emit } = args;
  const { signal, timeout } = turnSignals(args.signal, deps);

  const latest = await getLatestInfraState(diagramId);
  let state: DiagramState = latest?.state ?? emptyState();
  const turnStartState = state;
  const prevWarnings = latest?.state.warnings; // 차례 시작 상태의 경고
  // 이 대화 줄기만 본다(다른 구성도 대화 세션·질문 세션 글은 섞지 않는다).
  const rows = sessionId === null || followUp ? await listMessages(diagramId, HISTORY_FETCH, sessionId, { withCommands: true }) : [];
  const history =
    rows.length > 0
      ? rows
          .filter((m) => m.role === "user" || m.role === "assistant")
          .map(
            (m): HistoryItem => ({
              role: m.role as "user" | "assistant",
              content: m.content,
              intent: m.meta?.intent ?? null,
              ...(Array.isArray(m.meta?.commands) ? { commands: m.meta.commands } : {}),
            }),
          )
      : [];
  const lastAssistant = history.findLast((m) => m.role === "assistant")?.content;
  // 학습 중(기본 대화만): 진행 상태를 잠금 안에서 읽는다(같은 글을 두 번 보내도 두 번째는 다음 단계로 판정된다).
  const guideRun = sessionId === null ? await getLiveGuideRun(diagramId) : null;
  const learning = guideRun?.status === "active";
  // 되묻기에 답한 차례: 이 대화의 마지막 AI 글이 되물은 것이면 그때의 요청을 고른 답과 함께 그린다(학습 중에는 되묻지 않는다).
  const picked = learning ? {} : validChoices(args.choices);
  const lastRow = rows.findLast((m) => m.role === "assistant");
  const pendingText = Object.keys(picked).length > 0 ? (lastRow?.meta?.clarify?.text ?? null) : null;
  const { clean, mentions } = parseMentions(pendingText ?? args.text, state);
  const userMsg = await createMessage(diagramId, "user", args.text, { mentions: mentions.map((m) => m.id) }, sessionId);

  const counts = () => ({ nodes: Object.keys(state.nodes).length, edges: Object.keys(state.edges).length });

  // 망 지식(계정 공통). 못 읽으면 망 블록·종류 붙이기·연결 방식 판정 없이 지금처럼 돈다.
  // 빠진 정보 수는 화면 체크리스트와 같게 지식으로 센다(망 종류 줄 포함).
  const knowledge: NetworkKnowledge | null = await getNetworkKnowledge(args.userId).catch((err) => {
    console.error("chat network knowledge failed", err);
    return null;
  });

  // 학습 중이면 가이드 차례를 돌린다. 질문만 돌려받아 아래 질문 답변 경로를 탄다(의도 분류·되묻기 없이).
  let guideIntent: Intent | null = null;
  if (guideRun && learning) {
    const guided = await runGuideTurn(
      { userId: args.userId, diagramId, text: args.text, userMessageId: userMsg.id, state, knowledge, run: guideRun, signal, emit },
      { clef: deps.clef },
    );
    if (guided.handled) {
      log.set({ route: "guide", status: "complete" });
      return;
    }
    guideIntent = guided.intent;
  }

  if (!deps.qwen) {
    log.set({ route: "none", status: "ai_unavailable" });
    emit({ t: "start", messageId: userMsg.id, intent: null });
    emit({ t: "error", message: AI_UNAVAILABLE_MESSAGE });
    // 응답 메시지는 남기지 않는다. 클라이언트가 깨끗이 정리하도록 done 을 보낸다.
    emit(doneEvent({ version: null, status: "complete", applied: 0, changed: 0, skipped: 0, missing: computeMissing(state, knowledge ?? undefined).count, ...counts(), assistantMessageId: "" }));
    return;
  }

  // 차례 시작 상태의 열린(모름 아닌) 빠진 정보. 값만 알려 주는 답을 분류·반영하는 데 쓴다.
  // 망 종류(영역 항목)는 AI 가 프롬프트의 망 지식으로 추정하므로 넘기지 않는다.
  const openMissing = computeMissing(state).items.filter((m) => !m.unknown && m.targetKind !== "group");
  const openItems = clefOpenItems(state, openMissing, { text: clean, lastAssistant, mentionIds: mentions.map((m) => m.id) });
  // 되묻기에 답한 차례는 분류하지 않는다(이미 구성 변경으로 분류된 요청을 이어 그린다).
  // Clef 가 실제로 낸 판정(확신 미달로 버린 것 포함). 부르지 않았으면 undefined, 답을 못 받았으면 null.
  const clefSeen: { raw?: Awaited<ReturnType<typeof deps.clef.classifyIntent>> } = {};
  const intent: Intent | null =
    guideIntent ??
    (pendingText
      ? "structure_change"
      : await log.time("classifyMs", () =>
          resolveIntent(args.text, async () => (clefSeen.raw = await deps.clef.classifyIntent(clean, { lastAssistant, openItems }, signal))),
        ));
  // 분류가 어디서 틀리는지 나중에 볼 수 있게 판정·확신도를 기록에 남긴다(걸린 시간은 classifyMs). 사용자 글은 남기지 않는다.
  log.set({ intent });
  if (!pendingText && !guideIntent) {
    const raw = clefSeen.raw;
    const why = raw === undefined ? "not_called" : raw === null ? "no_answer" : intent === null ? "low_confidence" : "ok";
    log.set({ clefIntent: raw?.intent ?? null, clefConfidence: raw?.confidence ?? null, clefWhy: why });
  }
  emit({ t: "start", messageId: userMsg.id, intent });

  const says: string[] = [];
  let answer = "";
  let applied = 0;
  let changed = 0; // 구성을 바꾼 명령만(가정·흐름 제외)
  let assumed = 0; // 적용한 가정 명령
  // 흐름 명령은 구성도 상태에 적용하지 않고 모았다가 차례 끝 상태로 흐름 저장소에 적용한다(이어 쓰기 사이에도 모은다).
  const pendingFlowOps: FlowOp[] = [];
  let flowsSaved = 0;
  let plainLines = 0; // 명령 모드에서 일반 글이라 say 로 보여 준 줄 수(차례 기록용)
  let continuations = 0; // 출력 한도로 끊겨 이어 쓴 횟수(차례 기록용)
  let retried = false; // 반영 0 이라 다그쳐 다시 부른 차례(차례 기록용)
  // 명령 경로 차례에 실제로 적용한 명령. 다음 차례 기록에 JSON 줄로 다시 보낸다(명령 경로가 아니면 undefined).
  let turnCommands: Command[] | undefined;
  // 그리기 전에 물을 갈림길. 구성 변경 요청이고, 방금 되묻기에 답한 차례가 아닐 때만 본다.
  const forks: ClarifyQuestion[] = intent === "structure_change" && !pendingText ? detectForks(clean, state) : [];
  const tally = createSkipTally();
  // 단언으로 두어 아래 콜백(log.time) 안에서 바꾼 값이 좁혀진 "complete" 로 굳지 않게 한다.
  let status = "complete" as "complete" | "aborted" | "error";
  const skip = (reason: string, key: string) => {
    tally.add(key);
    emit({ t: "skip", reason: (SKIP_PREFIX + reason).slice(0, SKIP_MAX) });
  };

  if (intent === "history") {
    log.set({ route: "history" });
    says.push(HISTORY_REPLY);
    emit({ t: "say", text: HISTORY_REPLY });
    emit({ t: "open_history" });
  } else if (intent === "layout") {
    // 배치는 클라이언트가 한다. 구성은 그대로라 AI 를 부르지 않고 버전도 만들지 않는다.
    const req = parseLayoutRequest(clean);
    // "반대로" 는 저장된 방향의 반대로 풀어 보낸다. 클라이언트는 flip 을 모른다.
    let choice: ArrangeChoice | "unsupported";
    if (req === "flip") {
      const owned = await getOwnedDiagram(args.userId, diagramId);
      choice = owned.layoutDirection === "right" ? "down" : "right";
    } else {
      choice = req;
    }
    log.set({ route: "layout", layoutRequest: req });
    const reply = layoutReply(choice);
    says.push(reply);
    emit({ t: "say", text: reply });
    if (choice !== "unsupported") emit({ t: "relayout", direction: choice });
  } else if (forks.length > 0) {
    // AI 를 부르지 않고 선택지만 보낸다. 구성은 그대로라 버전도 만들지 않는다.
    log.set({ route: "clarify" });
    says.push(CLARIFY_REPLY);
    emit({ t: "say", text: CLARIFY_REPLY });
    emit({ t: "clarify", questions: forks });
  } else {
    const answerMode = intent === "question" || intent === "other";
    log.set({ route: answerMode ? "answer" : "draw" });
    // 흐름 목록을 못 읽어도 차례는 이어 간다(흐름 없이 프롬프트를 만든다).
    const flows = await listFlows(args.userId, diagramId).catch((err) => {
      console.error("chat list flows failed", err);
      return [];
    });
    // 요청에 나온 사전 용어의 정의. 못 읽으면 없이 돈다.
    const terms = await matchUserTerms(args.userId, clean).catch((err) => {
      console.error("chat glossary match failed", err);
      return [];
    });
    const network = { ...(knowledge ? { network: knowledge } : {}), ...(terms.length ? { terms } : {}) };
    // 되묻기에 고른 답은 가정으로 먼저 남기고(다시 묻지 않게), 요청 글 끝에 붙여 AI 에게 알린다.
    const choiceCmds: Command[] = [];
    if (pendingText) {
      for (const [key, value] of Object.entries(picked)) {
        const cmd: Command = { op: "set_assumption", key, value: choiceValue(value) };
        const r = applyCommand(state, cmd);
        if (!r.ok) continue;
        state = r.state;
        choiceCmds.push(cmd);
        applied++;
        assumed++;
        emit({ t: "cmd", cmd });
      }
    }
    // 사용자가 직접 고른 가정은 이 차례에 AI 가 바꾸지 못한다(맡긴 것은 AI 가 제 값으로 쓴다).
    const lockedKeys = new Set(choiceCmds.filter((c) => c.op === "set_assumption" && picked[c.key] !== CLARIFY_AUTO).map((c) => (c.op === "set_assumption" ? c.key : "")));
    const drawText = choiceCmds.length > 0 ? `${clean}\n\n${choicesNote(picked)}` : clean;
    const messages = buildMessages({ intent, text: drawText, state, mentions, history, missing: openMissing, flows, ...network });
    const keepText = !asksStepText(clean);
    // 학습 차례가 넘긴 질문이면 판정 전에 이미 thinking 을 보냈다(한 번만 보낸다).
    if (!guideIntent) emit({ t: "status", phase: "thinking" });

    const edges = createEdgeCoalescer();
    // 흐름 명령은 받은 그대로 모으고, 저장 직전에 연결 id 를 다시 바꾼다(흐름 명령 뒤에 짝을 알게 될 수 있다).
    // 연결 id 를 바꾼 뒤 단계 글 지키기를 한다(keepStepText 는 연결·시작 노드로 맞춘다).
    const flowCmds: FlowCommand[] = [];
    // 단계 글을 고쳐 달라는 요청이 아니면, 남는 단계의 글은 원래 흐름 것을 쓴다.
    const prepareFlow = (c: FlowCommand) => {
      const mapped = edges.mapFlow(c);
      return keepText ? keepStepText(mapped, flows) : mapped;
    };
    // 이미 있는 흐름 id 의 add_flow 는 그 흐름을 고치는 update_flow 로 받는다(모델이 고치기를 add_flow 로 쓰는 일이 있다).
    const retargetFlow = createFlowRetarget(flows.map((f) => f.id));
    const appliedCmds: Command[] = [...choiceCmds];
    if (!answerMode) turnCommands = appliedCmds;
    const applyOne = (raw: Command) => {
      if (isFlowCommand(raw)) {
        const cmd = retargetFlow(raw);
        flowCmds.push(cmd);
        if (applied === 0) emit({ t: "status", phase: "drawing" });
        applied++;
        emit({ t: "cmd", cmd: prepareFlow(cmd) });
        return;
      }
      const cmd = raw;
      if (cmd.op === "set_assumption" && lockedKeys.has(cmd.key)) return;
      // 지식에 없는 종류(지운·숨긴 것)가 붙은 망은 종류 없음으로 보고 AI 가 다시 붙이게 한다.
      const r = applyCommand(state, cmd, knowledge ? { netTypes: knowledge.types } : {});
      if (!r.ok) return skip(`적용할 수 없는 명령(${cmd.op}) ${r.error}`, skipKey("apply", cmd.op, r.error));
      state = r.state;
      if (applied === 0) emit({ t: "status", phase: "drawing" });
      applied++;
      if (isStructural(cmd)) changed++;
      else assumed++;
      appliedCmds.push(cmd);
      emit({ t: "cmd", cmd });
    };

    const onLine = (raw: unknown) => {
      if (signal.aborted) return;
      if (raw && typeof raw === "object" && (raw as { op?: unknown }).op === "say") {
        const text = (raw as { text?: unknown }).text;
        if (typeof text === "string" && text.trim() !== "") {
          says.push(text);
          emit({ t: "say", text });
        } else skip("내용이 없는 안내 줄", skipKey("empty_say"));
        return;
      }
      const op = opName(raw);
      // 서버만 만드는 명령(set_link_guess)은 AI 가 써도 모르는 명령처럼 건너뛴다.
      if (!KNOWN_OPS.has(op) || SERVER_ONLY_OPS.has(op as Command["op"])) return skip(`지원하지 않는 명령(${op})`, skipKey("unknown_op", op));
      const parsed = parseCommand(normalizeAiCommand(raw));
      if (!parsed.ok) return skip(`형식이 맞지 않는 명령(${op})`, skipKey("invalid", op, parsed.error));
      // 망 종류는 망 지식에 있는 key 만 붙인다(null 은 지우기). 지식을 못 읽었으면 모두 건너뛴다.
      if (parsed.cmd.op === "set_zone_type" && (!knowledge || (parsed.cmd.type !== null && !Object.hasOwn(knowledge.types, parsed.cmd.type)))) {
        return skip(`알 수 없는 망 종류(${parsed.cmd.type})`, skipKey("invalid", op, "unknown net type"));
      }
      // 같은 두 노드 사이 연결을 지웠다 다시 만들면 짝을 지운다(연결 id 유지). 바꾼 명령만 적용·전송한다.
      for (const cmd of edges.push(parsed.cmd, state)) applyOne(cmd);
    };
    // 미뤄 둔 연결 지우기를 지금 적용한다(이어 쓰기 직전·차례 끝). 그사이 사라진 연결은 조용히 버린다.
    const flushEdges = () => {
      for (const cmd of edges.flush(state)) applyOne(cmd);
    };
    const onBad = () => {
      if (!signal.aborted) skip("읽을 수 없는 줄", skipKey("bad_json"));
    };
    // 명령 모드인데 모델이 JSON 대신 일반 글로 답하면(질문으로 읽은 경우가 많다) 버리지 않고 say 처럼 보여 준다.
    const onText = (text: string) => {
      if (signal.aborted) return;
      plainLines++;
      says.push(text);
      emit({ t: "say", text });
    };

    // 답변 경로: <think> 를 지운 글만 보내고, 보낸 글 그대로 모아 저장한다(중단·오류여도).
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
    // Qwen 단계 전체(이어 쓰기·다그침 재시도 포함)를 modelMs 로 잰다.
    await log.time("modelMs", async () => {
      try {
        if (answerMode) {
          await qwen.streamCompletion(messages, {
            signal,
            onDelta(delta) {
              if (!signal.aborted) stripper.push(delta);
            },
          });
          if (signal.aborted) throw abortError();
          stripper.end();
        } else {
          // 명령 경로: 출력 한도로 끊기면(finish_reason "length") 지금까지 반영한 상태를 다시 보내 이어 쓰게 한다.
          // 같은 차례라 cmd 는 계속 같은 스트림으로 가고, 버전은 차례 끝에 한 번만 만든다.
          const draw = async (first: typeof messages) => {
            let msgs = first;
            for (let part = 1; ; part++) {
              const appliedBefore = applied;
              const parser = createJsonlParser(onLine, onBad, onText);
              const r = await qwen.streamCompletion(msgs, {
                signal,
                onDelta(delta) {
                  if (!signal.aborted) parser.push(delta);
                },
              });
              if (signal.aborted) throw abortError();
              // 이번 호출이 아무것도 반영하지 못했으면(같은 걸 되풀이하는 등) 더 이어 쓰지 않는다. 미뤄 둔 연결 지우기도 반영으로 센다.
              const more = r.finishReason === "length" && part <= MAX_CONTINUATIONS && (applied > appliedBefore || edges.pending() > 0);
              // 이어 쓸 때만 끊긴 마지막 줄을 조용히 버린다(마지막 시도까지 끊기면 지금처럼 건너뜀으로 센다).
              parser.end({ dropPartial: more });
              if (!more) break;
              // 이어 쓰기는 지금 상태를 보고 쓰므로, 미뤄 둔 지우기를 먼저 적용한다.
              flushEdges();
              continuations++;
              const n = part + 1;
              console.info("[chat] output cut by length, continuing", { diagramId, part: n });
              emit({ t: "status", phase: "drawing", part: { n, of: MAX_CONTINUATIONS + 1 } });
              msgs = buildMessages({ intent, text: drawText, state, mentions, history, missing: openMissing, continuation: true, flows, ...network });
            }
          };
          await draw(messages);
          // 구성 변경 요청인데 아무것도 반영하지 못했으면(say 만 쓰고 멈추는 흔들림) 다그치는 한 줄을 붙여 한 번만 다시 부른다.
          if (intent === "structure_change" && applied === 0 && edges.pending() === 0) {
            console.info("[chat] no change on a structure request, retrying once", { diagramId });
            retried = true;
            emit({ t: "status", phase: "drawing", retry: true });
            await draw(buildMessages({ intent, text: drawText, state, mentions, history, missing: openMissing, retry: true, flows, ...network }));
          }
        }
      } catch (err) {
        status = streamFailure(err, { outer: args.signal, signal, timeout }, emit);
        if (status === "error") log.set({ error: failReason(err, args.signal) });
      }
    });
    log.set({ continuations, retried, plainLines });
    // 중단·오류여도 미뤄 둔 지우기는 적용한다(바로 적용했을 때와 같은 결과). 그다음 흐름 명령을 마지막 짝 정보로 바꾼다.
    flushEdges();
    const preparedFlows = flowCmds.map((c) => prepareFlow(c));
    appliedCmds.push(...preparedFlows);
    pendingFlowOps.push(...preparedFlows.map((c) => toFlowOp(c)));
    answer = shown.trim();
  }

  let fresh: Warning[] = [];
  let warningCounts: WarningCounts | undefined;
  // 이번 차례에 망연계(guess)가 끼어든 연결. 흐름 단계를 나누는 데 쓴다.
  let splits: StepSplit[] = [];
  // 구성도를 바꾼 명령(구성·가정)이 있을 때만 정리·점검·버전을 한다. 흐름만 바꾼 차례는 버전을 만들지 않는다.
  // 점검은 AI 를 부르므로 저장 트랜잭션 앞에서 한다.
  if (changed + assumed > 0) {
    // 비게 된 영역 지우기와 망연계 기록. 클라이언트도 같은 명령으로 맞추도록 적용한 순서대로 보낸다.
    const settled = settleTurn(turnStartState, state);
    for (const cmd of settled.emitted) emit({ t: "cmd", cmd });
    state = settled.state;
    splits = settled.splits;
    // 변경이 있었던 차례만 점검한다. 중단·오류면 이미 중단된 신호로 불러 코드 규칙만 받는다.
    if (status === "complete") emit({ t: "status", phase: "checking" });
    const checkSignal = status === "complete" ? signal : AbortSignal.abort();
    const checked = await log.time("checkMs", () =>
      checkWarnings(state, prevWarnings, { clef: deps.clef, qwen: deps.qwen }, checkSignal, knowledge ? { knowledge } : {}),
    );
    log.set({ exposedJudged: checked.exposed.judged, exposedFailed: checked.exposed.failed, exposedPending: checked.exposed.pending });
    // 점검 중 중단·시간 초과면 버전·메타·done 모두 중단됨으로 따른다.
    if (status === "complete" && signal.aborted) {
      status = "aborted";
      if (timeout.aborted && !args.signal.aborted) emit({ t: "error", message: TIMEOUT_MESSAGE });
    }
    // DB 노출 판정 지문도 상태에 넣어 버전과 함께 저장한다. 비었으면 필드를 뺀다.
    const { exposedChecks: _old, ...rest } = state;
    state = { ...rest, warnings: checked.warnings, ...(Object.keys(checked.exposedChecks).length ? { exposedChecks: checked.exposedChecks } : {}) };
    fresh = checked.fresh;
    // 주의 칩: 새 경고만 세면 그대로 남은 경고·해결한 경고가 안 보인다. 화면 경고(무시 제외) 전후로 센다.
    const delta = warningDelta(turnStartState, state, knowledge ?? undefined);
    if (delta.fresh > 0 || delta.resolved > 0) warningCounts = delta;
  }

  // 차례 끝 저장(버전·흐름·응답 메시지)은 트랜잭션 하나로 묶는다. 다 되거나 하나도 안 된다.
  // 차례 시작 때 읽은 최신 번호와 지금 번호가 다르면(차례 도중 다른 쓰기가 버전을 만들었다) StaleVersionError 로 통째로 버린다.
  const startNumber = latest?.number ?? 0;
  const versionStatus = status === "complete" ? "complete" : "aborted";
  const finalFields = (r: { version: number | null; skipped: number }) => {
    const skipCounts = tally.counts();
    return {
      applied,
      changed,
      skipped: r.skipped,
      flowsSaved,
      ...(Object.keys(skipCounts).length > 0 ? { skipCounts } : {}),
      version: r.version,
      ...counts(),
    };
  };
  let saved: { version: number | null; skipped: number; missing: number; assistantId: string };
  try {
    saved = await log.time("saveMs", () =>
      db.transaction(async (tx) => {
        let version: number | null = null;
        if (changed + assumed > 0) {
          // 이력 한 줄: 사용자 요청 글(노드 참조는 이름으로) · 증감. 되묻기에 답한 차례면 처음 요청 글이다.
          const v = await createVersion(diagramId, state, {
            source: "ai",
            status: versionStatus,
            messageId: userMsg.id,
            summary: turnVersionSummary(clean, turnStartState, state),
            tx,
            expectedLatest: startNumber,
          });
          version = v.number;
        } else if (pendingFlowOps.length > 0) {
          // 구성은 그대로이고 흐름만 바꾼 차례: 버전을 만들지 않지만 흐름을 저장하기 전에 같은 확인을 한다.
          await lockLatestNumber(tx, diagramId, startNumber);
        }
        // 망연계가 끼어든 연결을 지나던 흐름 단계를 둘로 나눈다. AI 흐름 명령보다 먼저 한다. 실패해도 차례는 마친다.
        // 실패해도 이어 가야 하므로 savepoint 안에서 한다(Postgres 는 문장 하나가 실패하면 트랜잭션 전체를 막는다).
        if (splits.length > 0) {
          try {
            await tx.transaction((sp) =>
              rewriteFlows(
                diagramId,
                (f) => {
                  const next = splitFlowSteps(f, splits);
                  return next && next.steps.length <= FLOW_LIMITS.steps ? next : null;
                },
                { tx: sp },
              ),
            );
          } catch (err) {
            console.error("chat split flow steps failed", err);
          }
        }
        // 흐름은 차례가 끝난 상태로 검사해 저장한다(같은 차례에 만든 연결도 가리킬 수 있다). 거절은 건너뜀으로 알린다.
        if (pendingFlowOps.length > 0) {
          // 저장이 실패해도 차례는 끝까지 마친다(버전·응답 메시지·done). 흐름 저장 실패는 건너뜀 하나로 알린다. 이것도 savepoint 안에서 한다.
          try {
            const r = await tx.transaction((sp) => applyFlowOps(diagramId, state, pendingFlowOps, "ai", { tx: sp }));
            flowsSaved = r.saved;
            for (const rej of r.rejected) skip(`적용할 수 없는 흐름(${rej.id}) ${rej.reason}`, skipKey("flow", "", rej.reason));
          } catch (err) {
            console.error("chat apply flows failed", err);
            skip("흐름을 저장하지 못했어요", skipKey("flow", "", "db"));
          }
        }

        // 건너뜀 수는 흐름 거절까지 들어간 뒤에 센다.
        const skipped = tally.total();
        const missing = computeMissing(state, knowledge ?? undefined).count;
        const content = [...says, ...(answer ? [answer] : [])].join("\n");
        const meta: MessageMeta = {
          ...(intent ? { intent } : {}),
          applied,
          changed,
          skipped,
          version,
          status,
          says,
          ...(forks.length > 0 ? { clarify: { questions: forks, text: args.text } } : {}),
          ...(flowsSaved > 0 ? { flows: flowsSaved } : {}),
          ...(changed + assumed > 0 && missing > 0 ? { missing } : {}),
          ...(fresh.length > 0 ? { warnings: fresh } : {}),
          ...(warningCounts ? { warningCounts } : {}),
          ...(turnCommands ? { commands: turnCommands.slice(0, REPLAY_COMMANDS_MAX) } : {}),
          ...counts(),
        };
        const assistant = await createMessage(diagramId, "assistant", content, meta, sessionId, tx);
        return { version, skipped, missing, assistantId: assistant.id };
      }),
    );
  } catch (err) {
    // 그 밖의 오류(DB 끊김·메시지 저장 실패 등)는 그대로 올린다. 라우트가 오류 이벤트를 보내고 기록은 error 로 남는다.
    if (!(err instanceof StaleVersionError)) throw err;
    // 트랜잭션은 통째로 되돌아갔다(버전·흐름·응답 메시지 모두 없음). 트랜잭션 밖에서 안내 메시지 하나만 남긴다.
    flowsSaved = 0;
    const skipped = tally.total();
    const missing = computeMissing(state, knowledge ?? undefined).count;
    log.set({ ...finalFields({ version: null, skipped }), status: "stale", error: errorText(err) });
    const notice = await createMessage(
      diagramId,
      "assistant",
      STALE_TURN_MESSAGE,
      { ...(intent ? { intent } : {}), applied, changed, skipped, version: null, status: "error", says: [STALE_TURN_MESSAGE], ...counts() },
      sessionId,
    );
    // 화면은 done 을 받으면 서버의 최신 상태를 다시 읽어, 그렸던 명령이 끼어든 쓰기의 상태로 바뀐다.
    emit({ t: "error", message: STALE_TURN_MESSAGE });
    emit(doneEvent({ version: null, status: "aborted", applied, changed, skipped, missing, ...counts(), assistantMessageId: notice.id }));
    return;
  }

  const { version, skipped, missing } = saved;
  log.set({ ...finalFields(saved), status: endStatus(status, args.signal, timeout) });
  if (fresh.length > 0) emit({ t: "warnings", items: fresh });
  emit(
    doneEvent({
      version,
      status: status === "complete" ? "complete" : "aborted",
      applied,
      changed,
      flows: flowsSaved,
      skipped,
      missing,
      ...counts(),
      ...(warningCounts ? { warningCounts } : {}),
      assistantMessageId: saved.assistantId,
    }),
  );
}
