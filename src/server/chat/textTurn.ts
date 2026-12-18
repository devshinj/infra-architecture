import { db } from "@/db/client";
import { lineSummary, TEXT_MAX, type TextKind } from "@/domain/diagramKinds";
import { checkMessage, type MermaidCheckFail } from "@/domain/mermaidCheck";
import { failReason } from "@/server/llm/failReason";
import type { ChatMessage, QwenClient } from "@/server/llm/qwen";
import { createThinkStripper } from "@/server/llm/think";
import { validateMermaid } from "@/server/mermaid/validate";
import { getLiveGuideRun, isLearning, LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { runTextGuideTurn, textGuideContext } from "@/server/guide/textTurn";
import { ValidationError } from "@/server/projects";
import { createVersion, getLatestText, lockLatestNumber, StaleVersionError } from "@/server/versions";

import type { ChatEvent, MessageMeta } from "./events";
import { createFenceSplitter } from "./fence";
import { createMessage, listMessages } from "./messages";
import {
  AI_UNAVAILABLE_MESSAGE,
  HISTORY_FETCH,
  streamFailure,
  TIMEOUT_MESSAGE,
  turnSignals,
  type ChatDeps,
} from "./pipeline";
import { buildGuideAnswerMessages, buildTextMessages, retryMessage, TEXT_SAVED_FALLBACK, TEXT_STALE_TURN_MESSAGE } from "./textPrompt";
import { endStatus, errorText, guideLogFields, type TurnRecorder } from "./turnLog";
import { runTurnShell, type ChatSessionTarget, type ChatTurnResult } from "./turnShell";

/** 검사에 실패한 글을 다시 쓰게 하는 최대 횟수. 처음 요청까지 최대 1+2 번 부른다. */
export const MAX_TEXT_RETRIES = 2;
export const TEXT_FAILED_MESSAGE = "문법이 맞지 않아 그리지 못했어요.";
export { TEXT_STALE_TURN_MESSAGE };

/** 학습 중 질문에 글 없이 블록으로만 답했을 때 대신 보여 줄 답. */
const ASK_EMPTY_ANSWER = "답을 만들지 못했어요. 다시 물어봐 주세요.";

// 닫히지 않은 블록(출력 한도로 끊김)·빈 블록은 검사하지 않고 이 사유로 다시 쓰게 한다.
const UNCLOSED: MermaidCheckFail = { ok: false, reason: "syntax", message: "```mermaid 블록이 ``` 로 닫히지 않았어요(글이 끊겼어요)" };
const EMPTY: MermaidCheckFail = { ok: false, reason: "syntax", message: "```mermaid 블록이 비어 있어요" };

interface TextTurnArgs {
  userId: string;
  diagramId: string;
  kind: TextKind;
  text: string;
  session?: ChatSessionTarget;
  signal: AbortSignal;
  emit(e: ChatEvent): void;
}

type TextDeps = Pick<ChatDeps, "qwen" | "clef" | "turnTimeoutMs">;

/**
 * 글(Mermaid) 다이어그램 대화 한 차례. 모델에게 글 전체를 받아 문법 검사를 통과했을 때만 새 버전으로 저장한다.
 * 학습 중(기본 대화)이면 학습 차례가 먼저 판정한다. 겉부분(소유·세션·자리·잠금·기록)은 인프라 차례와 같은 runTurnShell 을 쓴다.
 */
export function runTextTurn(args: TextTurnArgs, deps: TextDeps): Promise<ChatTurnResult> {
  return runTurnShell(args, {
    async precheck(target) {
      // 학습 대화는 기본 대화에만 쌓는다. 학습 중에는 대화 세션을 쓰지 않는다(구성도와 같다).
      if (target !== undefined && (await isLearning(args.diagramId))) throw new ValidationError(LEARNING_LOCKED_MESSAGE);
    },
    locked: (c) => lockedTextTurn({ ...args, emit: c.emit }, c.sessionId, c.followUp, deps, c.log),
  });
}

const abortError = () => new DOMException("The operation was aborted.", "AbortError");

// 닫히지 않은·빈 블록은 사용자에게 문법 문구 대신 원인을 말한다(모델에게는 위 사유 글을 그대로 준다).
const DRAFT_MESSAGE = new Map<MermaidCheckFail, string>([
  [UNCLOSED, "글이 끝까지 오지 않았어요."],
  [EMPTY, "그림 글이 비어 있었어요."],
]);

function draftErrorOf(fail: MermaidCheckFail, kind: TextKind): { line?: number; message: string } {
  const own = DRAFT_MESSAGE.get(fail);
  if (own) return { message: own };
  return { ...(fail.reason === "syntax" && fail.line ? { line: fail.line } : {}), message: checkMessage(fail, kind) };
}

type Outcome = { kind: "none" } | { kind: "ok"; text: string } | { kind: "fail"; draft: string; fail: MermaidCheckFail };

async function lockedTextTurn(args: TextTurnArgs, sessionId: string | null, followUp: boolean, deps: TextDeps, log: TurnRecorder): Promise<void> {
  const { diagramId, kind, emit } = args;
  log.set({ route: "text" });
  const { signal, timeout } = turnSignals(args.signal, deps);

  const latest = await getLatestText(diagramId);
  const current = latest?.text ?? "";
  const startNumber = latest?.number ?? 0;
  // 이 대화 줄기만 본다. 새 세션은 기록이 없어 읽지 않는다.
  const rows = sessionId === null || followUp ? await listMessages(diagramId, HISTORY_FETCH, sessionId) : [];
  const history = rows.flatMap((m) => (m.role === "user" || m.role === "assistant" ? [{ role: m.role, content: m.content }] : []));
  const userMsg = await createMessage(diagramId, "user", args.text, {}, sessionId);
  emit({ t: "start", messageId: userMsg.id, intent: null });

  // 학습 중(기본 대화만): 진행 상태를 잠금 안에서 읽어 학습 차례가 먼저 판정한다. 질문만 돌려받아 아래에서 답만 한다.
  const guideRun = sessionId === null ? await getLiveGuideRun(diagramId) : null;
  let asking: ReturnType<typeof textGuideContext> | null = null;
  if (guideRun?.status === "active") {
    const guided = await runTextGuideTurn(
      { diagramId, kind, text: args.text, userMessageId: userMsg.id, current: { number: startNumber, text: current }, run: guideRun, signal, emit },
      { clef: deps.clef },
    );
    if (guided.handled) {
      log.set(guideLogFields(guided, args.signal, timeout));
      return;
    }
    asking = textGuideContext(guideRun);
    log.set({ route: "answer" });
  }

  if (!deps.qwen) {
    log.set({ route: "none", status: "ai_unavailable" });
    emit({ t: "error", message: AI_UNAVAILABLE_MESSAGE });
    // 응답 메시지는 남기지 않는다. 클라이언트가 깨끗이 정리하도록 text_done 을 보낸다(인프라 차례와 같다).
    emit({ t: "text_done", version: null, status: "complete", assistantMessageId: "" });
    return;
  }
  const qwen: QwenClient = deps.qwen;
  // 학습 차례가 넘긴 질문이면 판정 전에 이미 thinking 을 보냈다(한 번만 보낸다).
  if (!asking) emit({ t: "status", phase: "thinking" });

  // 흘려 보인 설명 글(첫 답의 블록 앞 글만). 중단돼도 보인 만큼 저장한다.
  let shown = "";
  let status = "complete" as "complete" | "aborted" | "error";
  let retries = 0;
  let outcome: Outcome = { kind: "none" };

  /** 한 번 부른다. 첫 답만 블록 앞 글을 answer 로 흘린다. think 를 지운 원문(블록 포함)과 블록을 돌려준다. */
  const callModel = async (messages: ChatMessage[], first: boolean) => {
    let raw = "";
    let pending = "";
    // 조각 하나에서 나온 글은 answer 하나로 모아 보낸다.
    const flush = () => {
      if (pending !== "" && !signal.aborted) {
        shown += pending;
        emit({ t: "answer", delta: pending });
      }
      pending = "";
    };
    const splitter = createFenceSplitter(
      (d) => {
        if (first) pending += d;
      },
      () => {
        if (!first) return;
        flush();
        if (!asking) emit({ t: "status", phase: "drawing" });
      },
    );
    const stripper = createThinkStripper((t) => {
      raw += t;
      splitter.push(t);
    });
    await log.time("modelMs", () =>
      qwen.streamCompletion(messages, {
        signal,
        onDelta(delta) {
          if (signal.aborted) return;
          stripper.push(delta);
          flush();
        },
      }),
    );
    if (signal.aborted) throw abortError();
    stripper.end();
    const r = splitter.end();
    flush();
    return { raw, block: r.block, closed: r.closed };
  };

  try {
    const base = asking
      ? buildGuideAnswerMessages({ kind, ...asking, current, history, text: args.text })
      : buildTextMessages({ kind, current, history, text: args.text });
    let messages = base;
    for (let attempt = 0; ; attempt++) {
      const ans = await callModel(messages, attempt === 0);
      // 학습 중 질문은 답만 한다: 블록이 섞여 와도 버리고 버전을 만들지 않는다.
      if (asking) break;
      if (ans.block === null) {
        // 첫 답에 블록이 없으면 질문에 답한 것이다. 다시 쓰라는데 블록이 없으면 앞선 실패를 그대로 둔다.
        if (attempt === 0) break;
      } else {
        let fail: MermaidCheckFail;
        if (!ans.closed) fail = UNCLOSED;
        else if (ans.block.trim() === "") fail = EMPTY;
        else {
          emit({ t: "status", phase: "checking" });
          const block = ans.block;
          const check = await log.time("checkMs", () => validateMermaid(kind, block));
          if (check.ok) {
            outcome = { kind: "ok", text: check.text };
            break;
          }
          fail = check;
        }
        outcome = { kind: "fail", draft: ans.block.slice(0, TEXT_MAX), fail };
      }
      if (attempt >= MAX_TEXT_RETRIES || outcome.kind !== "fail") break;
      // 앞선 답(블록까지 원문)과 검사 오류를 돌려주고 글 전체를 다시 쓰게 한다. 다시 쓴 답의 글은 흘리지 않는다.
      retries++;
      emit({ t: "status", phase: "drawing", retry: true });
      messages = [...base, { role: "assistant", content: ans.raw }, retryMessage(outcome.fail, kind)];
    }
  } catch (err) {
    status = streamFailure(err, { outer: args.signal, signal, timeout }, emit, "text");
    if (status === "error") log.set({ error: failReason(err, args.signal) });
  }
  // 검사 중에 끊겼어도 저장하지 않는다.
  if (status === "complete" && signal.aborted) {
    status = "aborted";
    if (timeout.aborted && !args.signal.aborted) emit({ t: "error", message: TIMEOUT_MESSAGE });
  }
  log.set({ retried: retries > 0 });

  const prose = shown.trim();
  const sep = prose !== "" && !shown.endsWith("\n") ? "\n" : "";
  const save = (content: string, meta: MessageMeta) => log.time("saveMs", () => createMessage(diagramId, "assistant", content, meta, sessionId));

  // 중단·시간 초과·오류: 버전 없이 보인 글만 남긴다.
  if (status !== "complete") {
    const msg = await save(prose, { version: null, status });
    log.set({ status: endStatus(status, args.signal, timeout), version: null });
    emit({ t: "text_done", version: null, status: "aborted", assistantMessageId: msg.id });
    return;
  }

  // 끝까지 검사를 통과하지 못했다: 버전 없이 마지막 글을 초안으로 남긴다.
  if (outcome.kind === "fail") {
    const draftError = draftErrorOf(outcome.fail, kind);
    const msg = await save(prose ? `${prose}\n${TEXT_FAILED_MESSAGE}` : TEXT_FAILED_MESSAGE, { version: null, status: "error", draft: outcome.draft, draftError });
    log.set({ status: "error", version: null, error: `check failed: ${outcome.fail.reason}` });
    emit({ t: "answer", delta: sep + TEXT_FAILED_MESSAGE });
    emit({ t: "text_done", version: null, status: "failed", draft: outcome.draft, draftError, assistantMessageId: msg.id });
    return;
  }

  // 블록이 없거나 지금 글과 같다: 버전을 만들지 않는다.
  if (outcome.kind === "none" || outcome.text === current) {
    // 학습 중 질문에 글 없이 블록으로만 답했다면 빈 말풍선이 남지 않게 짧은 답을 채운다.
    const empty = asking && prose === "";
    const msg = await save(empty ? ASK_EMPTY_ANSWER : prose, { version: null, status: "complete" });
    if (empty) emit({ t: "answer", delta: ASK_EMPTY_ANSWER });
    log.set({ status: "complete", version: null });
    emit({ t: "text_done", version: null, status: "complete", assistantMessageId: msg.id });
    return;
  }

  // 응답 메시지와 버전을 트랜잭션 하나로 저장한다. 차례 시작 때 읽은 최신 번호와 다르면(다른 쓰기가 끼어들었다) 통째로 버린다.
  const text = outcome.text;
  const content = prose || TEXT_SAVED_FALLBACK;
  let saved: { version: number; assistantId: string };
  try {
    saved = await log.time("saveMs", () =>
      db.transaction(async (tx) => {
        const next = (await lockLatestNumber(tx, diagramId, startNumber)) + 1;
        const assistant = await createMessage(diagramId, "assistant", content, { version: next, status: "complete" }, sessionId, tx);
        const v = await createVersion(
          diagramId,
          { format: "mermaid", text },
          { source: "ai", messageId: assistant.id, summary: lineSummary(current, text), expectedLatest: startNumber, tx },
        );
        return { version: v.number, assistantId: assistant.id };
      }),
    );
  } catch (err) {
    if (!(err instanceof StaleVersionError)) throw err;
    // 트랜잭션은 통째로 되돌아갔다. 트랜잭션 밖에서 안내 메시지 하나만 남긴다.
    log.set({ status: "stale", version: null, error: errorText(err) });
    const notice = await createMessage(diagramId, "assistant", TEXT_STALE_TURN_MESSAGE, { version: null, status: "error" }, sessionId);
    emit({ t: "error", message: TEXT_STALE_TURN_MESSAGE });
    emit({ t: "text_done", version: null, status: "aborted", assistantMessageId: notice.id });
    return;
  }
  log.set({ status: "complete", version: saved.version });
  if (!prose) emit({ t: "answer", delta: TEXT_SAVED_FALLBACK });
  emit({ t: "text_done", version: saved.version, status: "complete", text, assistantMessageId: saved.assistantId });
}
