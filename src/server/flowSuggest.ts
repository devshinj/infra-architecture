import { and, eq, isNull } from "drizzle-orm";

import { db } from "@/db/client";
import { diagrams, flows } from "@/db/schema";
import { parseCommand, toFlowOp } from "@/domain/commands";
import { checkFlow, FLOW_LIMITS, type Flow, type FlowOp } from "@/domain/flows";
import type { DiagramState } from "@/domain/types";
import { defaultChatDeps } from "@/server/chat/deps";
import { withDiagramLock } from "@/server/chat/lock";
import { normalizeAiCommand } from "@/server/chat/normalize";
import { BACKGROUND_WAIT_MS, withBackgroundSlot } from "@/server/chat/userTurns";
import { buildFlowSuggestMessages } from "@/server/chat/prompt";
import { applyFlowOps, FLOW_BUSY_MESSAGE } from "@/server/flows";
import { createJsonlParser } from "@/server/llm/jsonl";
import { failReason, logGaveUp } from "@/server/llm/failReason";
import type { ChatMessage, QwenClient } from "@/server/llm/qwen";
import { isLearning, LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { getOwnedInfraDiagram } from "@/server/projects";
import { getLatestInfraState } from "@/server/versions";

export const FLOW_SUGGEST_BUSY_MESSAGE = FLOW_BUSY_MESSAGE;
export const FLOW_SUGGEST_FAIL_MESSAGE = "흐름을 만들지 못했어요. 다시 시도해 주세요.";
export const FLOW_SUGGEST_LIMIT_MESSAGE = `흐름은 구성도마다 ${FLOW_LIMITS.flows}개까지예요. 필요 없는 흐름을 지운 뒤 다시 해 주세요.`;
// 한 번에 저장하는 제안 흐름 수의 상한(프롬프트는 3~5개를 요청한다).
const SUGGEST_MAX = 5;
// Qwen 요청 1건의 상한. 실패하거나 쓸 흐름이 하나도 없으면 1회 다시 요청한다.
const QWEN_TIMEOUT_MS = 30_000;
const ATTEMPTS = 2;
// 저장할 때 대화 차례가 잠금을 쥐고 있으면 잠깐씩 기다렸다 다시 잡는다.
const LOCK_TRIES = 5;
const LOCK_WAIT_MS = 1000;

type AddFlowOp = Extract<FlowOp, { op: "add_flow" }>;

export type SuggestResult = { ok: true; saved: number } | { ok: false; message: string };

/** 흐름 제안이 쓰는 저장소 함수. 단위 테스트는 가짜를 넣는다. */
export interface FlowSuggestRepo {
  /** 남의 것·없는 것이면 NotFoundError 를 던진다. */
  getOwnedDiagram(userId: string, diagramId: string): Promise<unknown>;
  isLearning(diagramId: string): Promise<boolean>;
  withLock<T>(diagramId: string, fn: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false }>;
  /**
   * 제안 시각을 적는다. onlyFirst 면 아직 제안한 적 없을 때만 적고, 적었는지 돌려준다
   * (동시에 온 자동 제안이 두 번 돌지 않게).
   */
  claimSuggest(diagramId: string, at: Date, onlyFirst: boolean): Promise<boolean>;
  /** 제안 시각이 아직 at 그대로일 때만 지운다(그 사이 다른 제안이 새로 적었으면 둔다). */
  releaseSuggest(diagramId: string, at: Date): Promise<void>;
  getLatestState(diagramId: string): Promise<{ state: DiagramState } | null>;
  listFlows(diagramId: string): Promise<Flow[]>;
  applyFlowOps(diagramId: string, state: DiagramState, ops: FlowOp[], source: "ai"): Promise<{ saved: number; rejected: { id: string; reason: string }[] }>;
}

export interface FlowSuggestDeps {
  qwen: QwenClient | null;
  repo: FlowSuggestRepo;
  now: () => Date;
  sleep: (ms: number) => Promise<void>;
  /** 배경 작업 자리를 기다려 주는 시간(ms). */
  slotWaitMs: number;
}

const dbRepo: FlowSuggestRepo = {
  getOwnedDiagram: getOwnedInfraDiagram,
  isLearning,
  withLock: withDiagramLock,
  async claimSuggest(diagramId, at, onlyFirst) {
    const where = onlyFirst ? and(eq(diagrams.id, diagramId), isNull(diagrams.flowsSuggestedAt)) : eq(diagrams.id, diagramId);
    const rows = await db.update(diagrams).set({ flowsSuggestedAt: at }).where(where).returning({ id: diagrams.id });
    return rows.length > 0;
  },
  async releaseSuggest(diagramId, at) {
    await db
      .update(diagrams)
      .set({ flowsSuggestedAt: null })
      .where(and(eq(diagrams.id, diagramId), eq(diagrams.flowsSuggestedAt, at)));
  },
  getLatestState: getLatestInfraState,
  async listFlows(diagramId) {
    const rows = await db.select({ data: flows.data }).from(flows).where(eq(flows.diagramId, diagramId));
    return rows.map((r) => r.data);
  },
  applyFlowOps,
};

type DepsInput = Partial<Omit<FlowSuggestDeps, "repo">> & { repo?: Partial<FlowSuggestRepo> };

function resolveDeps(input: DepsInput): FlowSuggestDeps {
  return {
    // qwen 을 넘기면 기본 클라이언트(환경 설정)를 만들지 않는다.
    qwen: "qwen" in input ? (input.qwen ?? null) : defaultChatDeps().qwen,
    repo: { ...dbRepo, ...input.repo },
    now: input.now ?? (() => new Date()),
    sleep: input.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
    slotWaitMs: input.slotWaitMs ?? BACKGROUND_WAIT_MS,
  };
}

async function complete(qwen: QwenClient, messages: ChatMessage[], signal?: AbortSignal): Promise<string | null> {
  const timeout = AbortSignal.timeout(QWEN_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let streamed = "";
  try {
    const r = await qwen.streamCompletion(messages, {
      signal: combined,
      onDelta(d) {
        streamed += d;
      },
    });
    return r.text || streamed;
  } catch (err) {
    logGaveUp("flow-suggest", { stage: "complete", reason: failReason(err, signal) });
    return null;
  }
}

/**
 * 모델 출력에서 쓸 수 있는 add_flow 만 고른다(최대 SUGGEST_MAX 개).
 * 다른 명령·깨진 줄·형식 오류·이미 있거나 겹치는 id·구성도 검사에 걸린 흐름은 버린다.
 */
function pickFlows(text: string, state: DiagramState, takenIds: Set<string>): AddFlowOp[] {
  const picked: AddFlowOp[] = [];
  const taken = new Set(takenIds);
  const parser = createJsonlParser(
    (value) => {
      if (picked.length >= SUGGEST_MAX) return;
      if (!value || typeof value !== "object" || (value as { op?: unknown }).op !== "add_flow") return;
      const parsed = parseCommand(normalizeAiCommand(value));
      if (!parsed.ok || parsed.cmd.op !== "add_flow") return;
      const op = toFlowOp(parsed.cmd) as AddFlowOp;
      if (taken.has(op.id)) return;
      if (checkFlow(state, { id: op.id, name: op.name, origin: op.origin, steps: op.steps }).length) return;
      taken.add(op.id);
      picked.push(op);
    },
    () => {},
  );
  parser.push(text);
  parser.end({ dropPartial: true });
  return picked;
}

/**
 * 구성도의 흐름을 AI 로 제안해 "AI 제안"(미검수)으로 저장한다. 구성도 버전은 만들지 않는다.
 * - auto: 이미 제안했거나 흐름이 있으면 아무것도 하지 않는다(처음 그린 뒤 한 번만).
 * - 버튼(auto=false): 흐름이 있어도 덧붙인다. 이미 있는 흐름은 모델에게 알려 새 id 를 쓰게 한다.
 * 모델을 부르기 전에 flowsSuggestedAt 을 적는다. 자동 제안이 하나도 못 만들었거나 끝내 잠금을 못 잡으면
 * 자기가 적은 시각을 지워 다음 차례에 다시 시도하게 한다(버튼은 적은 시각을 그대로 둔다).
 * 흐름이 이미 상한(FLOW_LIMITS.flows)이면 모델을 부르지 않고 상한 안내를 돌려준다.
 * 모델 호출 중에는 잠금을 쥐지 않는다(처음 그린 직후 사용자가 보낼 다음 말을 막지 않게).
 * 저장만 잠금 안에서, 그때의 최신 구성도로 검사한다(그 사이 지워진 연결을 가리키는 흐름은 거절).
 */
export async function suggestFlows(
  userId: string,
  diagramId: string,
  opts: { auto: boolean; signal?: AbortSignal },
  depsInput: DepsInput = {},
): Promise<SuggestResult> {
  const deps = resolveDeps(depsInput);
  const { repo } = deps;
  await repo.getOwnedDiagram(userId, diagramId);
  // 학습 중에는 자동 제안은 조용히 건너뛰고, 버튼은 막힘 문구를 돌려준다.
  if (await repo.isLearning(diagramId)) return opts.auto ? { ok: true, saved: 0 } : { ok: false, message: LEARNING_LOCKED_MESSAGE };

  // 1. 준비(잠금 없음)
  const current = await repo.listFlows(diagramId);
  if (opts.auto && current.length > 0) return { ok: true, saved: 0 };
  if (current.length >= FLOW_LIMITS.flows) return { ok: false, message: FLOW_SUGGEST_LIMIT_MESSAGE };
  const fail: SuggestResult = { ok: false, message: FLOW_SUGGEST_FAIL_MESSAGE };
  const state = (await repo.getLatestState(diagramId))?.state;
  // 연결이 없으면 흐름을 만들 수 없다. 모델을 부르지 않으므로 제안 시각도 적지 않는다.
  if (!state || Object.keys(state.edges).length === 0 || !deps.qwen) return fail;
  const stamp = deps.now();
  const claimed = await repo.claimSuggest(diagramId, stamp, opts.auto);
  if (!claimed) return { ok: true, saved: 0 };
  // 자동 제안이 실패로 끝나면 적은 시각을 되돌린다(되돌리기 실패는 로그만 남긴다).
  const giveUp = async (r: SuggestResult): Promise<SuggestResult> => {
    if (opts.auto) await repo.releaseSuggest(diagramId, stamp).catch((err) => console.error("flow suggest release failed", err));
    return r;
  };

  // 2. 모델 호출(잠금 없음). 계정의 배경 작업 자리 안에서 돈다 — 설명 만들기와 같은 한도를 나눠 쓴다.
  const qwen = deps.qwen;
  const messages = buildFlowSuggestMessages(state, current);
  const taken = new Set(current.map((f) => f.id));
  const called = await withBackgroundSlot(
    userId,
    async () => {
      let found: AddFlowOp[] = [];
      for (let attempt = 0; attempt < ATTEMPTS && found.length === 0; attempt++) {
        if (opts.signal?.aborted) break;
        const out = await complete(qwen, messages, opts.signal);
        if (out !== null) {
          found = pickFlows(out, state, taken);
          if (found.length === 0) logGaveUp("flow-suggest", { stage: "parse", reason: "unreadable" });
        }
      }
      return found;
    },
    { waitMs: deps.slotWaitMs, signal: opts.signal },
  );
  if (!called.ok) return giveUp({ ok: false, message: FLOW_SUGGEST_BUSY_MESSAGE });
  const picked = called.value;
  if (picked.length === 0) return giveUp(fail);

  // 3. 저장(잠금 안, 최신 구성도로 다시 검사)
  for (let tryNo = 0; tryNo < LOCK_TRIES; tryNo++) {
    if (tryNo > 0) await deps.sleep(LOCK_WAIT_MS);
    const locked = await repo.withLock(diagramId, async (): Promise<number | "has_flows"> => {
      // 자동: 모델이 도는 사이 대화 차례가 흐름을 만들었으면 덧붙이지 않는다(실패도 아니다).
      if (opts.auto && (await repo.listFlows(diagramId)).length > 0) return "has_flows";
      const latest = (await repo.getLatestState(diagramId))?.state ?? state;
      return (await repo.applyFlowOps(diagramId, latest, picked, "ai")).saved;
    });
    if (!locked.ok) continue;
    if (locked.value === "has_flows") return { ok: true, saved: 0 };
    return locked.value > 0 ? { ok: true, saved: locked.value } : giveUp(fail);
  }
  return giveUp({ ok: false, message: FLOW_SUGGEST_BUSY_MESSAGE });
}
