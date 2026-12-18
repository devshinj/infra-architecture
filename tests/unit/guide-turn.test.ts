import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// DB 없이 학습 차례 한 번(runGuideTurn)이 무엇을 저장하고 어떤 이벤트를 보내는지 본다.
const store = vi.hoisted(() => ({
  versions: [] as { state: import("@/domain/types").DiagramState; opts: Record<string, unknown> }[],
  messages: [] as { role: string; content: string; meta: import("@/server/chat/events").MessageMeta }[],
  runs: [] as import("@/server/guide/runs").GuideRun[],
  flowCalls: [] as { ops: { id: string }[] }[],
  explainCalls: [] as string[][],
  /** null 이 아니면 글 차례의 lockLatestNumber 가 이 최신 번호로 StaleVersionError 를 던진다(다른 쓰기가 끼어든 것처럼). */
  staleLatest: null as number | null,
}));
const stale = vi.hoisted(() => {
  class StaleVersionError extends Error {
    latest: number;
    constructor(latest: number) {
      super(`latest version is ${latest}`);
      this.latest = latest;
      this.name = "StaleVersionError";
    }
  }
  return { StaleVersionError };
});

vi.mock("@/db/client", () => ({ db: { transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({}) } }));
vi.mock("@/server/versions", () => ({
  createVersion: vi.fn(async (_d: string, state: import("@/domain/types").DiagramState, opts: Record<string, unknown>) => {
    store.versions.push({ state, opts });
    return { id: `v${store.versions.length}`, number: store.versions.length };
  }),
  lockLatestNumber: vi.fn(async (_tx: unknown, _d: string, expected?: number) => {
    if (store.staleLatest !== null) throw new stale.StaleVersionError(store.staleLatest);
    return expected ?? 0;
  }),
  StaleVersionError: stale.StaleVersionError,
}));
// 글 학습 차례의 대본 글 검사. "BROKEN" 이 든 글만 문법 오류로 본다(mermaid 를 불러오지 않는다).
vi.mock("@/server/mermaid/validate", () => ({
  validateMermaid: vi.fn(async (_kind: string, text: string) =>
    text.includes("BROKEN") ? { ok: false, reason: "syntax", message: "broken" } : { ok: true, text },
  ),
}));
vi.mock("@/server/chat/messages", () => ({
  createMessage: vi.fn(async (_d: string, role: string, content: string, meta: import("@/server/chat/events").MessageMeta = {}) => {
    store.messages.push({ role, content, meta });
    return { id: `m${store.messages.length}`, createdAt: new Date() };
  }),
}));
vi.mock("@/server/flows", () => ({
  saveGuideFlows: vi.fn(async (_d: string, _s: unknown, ops: { id: string }[]) => {
    store.flowCalls.push({ ops });
    return { saved: ops.length, rejected: [] };
  }),
}));
vi.mock("@/server/explain", () => ({
  saveAuthoredExplanations: vi.fn(async (_d: string, _s: unknown, explains: Record<string, unknown>) => {
    store.explainCalls.push(Object.keys(explains));
    return Object.keys(explains).length;
  }),
}));
vi.mock("@/server/guide/runs", async (orig) => ({
  ...(await orig<typeof import("@/server/guide/runs")>()),
  saveGuideRun: vi.fn(async (run: import("@/server/guide/runs").GuideRun) => {
    store.runs.push(run);
  }),
}));

import { buildGuideState, confirmEnvironment } from "@/domain/guides/apply";
import type { Guide, GuideStep, GuideVariant, TextGuideStep } from "@/domain/guides/types";
import { emptyState, type DiagramState } from "@/domain/types";
import type { ChatEvent } from "@/server/chat/events";
import { TEXT_STALE_TURN_MESSAGE } from "@/server/chat/textPrompt";
import { askClef, judgeStep } from "@/server/guide/judge";
import { GUIDE_BROKEN_MESSAGE, type GuideRun } from "@/server/guide/runs";
import { runTextGuideTurn } from "@/server/guide/textTurn";
import { runGuideTurn } from "@/server/guide/turn";
import type { ClefAnswers, ClefClient } from "@/server/llm/clef";

