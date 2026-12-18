import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// 대본 글 검사를 실패시킬 수 있게 감싼다(평소에는 진짜 검사를 그대로 부른다).
const validateHook = vi.hoisted(() => ({ fail: false }));
vi.mock("@/server/mermaid/validate", async (orig) => {
  const real = await orig<typeof import("@/server/mermaid/validate")>();
  return {
    ...real,
    validateMermaid: (...args: Parameters<typeof real.validateMermaid>) =>
      validateHook.fail ? Promise.resolve({ ok: false as const, reason: "syntax" as const, message: "broken" }) : real.validateMermaid(...args),
  };
});

import { db } from "@/db/client";
import { turnLogs } from "@/db/schema";
import { getGuide } from "@/domain/guides";
import type { Guide, TextGuideStage } from "@/domain/guides/types";
import type { ChatEvent } from "@/server/chat/events";
import { createMessage, listMessages } from "@/server/chat/messages";
import { runTextTurn, TEXT_STALE_TURN_MESSAGE } from "@/server/chat/textTurn";
import { getGuideRun, GUIDE_BROKEN_MESSAGE, LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { startGuideStage } from "@/server/guide/start";
import { runTextGuideTurn } from "@/server/guide/textTurn";
import type { ClefClient } from "@/server/llm/clef";
import type { ChatMessage, QwenClient } from "@/server/llm/qwen";
import { ValidationError } from "@/server/projects";
import { createVersion, getLatestText, listVersions } from "@/server/versions";

import { makeOwnedDiagram } from "./helpers";

const SHOP = getGuide("shop")!;
const SEQUENCE = SHOP.textStages!.sequence!;

/** match·question 확률을 정해 답하는 가짜 Clef(askClef 가 읽는 noul 모양). 의도 분류는 학습 중에 부르면 안 된다. */
function judgeClef(match: number, question: number): ClefClient & { calls: number } {
  const c = {
    calls: 0,
    async decide() {
      c.calls++;
      return { match: { noul: match }, question: { noul: question } };
    },
    async classifyIntent(): Promise<never> {
      throw new Error("classifyIntent must not be called while learning");
    },
  };
  return c;
}

/** 판정이 신호가 끊길 때까지 돌아오지 않는 Clef. */
const hangingClef: ClefClient = {
  decide: (_s, _q, signal) =>
    new Promise((_r, reject) => signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true })),
  async classifyIntent() {
    throw new Error("classifyIntent must not be called while learning");
  },
};

const neverQwen: QwenClient = {
  async streamCompletion() {
    throw new Error("qwen must not be called");
  },
};

function textQwen(text: string): QwenClient & { calls: ChatMessage[][] } {
  const calls: ChatMessage[][] = [];
  return {
    calls,
    async streamCompletion(messages, { onDelta }) {
      calls.push(messages);
      for (let i = 0; i < text.length; i += 7) onDelta(text.slice(i, i + 7));
      return { text, finishReason: "stop" };
    },
  };
}

async function startSequence() {
  const { userId } = await makeOwnedDiagram();
  const { diagramId } = await startGuideStage(userId, "shop", "sequence");
  return { userId, diagramId, kind: "sequence" as const };
}

async function turn(
  ids: { userId: string; diagramId: string; kind: "sequence" },
  text: string,
  deps: { qwen: QwenClient | null; clef: ClefClient; turnTimeoutMs?: number },
  opts: { session?: "new"; signal?: AbortSignal; onEvent?: (e: ChatEvent) => void } = {},
) {
  const events: ChatEvent[] = [];
  const result = await runTextTurn(
    {
      ...ids,
      text,
      ...(opts.session ? { session: opts.session } : {}),
      signal: opts.signal ?? new AbortController().signal,
      emit(e) {
        events.push(e);
        opts.onEvent?.(e);
      },
    },
    deps,
  );
  return { events, result };
}

const of = <T extends ChatEvent["t"]>(events: ChatEvent[], t: T) => events.filter((e): e is Extract<ChatEvent, { t: T }> => e.t === t);
const answerText = (events: ChatEvent[]) => of(events, "answer").map((e) => e.delta).join("");
const logsOf = (userId: string) => db.select().from(turnLogs).where(eq(turnLogs.userId, userId)).orderBy(turnLogs.createdAt);

