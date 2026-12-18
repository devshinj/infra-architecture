import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { explanations, flows, turnLogs } from "@/db/schema";
import { getGuide } from "@/domain/guides";
import { buildGuideState } from "@/domain/guides/apply";
import type { ChatEvent } from "@/server/chat/events";
import { listMessages } from "@/server/chat/messages";
import { runChatTurn, type ChatDeps, type ChatSessionTarget } from "@/server/chat/pipeline";
import { createGuideRun, getGuideRun, LEARNING_LOCKED_MESSAGE, saveGuideRun } from "@/server/guide/runs";
import type { ClefClient, Intent } from "@/server/llm/clef";
import type { QwenClient } from "@/server/llm/qwen";
import { ValidationError } from "@/server/projects";
import { createVersion, getLatestInfraState, listVersions } from "@/server/versions";

import { makeOwnedDiagram } from "./helpers";

const SHOP = getGuide("shop")!;
const ONPREM = SHOP.variants.onprem!;

/** Clef 가 답하지 못하는 경우(키워드로 판정). 의도 분류는 부르면 안 된다(학습 중에는 가이드가 정한다). */
const clefDown: ClefClient = {
  async decide() {
    throw new Error("clef down");
  },
  async classifyIntent() {
    throw new Error("classifyIntent must not be called while learning");
  },
};

const clefIntent = (intent: Intent): ClefClient => ({
  async decide() {
    throw new Error("clef down");
  },
  async classifyIntent() {
    return { intent, confidence: 0.95 };
  },
});

const neverQwen: QwenClient = {
  async streamCompletion() {
    throw new Error("qwen must not be called");
  },
};

function textQwen(text: string): QwenClient {
  return {
    async streamCompletion(_m, { onDelta }) {
      onDelta(text);
      return { text, finishReason: "stop" };
    },
  };
}

async function turn(ids: { userId: string; diagramId: string }, text: string, deps: ChatDeps, session?: ChatSessionTarget) {
  const events: ChatEvent[] = [];
  const result = await runChatTurn({ ...ids, text, ...(session ? { session } : {}), signal: new AbortController().signal, emit: (e) => events.push(e) }, deps);
  return { events, result };
}