const ADR = { decision: "둔다", reason: "막는다", alternative: "없음", cost: "적다" };

const S0: GuideStep = {
  id: "entry",
  goal: "외부 방화벽과 웹",
  example: "앞에 방화벽을 둬 줘",
  keywords: [["방화벽"]],
  conflicts: [{ pattern: ["방화벽", "세 대"], reply: "방화벽은 한 대로 시작해요." }],
  commands: [
    { op: "add_group", id: "dmz", group_kind: "dmz", label: "DMZ", parent: null },
    { op: "add_node", id: "fw", kind: "firewall", label: "외부 방화벽", parent: "dmz" },
    { op: "add_node", id: "web", kind: "web_server", label: "WEB", parent: "dmz" },
    { op: "add_edge", from: "fw", to: "web", edge_kind: "request", label: "HTTPS" },
    { op: "set_assumption", key: "scale", value: "작게" },
    { op: "add_flow", id: "visit", name: "방문", origin: "user", steps: [{ edge: "e-fw-web", from: "fw", short: "요청", text: "방화벽이 웹으로 보낸다." }] },
  ],
  say: "방화벽과 웹을 뒀어요.",
  notes: [{ kind: "net", text: "DMZ 는 처음 받는 구역이에요." }],
  miss: "방화벽을 말해 보세요.",
  explains: {
    "group:dmz": { role: "받는다", adr: ADR, boundary: "인터넷" },
    "node:fw": { role: "막는다", adr: ADR },
    "node:web": { role: "보인다", adr: ADR },
    "edge:e-fw-web": { flow: "요청", method: "HTTPS", why: "암호화", firewall: "443" },
  },
};
const S1: GuideStep = {
  id: "was",
  goal: "WAS",
  example: "WAS 를 붙여 줘",
  keywords: [["was"]],
  commands: [
    { op: "add_node", id: "was", kind: "was", label: "WAS", parent: "dmz" },
    { op: "add_edge", from: "web", to: "was", edge_kind: "request", label: "AJP" },
  ],
  say: "WAS 를 붙였어요.",
  miss: "WAS 를 말해 보세요.",
  explains: { "node:was": { role: "처리한다", adr: ADR } },
};
const ONPREM: GuideVariant = { environment: "사내 IDC", steps: [S0, S1], outro: "다 만들었어요.", otherEnv: [{ from: "L4", to: "ALB" }] };
const CLOUD: GuideVariant = { environment: "클라우드(AWS)", steps: [S0], outro: "끝" };
const GUIDE: Guide = { id: "mini", title: "작은 대본", intro: "", learns: [], envIntro: "어느 환경으로 만들까요?", variants: { onprem: ONPREM, cloud: CLOUD } };
const BROKEN: Guide = {
  ...GUIDE,
  id: "broken",
  variants: { onprem: { ...ONPREM, steps: [{ ...S0, commands: [{ op: "add_node", id: "x", kind: "was", label: "X", parent: "nope" }] }] } },
};
const guides = (id: string) => [GUIDE, BROKEN].find((g) => g.id === id);

const clefSays = (match: number, question: number): ClefClient & { calls: unknown[][] } => {
  const calls: unknown[][] = [];
  return {
    calls,
    async decide(...args) {
      calls.push(args);
      return { match: { type: "noul", noul: match }, question: { type: "noul", noul: question } } as ClefAnswers;
    },
    async classifyIntent() {
      throw new Error("unused");
    },
  };
};
const clefDown: ClefClient = {
  async decide() {
    throw new Error("down");
  },
  async classifyIntent() {
    throw new Error("unused");
  },
};
const clefHangs: ClefClient = {
  decide: () => new Promise<ClefAnswers>(() => {}),
  async classifyIntent() {
    throw new Error("unused");
  },
};