beforeEach(() => {
  validateHook.fail = false;
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("글 단계 학습 차례", () => {
  test("맞는 답이면 대본 글을 새 버전으로 저장하고 다음 걸음으로 간다", { timeout: 30_000 }, async () => {
    const ids = await startSequence();
    const step = SEQUENCE.steps[0]!;
    const { events, result } = await turn(ids, step.example, { qwen: neverQwen, clef: judgeClef(0.95, 0.05) });

    expect(result).toEqual({ status: "ok" });
    expect(events.map((e) => e.t)).toEqual(["start", "status", "say", "guide", "text_done"]);
    expect(of(events, "say")).toEqual([{ t: "say", text: step.say }]);
    expect(of(events, "guide")[0]!.view).toMatchObject({ stage: "sequence", step: 1, total: SEQUENCE.steps.length, status: "active" });
    const done = of(events, "text_done")[0]!;
    expect(done).toEqual({ t: "text_done", version: 2, status: "complete", text: step.text, assistantMessageId: expect.any(String) });

    expect(await getLatestText(ids.diagramId)).toEqual({ number: 2, text: step.text });
    const [v2] = await listVersions(ids.diagramId);
    expect(v2).toMatchObject({ number: 2, source: "ai", summary: `학습 1단계: ${step.goal}` });

    const run = await getGuideRun(ids.diagramId);
    expect(run).toMatchObject({ stage: "sequence", env: null, step: 1, stepVersions: [2], status: "active" });
    expect(run!.marks).toEqual([{ version: 2, env: null, envVersion: null, stepVersions: [2] }]);

    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["assistant", "user", "assistant"]);
    expect(msgs[2]).toMatchObject({ id: done.assistantMessageId, content: step.say, meta: { guide: { kind: "step", step: 1 }, version: 2, status: "complete" } });

    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ kind: "chat", route: "guide", status: "complete", version: 2, error: null });
  });

  test("키워드도 안 맞고 Clef 도 아니라면 안내만 하고 버전·진행은 그대로", async () => {
    const ids = await startSequence();
    const { events } = await turn(ids, "아무거나 해 줘", { qwen: neverQwen, clef: judgeClef(0.1, 0.1) });

    expect(events.map((e) => e.t)).toEqual(["start", "status", "say", "guide", "text_done"]);
    expect(of(events, "say")).toEqual([{ t: "say", text: SEQUENCE.steps[0]!.miss }]);
    expect(of(events, "text_done")[0]).toMatchObject({ version: null, status: "complete" });
    expect(await listVersions(ids.diagramId)).toHaveLength(1);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
    expect((await listMessages(ids.diagramId)).at(-1)).toMatchObject({ content: SEQUENCE.steps[0]!.miss, meta: { guide: { kind: "miss", step: 1 }, version: null } });
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "guide", status: "complete", version: null, error: null });
  });

  test("질문이면 답만 하는 프롬프트로 답하고, 블록이 섞여 와도 버리고 버전을 만들지 않는다", async () => {
    const ids = await startSequence();
    const qwen = textQwen("PG사는 카드사와 쇼핑몰 사이에서 결제를 대신 처리해 줘요.\n```mermaid\nsequenceDiagram\n  a->>b: 엉뚱한 글\n```\n그림을 고쳤어요.");
    const { events } = await turn(ids, "왜 결제 대행사가 따로 있어?", { qwen, clef: judgeClef(0.1, 0.95) });

    expect(answerText(events).trim()).toBe("PG사는 카드사와 쇼핑몰 사이에서 결제를 대신 처리해 줘요.");
    expect(of(events, "status").map((e) => e.phase)).toEqual(["thinking"]);
    expect(of(events, "guide")).toEqual([]);
    expect(events.at(-1)).toEqual({ t: "text_done", version: null, status: "complete", assistantMessageId: expect.any(String) });
    expect(await listVersions(ids.diagramId)).toHaveLength(1);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });

    // 답만 하는 시스템 글: 주제·단계·이번 걸음 목표를 싣고, 그림을 고치지 않는다고 말한다.
    const system = qwen.calls[0]![0]!;
    expect(system.role).toBe("system");
    expect(system.content).toContain(SHOP.title);
    expect(system.content).toContain("주고받는 순서");
    expect(system.content).toContain(SEQUENCE.steps[0]!.goal);
    expect(system.content).toContain("고치지 않는다");
    expect(qwen.calls[0]!.at(-1)).toEqual({ role: "user", content: "왜 결제 대행사가 따로 있어?" });

    const msgs = await listMessages(ids.diagramId);
    expect(msgs.at(-1)).toMatchObject({ content: "PG사는 카드사와 쇼핑몰 사이에서 결제를 대신 처리해 줘요.", meta: { status: "complete", version: null } });
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "answer", status: "complete", version: null });
  });

  test("질문에 블록으로만 답하면 짧은 대체 답을 보이고 저장하며 버전은 만들지 않는다", async () => {
    const ids = await startSequence();
    const qwen = textQwen("```mermaid\nsequenceDiagram\n  a->>b: 엉뚱한 글\n```");
    const { events } = await turn(ids, "왜 결제 대행사가 따로 있어?", { qwen, clef: judgeClef(0.1, 0.95) });

    const fallback = "답을 만들지 못했어요. 다시 물어봐 주세요.";
    expect(answerText(events)).toBe(fallback);
    expect(events.at(-1)).toEqual({ t: "text_done", version: null, status: "complete", assistantMessageId: expect.any(String) });
    expect(await listVersions(ids.diagramId)).toHaveLength(1);
    expect((await listMessages(ids.diagramId)).at(-1)).toMatchObject({ content: fallback, meta: { status: "complete", version: null } });
  });

  test("질문인데 생성 모델이 없으면 평소처럼 AI 없음 안내로 끝낸다", async () => {
    const ids = await startSequence();
    const { events } = await turn(ids, "왜 결제 대행사가 따로 있어?", { qwen: null, clef: judgeClef(0.1, 0.95) });
    expect(events.map((e) => e.t)).toEqual(["start", "status", "error", "text_done"]);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
  });

  test("마지막 걸음까지 맞으면 학습을 마치고 완료 글을 남긴다", { timeout: 60_000 }, async () => {
    const ids = await startSequence();
    const clef = judgeClef(0.95, 0.05);
    for (const [i, step] of SEQUENCE.steps.entries()) {
      const { events } = await turn(ids, step.example, { qwen: neverQwen, clef });
      expect(of(events, "error")).toEqual([]);
      expect(of(events, "text_done")[0]).toMatchObject({ version: i + 2, status: "complete", text: step.text });
    }
    const last = SEQUENCE.steps.length;
    const run = await getGuideRun(ids.diagramId);
    expect(run).toMatchObject({ status: "done", step: last });
    expect(run!.stepVersions).toEqual(SEQUENCE.steps.map((_, i) => i + 2));
    expect(await getLatestText(ids.diagramId)).toEqual({ number: last + 1, text: SEQUENCE.steps.at(-1)!.text });

    const msgs = await listMessages(ids.diagramId);
    expect(msgs.filter((m) => m.meta.guide).map((m) => m.meta.guide!.kind)).toEqual(["stage", ...SEQUENCE.steps.map(() => "step"), "done"]);
    expect(msgs.at(-1)).toMatchObject({ content: SEQUENCE.outro, meta: { guide: { kind: "done", outro: SEQUENCE.outro } } });
    // 해설이 있는 걸음은 메시지에 남긴다.
    const approve = SEQUENCE.steps.findIndex((s) => s.notes?.length);
    expect(msgs.find((m) => m.meta.guide?.kind === "step" && m.meta.guide.step === approve + 1)!.meta.guide!.notes).toEqual(SEQUENCE.steps[approve]!.notes);
  });

  test("대본 글이 문법 검사를 통과하지 못하면 학습을 그만두고 알린다", { timeout: 30_000 }, async () => {
    const ids = await startSequence();
    const broken: TextGuideStage = { ...SEQUENCE, steps: [{ ...SEQUENCE.steps[0]!, text: "sequenceDiagram\n  a->>" }, ...SEQUENCE.steps.slice(1)] };
    const guide: Guide = { ...SHOP, textStages: { ...SHOP.textStages, sequence: broken } };
    const run = (await getGuideRun(ids.diagramId))!;
    const current = (await getLatestText(ids.diagramId))!;
    const userMsg = await createMessage(ids.diagramId, "user", SEQUENCE.steps[0]!.example);
    const events: ChatEvent[] = [];
    vi.spyOn(console, "error").mockImplementation(() => {});

    const out = await runTextGuideTurn(
      { diagramId: ids.diagramId, kind: "sequence", text: SEQUENCE.steps[0]!.example, userMessageId: userMsg.id, current, run, signal: new AbortController().signal, emit: (e) => events.push(e) },
      { clef: judgeClef(0.95, 0.05), guides: (id) => (id === "shop" ? guide : undefined) },
    );

    expect(out).toEqual({ handled: true, status: "error", version: null, error: "guide broken" });
    expect(of(events, "error")).toEqual([{ t: "error", message: GUIDE_BROKEN_MESSAGE }]);
    expect(of(events, "guide")[0]!.view).toMatchObject({ status: "quit" });
    expect(events.at(-1)).toMatchObject({ t: "text_done", version: null, status: "complete" });
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ status: "quit", step: 0 });
    expect(await listVersions(ids.diagramId)).toHaveLength(1);
    expect((await listMessages(ids.diagramId)).at(-1)).toMatchObject({ content: GUIDE_BROKEN_MESSAGE, meta: { guide: { kind: "quit", step: 1 } } });
  });

  test("판정 중에 끊기면 아무것도 바꾸지 않고 중단으로 끝낸다", async () => {
    const ids = await startSequence();
    const ctrl = new AbortController();
    const { events } = await turn(ids, SEQUENCE.steps[0]!.example, { qwen: neverQwen, clef: hangingClef }, {
      signal: ctrl.signal,
      onEvent: (e) => {
        if (e.t === "status") ctrl.abort();
      },
    });
    expect(events.at(-1)).toMatchObject({ t: "text_done", version: null, status: "aborted" });
    expect(await listVersions(ids.diagramId)).toHaveLength(1);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
    expect((await listMessages(ids.diagramId)).at(-1)).toMatchObject({ role: "assistant", content: "", meta: { status: "aborted" } });
    // 화면에 가는 이벤트는 그대로다(start → thinking → text_done aborted).
    expect(events.map((e) => e.t)).toEqual(["start", "status", "text_done"]);
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "guide", status: "aborted", version: null });
  });

  test("판정 중에 차례 상한이 끝나면 기록은 timeout 이다", async () => {
    const ids = await startSequence();
    const { events } = await turn(ids, SEQUENCE.steps[0]!.example, { qwen: neverQwen, clef: hangingClef, turnTimeoutMs: 100 });
    expect(events.map((e) => e.t)).toEqual(["start", "status", "text_done"]);
    expect(events.at(-1)).toMatchObject({ t: "text_done", version: null, status: "aborted" });
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "guide", status: "timeout", version: null });
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
  });

  test("판정 사이에 다른 쓰기가 버전을 만들면 버리고 기록은 stale 이다", async () => {
    const ids = await startSequence();
    // Clef 가 판정하는 사이에 다른 곳에서 새 버전을 만든다(차례 시작 때 읽은 번호가 낡는다).
    const clef: ClefClient = {
      async decide() {
        await createVersion(ids.diagramId, { format: "mermaid", text: "sequenceDiagram\n  a->>b: 끼어든 글" }, { source: "form" });
        return { match: { noul: 0.95 }, question: { noul: 0.05 } };
      },
      async classifyIntent(): Promise<never> {
        throw new Error("classifyIntent must not be called while learning");
      },
    };
    const { events } = await turn(ids, SEQUENCE.steps[0]!.example, { qwen: neverQwen, clef });
    expect(events.map((e) => e.t)).toEqual(["start", "status", "error", "text_done"]);
    expect(of(events, "error")).toEqual([{ t: "error", message: TEXT_STALE_TURN_MESSAGE }]);
    expect(events.at(-1)).toMatchObject({ t: "text_done", version: null, status: "aborted" });
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "guide", status: "stale", version: null, error: "StaleVersionError: latest version is 2" });
  });

  test("대본 글이 검사를 통과하지 못해 학습을 그만두면 기록은 error guide broken 이다", async () => {
    const ids = await startSequence();
    validateHook.fail = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { events } = await turn(ids, SEQUENCE.steps[0]!.example, { qwen: neverQwen, clef: judgeClef(0.95, 0.05) });
    expect(events.map((e) => e.t)).toEqual(["start", "status", "error", "guide", "text_done"]);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ status: "quit" });
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "guide", status: "error", version: null, error: "guide broken" });
  });

  test("학습 중인 글 다이어그램에 새 대화 세션으로 보내면 거절한다", async () => {
    const ids = await startSequence();
    const r = turn(ids, SEQUENCE.steps[0]!.example, { qwen: neverQwen, clef: judgeClef(0.95, 0.05) }, { session: "new" });
    await expect(r).rejects.toBeInstanceOf(ValidationError);
    await expect(r).rejects.toThrow(LEARNING_LOCKED_MESSAGE);
    expect((await listMessages(ids.diagramId)).map((m) => m.role)).toEqual(["assistant"]);
  });
});