/** 판정이 신호가 끊길 때까지 돌아오지 않는 Clef. */
const hangingClef: ClefClient = {
  decide: (_s, _q, signal) =>
    new Promise((_r, reject) => signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")), { once: true })),
  async classifyIntent() {
    throw new Error("classifyIntent must not be called while learning");
  },
};

const logsOf = (userId: string) => db.select().from(turnLogs).where(eq(turnLogs.userId, userId)).orderBy(turnLogs.createdAt);

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("guide turn through runChatTurn", () => {
  test("pipeline routes an active run to the guide turn", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: null });
    const deps: ChatDeps = { qwen: neverQwen, clef: clefDown };

    // 환경 확정
    const env = await turn(ids, "온프레미스로 할게요", deps);
    expect(env.result).toEqual({ status: "ok" });
    expect(env.events.find((e) => e.t === "guide")).toMatchObject({ view: { env: "onprem", step: 0, total: ONPREM.steps.length } });
    let run = await getGuideRun(ids.diagramId);
    expect(run).toMatchObject({ env: "onprem", envVersion: 1, step: 0, status: "active" });

    // 단계마다 예시 문장을 보내면 대본 끝까지 간다.
    for (const [i, step] of ONPREM.steps.entries()) {
      const { events } = await turn(ids, step.example, deps);
      expect(events.filter((e) => e.t === "error")).toEqual([]);
      expect(events.at(-1)).toMatchObject({ t: "done", version: i + 2, status: "complete" });
      if (i === 0) {
        // 같은 글을 다시 보내도 같은 단계를 두 번 그리지 않는다(진행 상태를 잠금 안에서 읽는다).
        const again = await turn(ids, step.example, deps);
        expect(again.events.at(-1)).toMatchObject({ t: "done", version: null });
        expect(again.events.find((e) => e.t === "say")).toEqual({ t: "say", text: ONPREM.steps[1]!.miss });
      }
    }
    run = await getGuideRun(ids.diagramId);
    expect(run).toMatchObject({ status: "done", step: ONPREM.steps.length });
    expect(run!.stepVersions).toEqual(ONPREM.steps.map((_, i) => i + 2));

    const versions = await listVersions(ids.diagramId);
    expect(versions.at(-1)!.summary).toBe("학습: 환경 온프레미스");
    expect(versions[0]!.summary).toBe(`학습 ${ONPREM.steps.length}단계: ${ONPREM.steps.at(-1)!.goal}`);
    const state = (await getLatestInfraState(ids.diagramId))!.state;
    expect(Object.values(state.assumptions).every((a) => a.confirmed)).toBe(true);

    // 흐름은 확인한 사용자 흐름으로, 설명은 대본 글로 저장된다.
    const savedFlows = await db.select().from(flows).where(eq(flows.diagramId, ids.diagramId));
    expect(savedFlows.length).toBeGreaterThan(0);
    expect(savedFlows.every((f) => f.source === "user" && f.reviewed)).toBe(true);
    const fw = await db
      .select()
      .from(explanations)
      .where(and(eq(explanations.diagramId, ids.diagramId), eq(explanations.targetKind, "node"), eq(explanations.targetId, "fw-ext")));
    expect(fw).toHaveLength(1);

    const msgs = await listMessages(ids.diagramId);
    const kinds = msgs.filter((m) => m.meta.guide).map((m) => m.meta.guide!.kind);
    expect(kinds).toEqual([...ONPREM.steps.map((_, i) => (i === 0 ? ["step", "miss"] : ["step"])).flat(), "done"]);
    expect(msgs.at(-1)).toMatchObject({ content: ONPREM.outro, meta: { guide: { kind: "done", rebuild: ["cloud"] } } });
  });

  test("a question in learning streams an answer and keeps the step", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    const { events } = await turn(ids, "DMZ 가 뭐야?", { qwen: textQwen("DMZ 는 인터넷과 내부 사이 구역이에요."), clef: clefDown });
    expect(events.find((e) => e.t === "start")).toMatchObject({ intent: "question" });
    // thinking 은 판정 전에 한 번만(질문 답변 경로가 다시 보내지 않는다), 그 뒤 start·answering.
    expect(events.filter((e) => e.t === "status" || e.t === "start").map((e) => (e.t === "status" ? (e as { phase: string }).phase : e.t))).toEqual(["thinking", "start", "answering"]);
    expect(events.filter((e) => e.t === "answer").map((e) => (e as { delta: string }).delta).join("")).toBe("DMZ 는 인터넷과 내부 사이 구역이에요.");
    expect(events.filter((e) => e.t === "cmd" || e.t === "clarify" || e.t === "guide")).toEqual([]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null });
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
    expect(await listVersions(ids.diagramId)).toEqual([]);
  });

  test("a question in learning without the AI server keeps the AI unavailable path", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    const { events } = await turn(ids, "DMZ 가 뭐야?", { qwen: null, clef: clefDown });
    // 판정 전 thinking 뒤에 AI 를 쓸 수 없다는 안내로 끝난다.
    expect(events.map((e) => e.t)).toEqual(["status", "start", "error", "done"]);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
  });

  test("a diagram session is refused while learning", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    const r = turn(ids, ONPREM.steps[0]!.example, { qwen: neverQwen, clef: clefDown }, "new");
    await expect(r).rejects.toBeInstanceOf(ValidationError);
    await expect(r).rejects.toThrow(LEARNING_LOCKED_MESSAGE);
    expect(await listMessages(ids.diagramId)).toEqual([]);
  });

  test("turn logs record the learning outcome: a step match keeps its version, a miss has none", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    const deps: ChatDeps = { qwen: neverQwen, clef: clefDown };
    const step = ONPREM.steps[0]!;
    const hit = await turn(ids, step.example, deps);
    expect(hit.events.at(-1)).toMatchObject({ t: "done", version: 1, status: "complete" });
    // 같은 글을 다시 보내면 다음 단계에 안 맞는다.
    const miss = await turn(ids, step.example, deps);
    expect(miss.events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete" });
    const rows = await logsOf(ids.userId);
    expect(rows.map((r) => ({ route: r.route, status: r.status, version: r.version, error: r.error }))).toEqual([
      { route: "guide", status: "complete", version: 1, error: null },
      { route: "guide", status: "complete", version: null, error: null },
    ]);
  });

  test("turn logs record an abort while judging as aborted, the turn cap as timeout", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    const step = ONPREM.steps[0]!;

    // 사용자가 판정 중에 중단했다.
    const ctrl = new AbortController();
    const events: ChatEvent[] = [];
    await runChatTurn(
      {
        ...ids,
        text: step.example,
        signal: ctrl.signal,
        emit(e) {
          events.push(e);
          if (e.t === "status") ctrl.abort();
        },
      },
      { qwen: neverQwen, clef: hangingClef },
    );
    // 화면에 가는 이벤트는 그대로다(thinking → start → done aborted).
    expect(events.map((e) => e.t)).toEqual(["status", "start", "done"]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "aborted" });

    // 차례 상한이 먼저 끝났다.
    const capped = await turn(ids, step.example, { qwen: neverQwen, clef: hangingClef, turnTimeoutMs: 100 });
    expect(capped.events.map((e) => e.t)).toEqual(["status", "start", "done"]);
    expect(capped.events.at(-1)).toMatchObject({ t: "done", version: null, status: "aborted" });

    const rows = await logsOf(ids.userId);
    expect(rows.map((r) => ({ route: r.route, status: r.status, version: r.version }))).toEqual([
      { route: "guide", status: "aborted", version: null },
      { route: "guide", status: "timeout", version: null },
    ]);
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ step: 0, status: "active" });
  });

  test("turn logs record a broken script quit as error guide broken", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    // 구성도에 이번 단계가 놓을 노드가 이미 있으면 대본 명령이 거절돼 학습을 그만둔다.
    await createVersion(ids.diagramId, buildGuideState(ONPREM, 1).state, { source: "form" });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { events } = await turn(ids, ONPREM.steps[0]!.example, { qwen: neverQwen, clef: clefDown });
    expect(events.map((e) => e.t)).toEqual(["status", "start", "error", "guide", "done"]);
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "guide", status: "error", version: null, error: "guide broken" });
    expect(await getGuideRun(ids.diagramId)).toMatchObject({ status: "quit" });
  });

  test("a finished run goes back to the normal chat", async () => {
    const ids = await makeOwnedDiagram();
    const run = await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    await saveGuideRun({ ...run, status: "done", step: ONPREM.steps.length });
    const line = JSON.stringify({ op: "add_node", id: "extra", kind: "was", label: "추가 WAS", parent: null });
    const { events } = await turn(ids, "WAS 하나 더 넣어 줘", { qwen: textQwen(`${line}\n`), clef: clefIntent("structure_change") });
    expect(events.find((e) => e.t === "start")).toMatchObject({ intent: "structure_change" });
    expect(events.filter((e) => e.t === "guide")).toEqual([]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: 1, changed: 1 });
    // 세션도 다시 열 수 있다.
    const s = await turn(ids, "질문 하나", { qwen: textQwen(JSON.stringify({ op: "say", text: "네" })), clef: clefIntent("structure_change") }, "new");
    expect(s.result).toEqual({ status: "ok" });
  });
});