/** 판정을 묻는 순간 중단 단추를 누른 것처럼 ctrl 을 끊고, 신호를 따라 실패하는 Clef. */
const clefAbortsWith = (ctrl: AbortController): ClefClient => ({
  decide: (_input, _questions, signal) =>
    new Promise<ClefAnswers>((_resolve, reject) => {
      signal!.addEventListener("abort", () => reject(new DOMException("The operation was aborted.", "AbortError")), { once: true });
      ctrl.abort();
    }),
  async classifyIntent() {
    throw new Error("unused");
  },
});

const RUN: GuideRun = { diagramId: "d", guideId: "mini", env: "onprem", stage: "infra", step: 0, stepVersions: [], envVersion: 1, marks: [], status: "active" };
const ENV_STATE = confirmEnvironment(emptyState(), "사내 IDC").state;

async function turn(text: string, o: { run?: GuideRun; state?: DiagramState; clef?: ClefClient } = {}) {
  const events: ChatEvent[] = [];
  const outcome = await runGuideTurn(
    {
      userId: "u",
      diagramId: "d",
      text,
      userMessageId: "um",
      state: o.state ?? ENV_STATE,
      knowledge: null,
      run: o.run ?? RUN,
      signal: new AbortController().signal,
      emit: (e) => events.push(e),
    },
    { clef: o.clef ?? clefDown, guides },
  );
  return { events, outcome };
}

const types = (events: ChatEvent[]) => events.map((e) => e.t);
const ofType = <T extends ChatEvent["t"]>(events: ChatEvent[], t: T) => events.filter((e): e is Extract<ChatEvent, { t: T }> => e.t === t);

