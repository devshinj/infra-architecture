import { db } from "@/db/client";
import type { TextKind } from "@/domain/diagramKinds";
import { getGuide, stageTitleOf, textStageOf } from "@/domain/guides";
import { decideStep, findConflict, type StepVerdict } from "@/domain/guides/judge";
import type { Guide, TextGuideStage, TextGuideStep } from "@/domain/guides/types";
import { guideView } from "@/domain/guides/view";
import type { ChatEvent, MessageMeta } from "@/server/chat/events";
import { createMessage } from "@/server/chat/messages";
import { TEXT_STALE_TURN_MESSAGE } from "@/server/chat/textPrompt";
import { validateMermaid } from "@/server/mermaid/validate";
import { createVersion, lockLatestNumber, StaleVersionError } from "@/server/versions";

import { askClef } from "./judge";
import { GUIDE_BROKEN_MESSAGE, saveGuideRun, type GuideRun } from "./runs";
import type { GuideTurnDeps, GuideTurnOutcome } from "./turn";

export interface TextGuideTurnArgs {
  diagramId: string;
  kind: TextKind;
  text: string;
  userMessageId: string;
  /** 차례 시작 때 읽은 최신 버전. 새 버전은 이 번호 바로 뒤에만 만든다(다른 쓰기가 끼어들면 버린다). */
  current: { number: number; text: string };
  run: GuideRun;
  signal: AbortSignal;
  emit(e: ChatEvent): void;
}

const HANDLED: GuideTurnOutcome = { handled: true };

/** 그림을 바꾸지 않은 학습 글의 메타(구성도의 quietMeta 대응). */
const QUIET: MessageMeta = { version: null, status: "complete" };

/** 질문 답 프롬프트에 싣는 학습 문맥(주제·단계 이름, 이번 걸음 목표). 걸음이 없으면 목표는 null. */
export function textGuideContext(
  run: GuideRun,
  guides: (id: string) => Guide | undefined = getGuide,
): { guideTitle: string; stageTitle: string; goal: string | null } {
  const guide = guides(run.guideId);
  const stage = guide ? textStageOf(guide, run.stage) : undefined;
  return { guideTitle: guide?.title ?? run.guideId, stageTitle: stageTitleOf(run.stage), goal: stage?.steps[run.step]?.goal ?? null };
}

/**
 * 학습 중인 글 다이어그램의 기본 대화 한 차례. 글 차례 잠금 안에서, 사용자 메시지를 저장하고 start 를 보낸 뒤 불린다.
 * 이번 걸음을 판정해 맞으면 대본 글을 새 버전으로 저장하고, 안 맞음·충돌이면 안내만 한다.
 * 질문이면 아무것도 보내지 않고(판정 중 thinking 만) { handled: false, intent: "question" } 을 돌려준다(호출자가 답만 한다).
 */
export async function runTextGuideTurn(args: TextGuideTurnArgs, deps: GuideTurnDeps): Promise<GuideTurnOutcome> {
  const { run } = args;
  const guide = (deps.guides ?? getGuide)(run.guideId);
  const stage = guide ? textStageOf(guide, run.stage) : undefined;
  const step = stage?.steps[run.step];
  const n = run.step + 1;
  if (!guide || !stage || !step) {
    await quitTurn(args, guide, n);
    return HANDLED;
  }

  const started = Date.now();
  // 흔한 어긋남은 Clef 보다 먼저 본다. 걸리면 Clef 를 부르지 않는다.
  const reply = findConflict(args.text, step);
  // Clef 판정(최대 3초) 동안 진행 표시가 멈춰 보이지 않게 thinking 을 먼저 보낸다.
  if (reply === null) args.emit({ t: "status", phase: "thinking" });
  const clef = reply === null ? await askClef(deps.clef, args.text, step.goal, args.signal) : { match: null, question: null };
  // 판정 중에 중단했으면 키워드로 넘어가 그리지 않고 중단됨으로 끝낸다.
  if (args.signal.aborted) {
    console.info("[guide] aborted while judging", { diagramId: args.diagramId, step: n, ms: Date.now() - started });
    await abortedTurn(args);
    return HANDLED;
  }
  const verdict: StepVerdict = reply !== null ? { kind: "conflict", reply } : decideStep(args.text, step, clef);
  // 판정이 어디서 틀리는지 나중에 볼 수 있게 남긴다. 사용자 글은 남기지 않는다.
  console.info("[guide] verdict", { diagramId: args.diagramId, step: n, kind: verdict.kind, clefMatch: clef.match, clefQuestion: clef.question, ms: Date.now() - started });
  if (verdict.kind === "question") return { handled: false, intent: "question" };

  if (verdict.kind === "match") await stepTurn(args, guide, stage, step);
  else await missTurn(args, guide, n, verdict.kind === "conflict" ? verdict.reply : step.miss);
  return HANDLED;
}

