import { decideStep, findConflict, type StepVerdict } from "@/domain/guides/judge";
import { GUIDE_MIN_CONFIDENCE, type GuideStep } from "@/domain/guides/types";
import type { ChatEvent } from "@/server/chat/events";
import { noulProbability, type ClefClient } from "@/server/llm/clef";

/** Clef 판정 전체(대기열 대기 포함)의 상한. 재시도는 하지 않는다. 넘으면 키워드 판정으로 간다. */
export const GUIDE_CLEF_CAP_MS = 3000;

// 문구는 짧게 둔다(긴 Clef 문구는 확신도를 떨어뜨렸다).
const QUESTIONS = {
  match: { type: "noul", instructions: "사용자의 말이 이번 단계 목표를 그리도록 요청하는가" },
  question: { type: "noul", instructions: "사용자의 말이 무언가를 묻는 질문인가" },
} as const;

/**
 * 학습자의 말이 이번 단계 목표를 요청하는지, 질문인지 Clef 에 한 번에 묻는다(noul 둘, "예" 확률 0~1).
 * capMs 안에 끝나지 않거나 실패하면 둘 다 null 이다. 클라이언트가 signal 을 늦게 따르더라도 상한에서 끝낸다.
 */
export async function askClef(
  clef: ClefClient,
  text: string,
  goal: string,
  signal: AbortSignal,
): Promise<{ match: number | null; question: number | null }> {
  const stage = new AbortController();
  const handle = setTimeout(() => stage.abort(), GUIDE_CLEF_CAP_MS);
  const combined = AbortSignal.any([signal, stage.signal]);
  const ended = new Promise<never>((_resolve, reject) => {
    const onAbort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
    if (combined.aborted) onAbort();
    else combined.addEventListener("abort", onAbort, { once: true });
  });
  ended.catch(() => {});
  try {
    const answers = await Promise.race([
      clef.decide({ 사용자_말: text, 이번_단계_목표: goal }, QUESTIONS, combined, { capMs: GUIDE_CLEF_CAP_MS, maxRetries: 0 }),
      ended,
    ]);
    return { match: noulProbability(answers?.match), question: noulProbability(answers?.question) };
  } catch {
    return { match: null, question: null };
  } finally {
    clearTimeout(handle);
    stage.abort(); // 남은 리스너·요청 정리
  }
}

const NO_CLEF = { match: null, question: null } as const;

/**
 * 학습 차례의 이번 단계 판정. 구성도·글 차례가 같이 쓴다.
 * 흔한 어긋남(충돌)을 Clef 보다 먼저 한 번만 보고, 걸리면 Clef 를 부르지 않는다. 아니면 thinking 을 보낸 뒤 Clef(최대 3초)에 묻는다.
 * 판정 중에 중단됐으면(askClef 는 null 둘을 돌려준다) 키워드로 넘어가지 않고 "aborted" 를 돌려준다.
 * start 는 보내지 않는다(언제 보낼지는 호출자가 정한다).
 */
export async function judgeStep(args: {
  text: string;
  step: Pick<GuideStep, "goal" | "conflicts" | "keywords">;
  clef: ClefClient;
  signal: AbortSignal;
  emit(e: ChatEvent): void;
  diagramId: string;
  /** 사람이 읽는 단계 번호(1부터). 기록에만 쓴다. */
  n: number;
}): Promise<StepVerdict | "aborted"> {
  const { text, step, signal, diagramId, n } = args;
  const started = Date.now();
  const reply = findConflict(text, step);
  // Clef 판정 동안 진행 표시가 멈춰 보이지 않게 평소 차례처럼 thinking 을 먼저 보낸다.
  if (reply === null) args.emit({ t: "status", phase: "thinking" });
  const clef = reply === null ? await askClef(args.clef, text, step.goal, signal) : NO_CLEF;
  if (signal.aborted) {
    console.info("[guide] aborted while judging", { diagramId, step: n, ms: Date.now() - started });
    return "aborted";
  }
  const verdict = decideStep(text, step, clef, GUIDE_MIN_CONFIDENCE, reply);
  // 판정이 어디서 틀리는지 나중에 볼 수 있게 남긴다. 사용자 글은 남기지 않는다.
  console.info("[guide] verdict", { diagramId, step: n, kind: verdict.kind, clefMatch: clef.match, clefQuestion: clef.question, ms: Date.now() - started });
  return verdict;
}