beforeEach(() => {
  store.versions = [];
  store.messages = [];
  store.runs = [];
  store.flowCalls = [];
  store.explainCalls = [];
  store.staleLatest = null;
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("runGuideTurn", () => {
  test("env is confirmed from text and the first step card is sent", async () => {
    const { events, outcome } = await turn("온프레미스로 할게요", { run: { ...RUN, env: null, envVersion: null }, state: emptyState() });
    // 환경 확정도 버전을 하나 만든다(done 은 버전 없이 끝나도 기록에는 만든 번호를 남긴다).
    expect(outcome).toEqual({ handled: true, status: "complete", version: 1 });
    expect(types(events)).toEqual(["start", "cmd", "say", "guide", "done"]);
    expect(ofType(events, "cmd")[0]!.cmd).toEqual({ op: "set_assumption", key: "environment", value: "사내 IDC" });
    const text = "온프레미스로 진행합니다. 위 카드의 이번 단계를 말로 요청해 보세요.";
    expect(ofType(events, "say")[0]!.text).toBe(text);
    expect(store.versions).toHaveLength(1);
    expect(store.versions[0]!.opts).toMatchObject({ source: "ai", messageId: "um", summary: "학습: 환경 온프레미스" });
    expect(store.versions[0]!.state.assumptions.environment).toEqual({ key: "environment", value: "사내 IDC", confirmed: true });
    expect(store.runs.at(-1)).toMatchObject({ env: "onprem", envVersion: 1, step: 0, status: "active" });
    expect(store.messages).toHaveLength(1);
    expect(store.messages[0]).toMatchObject({ role: "assistant", content: text });
    expect(store.messages[0]!.meta.guide).toBeUndefined();
    const view = ofType(events, "guide")[0]!.view;
    expect(view).toMatchObject({ env: "onprem", step: 0, total: 2, status: "active", current: { goal: S0.goal, example: S0.example } });
    // 환경 가정만 바꾼 차례라 평소 변경 없는 차례처럼 버전 없이 끝낸다.
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 1, changed: 0, assistantMessageId: "m1" });
  });

  test("unreadable env asks again", async () => {
    const { events, outcome } = await turn("글쎄요 잘 모르겠어요", { run: { ...RUN, env: null, envVersion: null }, state: emptyState() });
    expect(outcome).toEqual({ handled: true, status: "complete", version: null });
    expect(types(events)).toEqual(["start", "say", "guide", "done"]);
    expect(ofType(events, "say")[0]!.text).toBe(GUIDE.envIntro);
    expect(store.versions).toEqual([]);
    expect(store.runs).toEqual([]);
    expect(store.messages[0]).toMatchObject({ content: GUIDE.envIntro, meta: { guide: { kind: "env", envChoices: ["onprem", "cloud"] } } });
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, applied: 0, changed: 0 });
  });

  test("a matching step draws, versions, saves flows and explanations, and advances", async () => {
    const clef = clefSays(0.9, 0.1);
    const { events, outcome } = await turn("입구에 막는 장비를 놓아 줘", { clef });
    expect(outcome).toEqual({ handled: true, status: "complete", version: 1 });
    // Clef 에는 짧은 noul 질문 둘을 한 번에, 상한 3초·재시도 없이 묻는다.
    expect(clef.calls).toHaveLength(1);
    const [input, questions, , opts] = clef.calls[0]!;
    expect(input).toEqual({ 사용자_말: "입구에 막는 장비를 놓아 줘", 이번_단계_목표: S0.goal });
    expect(Object.keys(questions as object)).toEqual(["match", "question"]);
    expect(opts).toEqual({ capMs: 3000, maxRetries: 0 });

    expect(store.versions).toHaveLength(1);
    const v = store.versions[0]!;
    expect(v.opts).toMatchObject({ source: "ai", messageId: "um", summary: `학습 1단계: ${S0.goal}` });
    expect(Object.keys(v.state.nodes).sort()).toEqual(["fw", "web"]);
    expect(v.state.assumptions.scale).toEqual({ key: "scale", value: "작게", confirmed: true });
    expect(store.flowCalls).toEqual([{ ops: [expect.objectContaining({ op: "add_flow", id: "visit" })] }]);
    expect(store.explainCalls).toEqual([Object.keys(S0.explains)]);

    const step = store.messages.find((m) => m.meta.guide);
    expect(step).toMatchObject({ role: "assistant", content: S0.say, meta: { guide: { kind: "step", step: 1, notes: S0.notes }, version: 1, applied: 6, changed: 4, nodes: 2, edges: 1, flows: 1 } });
    expect(store.runs.at(-1)).toMatchObject({ step: 1, stepVersions: [1], status: "active" });
    expect(ofType(events, "guide")[0]!.view).toMatchObject({ step: 1, current: { goal: S1.goal } });
    expect(events.at(-1)).toMatchObject({ t: "done", version: 1, status: "complete", applied: 6, changed: 4, flows: 1, skipped: 0, nodes: 2, edges: 1 });
  });

  test("a miss sends the step's miss text and draws nothing", async () => {
    const { events, outcome } = await turn("오늘 날씨 좋네요", { clef: clefSays(0.1, 0.2) });
    expect(outcome).toEqual({ handled: true, status: "complete", version: null });
    expect(types(events)).toEqual(["status", "start", "say", "guide", "done"]);
    expect(ofType(events, "say")[0]!.text).toBe(S0.miss);
    expect(store.versions).toEqual([]);
    expect(store.runs).toEqual([]);
    expect(store.messages[0]).toMatchObject({ content: S0.miss, meta: { guide: { kind: "miss", step: 1 }, version: null, changed: 0 } });
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, applied: 0 });
  });

  test("a conflict sends its reply", async () => {
    const clef = clefSays(0.9, 0.1);
    const { events, outcome } = await turn("방화벽을 세 대 둬 줘", { clef });
    expect(outcome).toEqual({ handled: true, status: "complete", version: null });
    // 충돌은 Clef 보다 먼저 본다. 기다릴 판정이 없으니 thinking 도 보내지 않는다.
    expect(clef.calls).toEqual([]);
    expect(types(events)).toEqual(["start", "say", "guide", "done"]);
    expect(ofType(events, "say")[0]!.text).toBe("방화벽은 한 대로 시작해요.");
    expect(store.versions).toEqual([]);
    expect(store.messages[0]).toMatchObject({ meta: { guide: { kind: "miss", step: 1 } } });
  });

  test("a question is handed back as intent question", async () => {
    const { events, outcome } = await turn("DMZ 는 왜 나누나요", { clef: clefSays(0.1, 0.9) });
    expect(outcome).toEqual({ handled: false, intent: "question" });
    // 판정을 기다리는 동안의 thinking 만 보낸다. start(intent question)는 질문 답변 경로가 보낸다.
    expect(events).toEqual([{ t: "status", phase: "thinking" }]);
    expect(store.messages).toEqual([]);
    expect(store.versions).toEqual([]);
  });

  test("the last step marks the run done and sends the outro with rebuild envs", async () => {
    const state = buildGuideState(ONPREM, 1).state;
    const { events, outcome } = await turn(S1.example, { run: { ...RUN, step: 1, stepVersions: [2] }, state });
    expect(outcome).toEqual({ handled: true, status: "complete", version: 1 });
    expect(store.versions[0]!.opts).toMatchObject({ summary: `학습 2단계: ${S1.goal}` });
    // 두 단계 설명을 합쳐 현재 서명으로 다시 저장한다.
    expect(store.explainCalls).toEqual([[...Object.keys(S0.explains), ...Object.keys(S1.explains)]]);
    expect(store.runs.at(-1)).toMatchObject({ step: 2, stepVersions: [2, 1], status: "done" });
    expect(store.messages.map((m) => m.meta.guide?.kind ?? null)).toEqual(["step", "done"]);
    expect(store.messages[1]).toMatchObject({
      content: ONPREM.outro,
      meta: { guide: { kind: "done", outro: ONPREM.outro, otherEnv: ONPREM.otherEnv, rebuild: ["cloud"] } },
    });
    expect(ofType(events, "guide")[0]!.view).toMatchObject({ status: "done", step: 2, current: null });
    expect(events.at(-1)).toMatchObject({ t: "done", version: 1, assistantMessageId: "m2" });
  });

  test("a rejected guide command quits the run", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { events, outcome } = await turn(S0.example, { run: { ...RUN, guideId: "broken" } });
    expect(outcome).toEqual({ handled: true, status: "error", version: null, error: "guide broken" });
    expect(types(events)).toEqual(["status", "start", "error", "guide", "done"]);
    expect(ofType(events, "error")[0]!.message).toBe(GUIDE_BROKEN_MESSAGE);
    expect(store.versions).toEqual([]);
    expect(store.runs.at(-1)).toMatchObject({ status: "quit", step: 0 });
    expect(store.messages[0]).toMatchObject({ content: GUIDE_BROKEN_MESSAGE, meta: { guide: { kind: "quit", step: 1 } } });
    expect(ofType(events, "guide")[0]!.view.status).toBe("quit");
    expect(events.at(-1)).toMatchObject({ t: "done", version: null });
  });

  test("a missing guide quits the run and reports guide broken", async () => {
    const { events, outcome } = await turn(S0.example, { run: { ...RUN, guideId: "gone" } });
    expect(outcome).toEqual({ handled: true, status: "error", version: null, error: "guide broken" });
    expect(types(events)).toEqual(["start", "error", "done"]);
    expect(store.runs.at(-1)).toMatchObject({ status: "quit" });
  });

  test("a step past the script quits the run and reports guide broken", async () => {
    const { events, outcome } = await turn(S0.example, { run: { ...RUN, step: 9 } });
    expect(outcome).toEqual({ handled: true, status: "error", version: null, error: "guide broken" });
    expect(types(events)).toEqual(["start", "error", "guide", "done"]);
  });

  test("a hanging clef falls back to keywords within the cap", async () => {
    vi.useFakeTimers();
    let settled = false;
    const p = turn(S0.example, { clef: clefHangs }).finally(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(2999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const { outcome } = await p;
    expect(outcome).toEqual({ handled: true, status: "complete", version: 1 });
    expect(store.versions).toHaveLength(1);
    expect(store.runs.at(-1)).toMatchObject({ step: 1 });
  });

  test("an abort during the clef judgement draws nothing", async () => {
    // 중단을 누르면 Clef 는 답 없이 끝난다(askClef 는 null 둘). 키워드 판정으로 넘어가 그리면 안 된다.
    const ctrl = new AbortController();
    const events: ChatEvent[] = [];
    const outcome = await runGuideTurn(
      { userId: "u", diagramId: "d", text: S0.example, userMessageId: "um", state: ENV_STATE, knowledge: null, run: RUN, signal: ctrl.signal, emit: (e) => events.push(e) },
      { clef: clefAbortsWith(ctrl), guides },
    );
    // 호출자가 이 aborted 를 사용자 중단·시간 초과로 나눠 기록한다.
    expect(outcome).toEqual({ handled: true, status: "aborted", version: null });
    // 평소 차례가 중단됐을 때처럼 끝낸다: 그린 것 없이 중단됨(done status aborted).
    expect(types(events)).toEqual(["status", "start", "done"]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "aborted", applied: 0, changed: 0, assistantMessageId: "m1" });
    expect(store.versions).toEqual([]);
    expect(store.runs).toEqual([]);
    expect(store.flowCalls).toEqual([]);
    expect(store.explainCalls).toEqual([]);
    expect(store.messages).toEqual([{ role: "assistant", content: "", meta: expect.objectContaining({ status: "aborted", version: null, changed: 0 }) }]);
    expect(store.messages[0]!.meta.guide).toBeUndefined();
  });

  test("same text twice does not apply the step twice", async () => {
    await turn(S0.example);
    // 잠금 안에서 저장된 진행 상태·버전을 다시 읽은 것처럼 다음 차례에 넘긴다.
    const second = await turn(S0.example, { run: store.runs.at(-1)!, state: store.versions.at(-1)!.state });
    expect(store.versions).toHaveLength(1);
    expect(ofType(second.events, "say")[0]!.text).toBe(S1.miss);
    expect(store.messages.at(-1)!.meta.guide).toEqual({ kind: "miss", step: 2 });
  });

  test("the event order is thinking, start, drawing, cmd…, say, guide, done", async () => {
    const { events } = await turn(S0.example);
    // Clef 판정 전에 thinking(진행 카드가 멈춰 보이지 않게), 판정 뒤 start, 그리기 시작에 drawing.
    // 작은 대본의 WEB 한 대는 코드 규칙 경고를 낸다. 새 경고는 단계 글 앞에 온다.
    expect(types(events)).toEqual(["status", "start", "status", "cmd", "cmd", "cmd", "cmd", "cmd", "warnings", "say", "guide", "done"]);
    expect(events[0]).toEqual({ t: "status", phase: "thinking" });
    expect(events[1]).toEqual({ t: "start", messageId: "um", intent: null });
    expect(events[2]).toEqual({ t: "status", phase: "drawing" });
    expect(ofType(events, "cmd").map((e) => e.cmd.op)).toEqual(["add_group", "add_node", "add_node", "add_edge", "set_assumption"]);
  });
});