/** 안 맞음·충돌: 안내 글만 남긴다. 버전·진행 상태는 그대로다. */
async function missTurn(args: TextGuideTurnArgs, guide: Guide, n: number, text: string): Promise<void> {
  const { diagramId, emit } = args;
  emit({ t: "say", text });
  const msg = await createMessage(diagramId, "assistant", text, { guide: { kind: "miss", step: n }, says: [text], ...QUIET });
  emit({ t: "guide", view: guideView(args.run, guide) });
  emit({ t: "text_done", version: null, status: "complete", assistantMessageId: msg.id });
}

/** 판정 중 중단: 아무것도 바꾸지 않고 평소 글 차례가 중단됐을 때처럼 빈 응답(status aborted)을 남긴다. */
async function abortedTurn(args: TextGuideTurnArgs): Promise<void> {
  const msg = await createMessage(args.diagramId, "assistant", "", { version: null, status: "aborted" });
  args.emit({ t: "text_done", version: null, status: "aborted", assistantMessageId: msg.id });
}

/** 대본 글이 검사를 통과하지 못했거나 대본이 사라졌다: 학습을 그만두고 알린다. */
async function quitTurn(args: TextGuideTurnArgs, guide: Guide | undefined, n: number): Promise<void> {
  const { diagramId, emit } = args;
  const quit: GuideRun = { ...args.run, status: "quit" };
  await saveGuideRun(quit);
  emit({ t: "error", message: GUIDE_BROKEN_MESSAGE });
  const msg = await createMessage(diagramId, "assistant", GUIDE_BROKEN_MESSAGE, { guide: { kind: "quit", step: n }, ...QUIET });
  if (guide) emit({ t: "guide", view: guideView(quit, guide) });
  emit({ t: "text_done", version: null, status: "complete", assistantMessageId: msg.id });
}

/** 맞음: 대본 글을 한 번 더 검사하고 새 버전·진행 상태를 한 트랜잭션으로 저장한 뒤 걸음 글(마지막이면 완료 글도)을 남긴다. */
async function stepTurn(args: TextGuideTurnArgs, guide: Guide, stage: TextGuideStage, step: TextGuideStep): Promise<void> {
  const { diagramId, emit, run, current } = args;
  const n = run.step + 1;
  const check = await validateMermaid(args.kind, step.text);
  if (!check.ok) {
    console.error("[guide] step text rejected", { diagramId, guideId: run.guideId, stage: run.stage, step: n, reason: check.reason });
    await quitTurn(args, guide, n);
    return;
  }
  const last = n === stage.steps.length;

  let saved: { version: number; run: GuideRun };
  try {
    saved = await db.transaction(async (tx) => {
      await lockLatestNumber(tx, diagramId, current.number);
      const v = await createVersion(
        diagramId,
        { format: "mermaid", text: check.text },
        { source: "ai", messageId: args.userMessageId, summary: `학습 ${n}단계: ${step.goal}`, expectedLatest: current.number, tx },
      );
      const stepVersions = [...run.stepVersions, v.number];
      const mark = { version: v.number, env: null, envVersion: null, stepVersions };
      const advanced: GuideRun = { ...run, step: n, stepVersions, marks: [...run.marks, mark], status: last ? "done" : "active" };
      await saveGuideRun(advanced, tx);
      return { version: v.number, run: advanced };
    });
  } catch (err) {
    if (!(err instanceof StaleVersionError)) throw err;
    // 트랜잭션은 통째로 되돌아갔다(버전·진행 상태 그대로). 글 차례처럼 안내 메시지 하나만 남긴다.
    console.info("[guide] stale step", { diagramId, step: n, latest: err.latest });
    const notice = await createMessage(diagramId, "assistant", TEXT_STALE_TURN_MESSAGE, { version: null, status: "error" });
    emit({ t: "error", message: TEXT_STALE_TURN_MESSAGE });
    emit({ t: "text_done", version: null, status: "aborted", assistantMessageId: notice.id });
    return;
  }

  emit({ t: "say", text: step.say });
  const meta: MessageMeta = {
    guide: { kind: "step", step: n, ...(step.notes?.length ? { notes: step.notes } : {}) },
    says: [step.say],
    version: saved.version,
    status: "complete",
  };
  let lastMessage = await createMessage(diagramId, "assistant", step.say, meta);
  if (last) {
    emit({ t: "say", text: stage.outro });
    lastMessage = await createMessage(diagramId, "assistant", stage.outro, { guide: { kind: "done", outro: stage.outro }, says: [stage.outro], ...QUIET });
  }
  emit({ t: "guide", view: guideView(saved.run, guide) });
  emit({ t: "text_done", version: saved.version, status: "complete", text: check.text, assistantMessageId: lastMessage.id });
}