describe("judgeStep", () => {
  async function judge(text: string, o: { step?: GuideStep; clef?: ClefClient; signal?: AbortSignal } = {}) {
    const events: ChatEvent[] = [];
    const verdict = await judgeStep({
      text,
      step: o.step ?? S0,
      clef: o.clef ?? clefDown,
      signal: o.signal ?? new AbortController().signal,
      emit: (e) => events.push(e),
      diagramId: "d",
      n: 1,
    });
    return { verdict, events };
  }
  /** conflicts 를 읽을 때마다 센다(충돌 검사 횟수). */
  const counting = (step: GuideStep) => {
    const seen = { reads: 0 };
    const counted = { ...step };
    Object.defineProperty(counted, "conflicts", {
      get() {
        seen.reads++;
        return step.conflicts;
      },
    });
    return { step: counted, seen };
  };

  test("checks conflicts once, sends thinking, then asks clef once", async () => {
    const { step, seen } = counting(S0);
    const clef = clefSays(0.9, 0.1);
    const { verdict, events } = await judge("입구에 막는 장비를 놓아 줘", { step, clef });
    expect(verdict).toEqual({ kind: "match" });
    expect(events).toEqual([{ t: "status", phase: "thinking" }]);
    expect(clef.calls).toHaveLength(1);
    expect(seen.reads).toBe(1);
  });

  test("a conflict answers without thinking or clef", async () => {
    const { step, seen } = counting(S0);
    const clef = clefSays(0.9, 0.1);
    const { verdict, events } = await judge("방화벽을 세 대 둬 줘", { step, clef });
    expect(verdict).toEqual({ kind: "conflict", reply: "방화벽은 한 대로 시작해요." });
    expect(events).toEqual([]);
    expect(clef.calls).toEqual([]);
    expect(seen.reads).toBe(1);
  });

  test("an abort while judging gives aborted instead of a keyword verdict", async () => {
    const ctrl = new AbortController();
    const { verdict, events } = await judge(S0.example, { clef: clefAbortsWith(ctrl), signal: ctrl.signal });
    expect(verdict).toBe("aborted");
    expect(events).toEqual([{ t: "status", phase: "thinking" }]);
  });

  test("a question and a miss come back as verdicts, logged without the user's text", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    expect((await judge("DMZ 는 왜 나누나요", { clef: clefSays(0.1, 0.9) })).verdict).toEqual({ kind: "question" });
    expect((await judge("오늘 날씨 좋네요", { clef: clefSays(0.1, 0.2) })).verdict).toEqual({ kind: "miss" });
    expect(info).toHaveBeenCalledWith("[guide] verdict", expect.objectContaining({ diagramId: "d", step: 1, kind: "miss", clefMatch: 0.1, clefQuestion: 0.2 }));
    expect(JSON.stringify(info.mock.calls)).not.toContain("날씨");
  });
});

const T0: TextGuideStep = {
  id: "order",
  goal: "주문 흐름",
  example: "주문을 그려 줘",
  keywords: [["주문"]],
  conflicts: [{ pattern: ["주문", "세 번"], reply: "주문은 한 번이에요." }],
  text: "flowchart TD\n  A[주문] --> B[결제]",
  say: "주문을 그렸어요.",
  miss: "주문을 말해 보세요.",
};
const T1: TextGuideStep = { ...T0, id: "pay", goal: "결제", keywords: [["결제"]], conflicts: [], text: "flowchart TD\n  A --> B --> C", say: "결제를 붙였어요." };
const TEXT_GUIDE: Guide = { ...GUIDE, id: "textmini", textStages: { flow: { intro: "", steps: [T0, T1], outro: "끝" } } };
const TEXT_BROKEN: Guide = { ...GUIDE, id: "textbroken", textStages: { flow: { intro: "", steps: [{ ...T0, text: "BROKEN" }], outro: "끝" } } };
const textGuides = (id: string) => [TEXT_GUIDE, TEXT_BROKEN].find((g) => g.id === id);
const TEXT_RUN: GuideRun = { diagramId: "d", guideId: "textmini", env: null, stage: "flow", step: 0, stepVersions: [], envVersion: null, marks: [], status: "active" };

async function textTurn(text: string, o: { run?: GuideRun; clef?: ClefClient; signal?: AbortSignal } = {}) {
  const events: ChatEvent[] = [];
  const outcome = await runTextGuideTurn(
    {
      diagramId: "d",
      kind: "flowchart",
      text,
      userMessageId: "um",
      current: { number: 3, text: "flowchart TD\n  A" },
      run: o.run ?? TEXT_RUN,
      signal: o.signal ?? new AbortController().signal,
      emit: (e) => events.push(e),
    },
    { clef: o.clef ?? clefDown, guides: textGuides },
  );
  return { events, outcome };
}

describe("runTextGuideTurn", () => {
  test("a matching step saves the script text and reports the new version", async () => {
    const { events, outcome } = await textTurn(T0.example);
    expect(outcome).toEqual({ handled: true, status: "complete", version: 1 });
    expect(types(events)).toEqual(["status", "say", "guide", "text_done"]);
    expect(events[0]).toEqual({ t: "status", phase: "thinking" });
    expect(events.at(-1)).toEqual({ t: "text_done", version: 1, status: "complete", text: T0.text, assistantMessageId: "m1" });
    expect(store.runs.at(-1)).toMatchObject({ step: 1, stepVersions: [1], status: "active" });
  });

  test("a miss only guides and reports no version", async () => {
    const { events, outcome } = await textTurn("오늘 날씨 좋네요");
    expect(outcome).toEqual({ handled: true, status: "complete", version: null });
    expect(types(events)).toEqual(["status", "say", "guide", "text_done"]);
    expect(ofType(events, "say")[0]!.text).toBe(T0.miss);
    expect(events.at(-1)).toEqual({ t: "text_done", version: null, status: "complete", assistantMessageId: "m1" });
    expect(store.versions).toEqual([]);
  });

  test("a conflict replies without thinking", async () => {
    const { events, outcome } = await textTurn("주문을 세 번 해 줘");
    expect(outcome).toEqual({ handled: true, status: "complete", version: null });
    expect(types(events)).toEqual(["say", "guide", "text_done"]);
    expect(ofType(events, "say")[0]!.text).toBe("주문은 한 번이에요.");
  });

  test("a question is handed back after thinking only", async () => {
    const { events, outcome } = await textTurn("주문은 왜 나누나요", { clef: clefSays(0.1, 0.9) });
    expect(outcome).toEqual({ handled: false, intent: "question" });
    expect(events).toEqual([{ t: "status", phase: "thinking" }]);
  });

  test("an abort while judging ends as aborted", async () => {
    const ctrl = new AbortController();
    const { events, outcome } = await textTurn(T0.example, { clef: clefAbortsWith(ctrl), signal: ctrl.signal });
    expect(outcome).toEqual({ handled: true, status: "aborted", version: null });
    expect(types(events)).toEqual(["status", "text_done"]);
    expect(events.at(-1)).toEqual({ t: "text_done", version: null, status: "aborted", assistantMessageId: "m1" });
    expect(store.versions).toEqual([]);
  });

  test("a version conflict on save is stale", async () => {
    store.staleLatest = 5;
    const { events, outcome } = await textTurn(T0.example);
    expect(outcome).toEqual({ handled: true, status: "stale", version: null, error: "StaleVersionError: latest version is 5" });
    expect(types(events)).toEqual(["status", "error", "text_done"]);
    expect(ofType(events, "error")[0]!.message).toBe(TEXT_STALE_TURN_MESSAGE);
    expect(events.at(-1)).toEqual({ t: "text_done", version: null, status: "aborted", assistantMessageId: "m1" });
    expect(store.runs).toEqual([]);
  });

  test("a script text that fails the check quits with guide broken", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { events, outcome } = await textTurn(T0.example, { run: { ...TEXT_RUN, guideId: "textbroken" } });
    expect(outcome).toEqual({ handled: true, status: "error", version: null, error: "guide broken" });
    expect(types(events)).toEqual(["status", "error", "guide", "text_done"]);
    expect(events.at(-1)).toEqual({ t: "text_done", version: null, status: "complete", assistantMessageId: "m1" });
    expect(store.runs.at(-1)).toMatchObject({ status: "quit" });
  });

  test("a missing guide quits with guide broken", async () => {
    const { events, outcome } = await textTurn(T0.example, { run: { ...TEXT_RUN, guideId: "gone" } });
    expect(outcome).toEqual({ handled: true, status: "error", version: null, error: "guide broken" });
    expect(types(events)).toEqual(["error", "text_done"]);
  });
});

describe("askClef", () => {
  test("askClef reads both noul answers and gives nulls when the call fails", async () => {
    const signal = new AbortController().signal;
    expect(await askClef(clefSays(0.7, 0.2), "말", "목표", signal)).toEqual({ match: 0.7, question: 0.2 });
    expect(await askClef(clefDown, "말", "목표", signal)).toEqual({ match: null, question: null });
  });
});
