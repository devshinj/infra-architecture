import { eq, sql } from "drizzle-orm";
import { describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { diagramVersions, turnLogs } from "@/db/schema";
import { applyCommands } from "@/domain/apply";
import { assumptionChangeMessage } from "@/domain/assumptions";
import { computeMissing } from "@/domain/missing";
import type { DiagramState, Group } from "@/domain/types";
import { emptyState } from "@/domain/types";
import { evaluateRules } from "@/domain/warnings";
import type { ChatEvent } from "@/server/chat/events";
import * as messagesModule from "@/server/chat/messages";
import { listMessages } from "@/server/chat/messages";
import { layoutReply, runChatTurn, STALE_TURN_MESSAGE, type ChatDeps } from "@/server/chat/pipeline";
import { ANSWER_PROMPT, SYSTEM_PROMPT } from "@/server/chat/prompt";
import type { ClefClient, Intent } from "@/server/llm/clef";
import type { ChatMessage, QwenClient } from "@/server/llm/qwen";
import * as flowsModule from "@/server/flows";
import { applyFlowOps, confirmFlow, listFlows } from "@/server/flows";
import * as networkServer from "@/server/network";
import { NotFoundError, setLayoutDirection } from "@/server/projects";
import { createVersion, getLatestInfraState } from "@/server/versions";

import { fx } from "../fixtures/spike";
import { holdDiagramLock, makeOwnedDiagram } from "./helpers";

const BUSY = "다른 응답을 처리하고 있어요. 끝난 뒤 다시 보내 주세요.";
const NO_AI = "AI 서버에 연결할 수 없어요. 잠시 뒤 다시 시도하거나 관리자에게 문의해 주세요.";
const HISTORY_TEXT = "변경 이력은 오른쪽 '이력' 탭에서 보고 되돌릴 수 있어요.";
const TIMEOUT_TEXT = "응답 시간이 너무 길어 중단했어요.";
const GENERIC_ERR = "응답을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";

/** spike s2 상태를 모델이 냈을 법한 명령 줄로 되돌린다(그룹은 부모 먼저). */
function stateToLines(state: DiagramState): string[] {
  const lines: string[] = [JSON.stringify({ op: "say", text: "구성을 그리는 중…" })];
  for (const a of Object.values(state.assumptions)) {
    lines.push(JSON.stringify({ op: "set_assumption", key: a.key, value: a.value }));
  }
  const done = new Set<string>();
  const groups = Object.values(state.groups);
  while (done.size < groups.length) {
    for (const g of groups) {
      if (done.has(g.id) || (g.parent !== null && !done.has(g.parent))) continue;
      done.add(g.id);
      lines.push(JSON.stringify({ op: "add_group", id: g.id, group_kind: g.groupKind, label: g.label, parent: g.parent }));
    }
  }
  for (const n of Object.values(state.nodes)) {
    lines.push(JSON.stringify({ op: "add_node", id: n.id, kind: n.kind, label: n.label, sub: n.sub, parent: n.parent, attrs: n.attrs }));
  }
  for (const e of Object.values(state.edges)) {
    lines.push(JSON.stringify({ op: "add_edge", id: e.id, from: e.from, to: e.to, edge_kind: e.edgeKind, label: e.label }));
  }
  return lines;
}

const s2 = fx("s2");
const S2_LINES = stateToLines(s2);
const S2_CMDS = S2_LINES.length - 1;

function abortError() {
  return new DOMException("The operation was aborted.", "AbortError");
}

/**
 * 텍스트를 일정 크기로 잘라 onDelta 에 흘리는 가짜 Qwen. 신호를 존중한다.
 * once 면 첫 호출만 text 를 내고 그 뒤 호출(반영 0 차례의 다시 그리기 등)은 빈 응답을 낸다.
 */
function fakeQwen(
  first: string,
  opts: { chunk?: number; gate?: Promise<void>; failAfter?: number; hang?: boolean; once?: boolean } = {},
): QwenClient & { calls: ChatMessage[][] } {
  const calls: ChatMessage[][] = [];
  return {
    calls,
    async streamCompletion(messages, { signal, onDelta }) {
      calls.push(messages);
      const text = opts.once && calls.length > 1 ? "" : first;
      if (opts.gate) await opts.gate;
      if (opts.hang) {
        // 진짜 클라이언트처럼, 부르기 전에 이미 끊긴 신호도 바로 실패로 돌려준다(첫 차례의 준비가 제한보다 길 수 있다).
        if (signal.aborted) throw abortError();
        await new Promise((_r, reject) => signal.addEventListener("abort", () => reject(abortError()), { once: true }));
      }
      const size = opts.chunk ?? 37;
      let sent = 0;
      for (let i = 0; i < text.length; i += size) {
        if (signal.aborted) throw abortError();
        if (opts.failAfter !== undefined && sent >= opts.failAfter) throw new Error("upstream failed at http://10.0.0.1/secret");
        const part = text.slice(i, i + size);
        onDelta(part);
        sent += part.length;
        await new Promise((r) => setImmediate(r));
      }
      if (signal.aborted) throw abortError();
      return { text, finishReason: "stop" };
    },
  };
}

function fakeClef(result: { intent: Intent; confidence: number } | null): ClefClient & { calls: unknown[] } {
  const calls: unknown[] = [];
  return {
    calls,
    async decide() {
      throw new Error("not used");
    },
    async classifyIntent(input, context) {
      calls.push({ input, context });
      return result;
    },
  };
}

const neverQwen: QwenClient = {
  async streamCompletion() {
    throw new Error("qwen must not be called");
  },
};

async function turn(
  ids: { userId: string; diagramId: string },
  text: string,
  deps: ChatDeps,
  opts: { signal?: AbortSignal; onEvent?: (e: ChatEvent) => void } = {},
) {
  const events: ChatEvent[] = [];
  const result = await runChatTurn(
    {
      ...ids,
      text,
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

const of = <T extends ChatEvent["t"]>(events: ChatEvent[], t: T) =>
  events.filter((e): e is Extract<ChatEvent, { t: T }> => e.t === t);

async function versions(diagramId: string) {
  return db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, diagramId)).orderBy(diagramVersions.number);
}

/** 이 사용자의 차례 기록(오래된 것부터). */
async function logsOf(userId: string) {
  return db.select().from(turnLogs).where(eq(turnLogs.userId, userId)).orderBy(turnLogs.createdAt);
}

describe("runChatTurn", () => {
  test("structure turn streams cmds, saves one ai version linked to the user message", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const qwen = fakeQwen(S2_LINES.join("\n"));
    const { events, result } = await turn(ids, "IDC 이중화 그려줘", {
      qwen,
      clef: fakeClef({ intent: "structure_change", confidence: 0.9 }),
    });

    expect(result).toEqual({ status: "ok" });
    const start = of(events, "start")[0]!;
    expect(start.intent).toBe("structure_change");
    expect(events[0]).toBe(start);
    expect(of(events, "status").map((e) => e.phase)).toEqual(["thinking", "drawing", "checking"]);
    expect(of(events, "say").map((e) => e.text)).toEqual(["구성을 그리는 중…"]);
    expect(of(events, "cmd")).toHaveLength(S2_CMDS);
    expect(of(events, "skip")).toHaveLength(0);
    // 첫 cmd 바로 앞에 drawing
    const firstCmd = events.findIndex((e) => e.t === "cmd");
    expect(events[firstCmd - 1]).toEqual({ t: "status", phase: "drawing" });

    const done = events.at(-1)!;
    expect(done).toMatchObject({
      t: "done",
      version: 2,
      status: "complete",
      applied: S2_CMDS,
      skipped: 0,
      nodes: Object.keys(s2.nodes).length,
      edges: Object.keys(s2.edges).length,
    });

    const vs = await versions(ids.diagramId);
    expect(vs).toHaveLength(2);
    expect(vs[1]).toMatchObject({ number: 2, source: "ai", status: "complete", messageId: start.messageId });
    // 이력 한 줄: 요청 글 · 증감(빈 구성에서 그렸으니 노드·연결·영역이 붙기만 한다).
    expect(vs[1]!.summary).toMatch(/^IDC 이중화 그려줘 · 노드 \+\d+ · 연결 \+\d+ · 영역 \+\d+$/);
    expect(vs[1]!.state).toEqual({ ...s2, warnings: [expect.objectContaining({ id: "spof:db-proxy", rule: "spof" })] });

    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[0]).toMatchObject({ id: start.messageId, content: "IDC 이중화 그려줘" });
    expect(msgs[1]).toMatchObject({
      id: (done as Extract<ChatEvent, { t: "done" }>).assistantMessageId,
      content: "구성을 그리는 중…",
      meta: { intent: "structure_change", applied: S2_CMDS, skipped: 0, version: 2, status: "complete", says: ["구성을 그리는 중…"] },
    });
    expect(qwen.calls[0]![0]).toEqual({ role: "system", content: SYSTEM_PROMPT });
  });

  test("bad lines are skipped and counted", async () => {
    const ids = await makeOwnedDiagram();
    const lines = [
      JSON.stringify({ op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null }),
      "{not json",
      JSON.stringify({ op: "add_node", id: "web-1", kind: "web_server", label: "WEB#1", parent: "nope" }),
      JSON.stringify({ op: "warn", text: "위험" }),
      JSON.stringify({ op: "add_node", id: "web-2", kind: "web_server", label: "WEB#2", parent: "vpc" }),
    ];
    const { events } = await turn(ids, "그려줘", { qwen: fakeQwen(lines.join("\n"), { chunk: 5 }), clef: fakeClef(null) });
    expect(of(events, "cmd").map((e) => e.cmd.op)).toEqual(["add_group", "add_node"]);
    expect(of(events, "skip")).toHaveLength(3);
    for (const s of of(events, "skip")) {
      expect(s.reason.startsWith("건너뜀: ")).toBe(true);
      expect(s.reason.length).toBeLessThanOrEqual(120);
    }
    expect(events.at(-1)).toMatchObject({ t: "done", applied: 2, skipped: 3, version: 1, nodes: 1, edges: 0 });
  });

  test("AI lines with sub:null / missing parent / array attrs are normalized and applied, not skipped", async () => {
    const ids = await makeOwnedDiagram();
    const lines = [
      JSON.stringify({ op: "add_node", id: "client-web", kind: "client_web", label: "웹 브라우저", sub: null, parent: null, attrs: { sw: "Browser", ip: null } }),
      JSON.stringify({ op: "add_node", id: "was-1", kind: "was", label: "WAS#1", attrs: { az: ["2a", "2c"], multi_az: true } }),
      JSON.stringify({ op: "add_edge", id: "e-client-web-was-1", from: "client-web", to: "was-1", edge_kind: "request", label: null }),
    ];
    const { events } = await turn(ids, "그려줘", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });
    expect(of(events, "skip")).toHaveLength(0);
    expect(of(events, "cmd").map((e) => e.cmd)).toEqual([
      { op: "add_node", id: "client-web", kind: "client_web", label: "웹 브라우저", parent: null, attrs: { sw: "Browser", ip: null } },
      { op: "add_node", id: "was-1", kind: "was", label: "WAS#1", parent: null, attrs: { az: "2a, 2c", multi_az: "true" } },
      { op: "add_edge", id: "e-client-web-was-1", from: "client-web", to: "was-1", edge_kind: "request" },
    ]);
    expect(events.at(-1)).toMatchObject({ t: "done", applied: 3, skipped: 0, nodes: 2, edges: 1 });
    // 다시 불러올 때 요약 칩·완료 카드가 쓰는 수도 메타에 남는다.
    expect((await listMessages(ids.diagramId))[1]!.meta).toMatchObject({ nodes: 2, edges: 1 });
    const saved = await getLatestInfraState(ids.diagramId);
    expect(saved!.state.nodes["client-web"]).toBeDefined();
  });

  test("logs one server line per turn with skip reason counts (no message text)", async () => {
    const ids = await makeOwnedDiagram();
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      const lines = [
        JSON.stringify({ op: "add_node", id: "a", kind: "load_balancer", label: "A", parent: null }),
        JSON.stringify({ op: "add_node", id: "b", kind: "load_balancer", label: "B", parent: null }),
        JSON.stringify({ op: "add_edge", from: "x-1", to: "y-1", edge_kind: "request" }),
        JSON.stringify({ op: "warn", text: "위험" }),
        "{not json",
      ];
      await turn(ids, "비밀 문장", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });
      // 건너뜀 원인은 차례 기록 한 줄([turn])에 함께 들어간다. 따로 찍던 [chat] skipped 줄은 없다.
      expect(info.mock.calls.filter((c) => c[0] === "[chat] skipped")).toEqual([]);
      const calls = info.mock.calls.filter((c) => c[0] === "[turn]");
      expect(calls).toHaveLength(1);
      const payload = calls[0]![1] as { diagramId: string; skipped: number; skipCounts: Record<string, number> };
      expect(payload.diagramId).toBe(ids.diagramId);
      expect(payload.skipped).toBe(5);
      const counts = payload.skipCounts;
      expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(5);
      expect(Object.entries(counts).find(([k]) => k.startsWith("invalid add_node"))?.[1]).toBe(2);
      expect(counts["apply add_edge endpoint … not found"]).toBe(1);
      expect(counts["unknown_op warn"]).toBe(1);
      expect(counts["bad_json"]).toBe(1);
      expect(JSON.stringify(calls)).not.toContain("비밀 문장");
      const [row] = await logsOf(ids.userId);
      expect(row!.skipCounts).toEqual(counts);
    } finally {
      info.mockRestore();
    }
  });

  test("zero applied commands creates no version", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const lines = [JSON.stringify({ op: "say", text: "바꿀 게 없어요" }), '{"op":"garbage'];
    const { events } = await turn(ids, "그대로 둬", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 0, skipped: 1 });
    expect(await versions(ids.diagramId)).toHaveLength(1);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({ role: "assistant", content: "바꿀 게 없어요", meta: { version: null, applied: 0 } });
  });

  test("done and saved meta carry warning counts (new · resolved · now) when warnings changed", async () => {
    const ids = await makeOwnedDiagram();
    const start = applyCommands(emptyState(), [
      { op: "add_group", id: "r", group_kind: "redundancy_group", label: "WAS VIP", parent: null },
      { op: "add_node", id: "w1", kind: "was", label: "WAS #1", parent: "r" },
      { op: "add_node", id: "w2", kind: "was", label: "WAS #2", parent: "r" },
      { op: "add_node", id: "fw", kind: "firewall", label: "방화벽", parent: null },
    ]).state;
    await createVersion(ids.diagramId, start, { source: "import" });
    const j = (o: unknown) => JSON.stringify(o);
    // 방화벽을 이어 고립 경고 하나를 풀고, 묶음 밖 배치 서버를 하나 더해 이중화 경고와는 별개로 새 노드를 만든다.
    const lines = [
      j({ op: "add_edge", id: "e-fw-w1", from: "fw", to: "w1", edge_kind: "request" }),
      j({ op: "add_node", id: "lb", kind: "lb_l7", label: "L7", parent: null }),
    ];
    const { events } = await turn(ids, "방화벽 이어 줘", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef({ intent: "structure_change", confidence: 0.9 }) });
    const done = events.at(-1) as Extract<ChatEvent, { t: "done" }>;
    // 풀린 것: unused_passthrough:fw. 새로 생긴 것: L7 의 이중화(spof)와 고립(unused_passthrough).
    expect(done.warningCounts).toEqual({ fresh: 2, resolved: 1, now: 2 });
    expect((await listMessages(ids.diagramId))[1]!.meta.warningCounts).toEqual({ fresh: 2, resolved: 1, now: 2 });
    // 경고가 그대로인 차례는 수를 싣지 않는다.
    const again = await turn(ids, "이름 바꿔 줘", { qwen: fakeQwen(j({ op: "update_node", id: "w1", label: "WAS 1호" })), clef: fakeClef({ intent: "structure_change", confidence: 0.9 }) });
    expect((again.events.at(-1) as Extract<ChatEvent, { t: "done" }>).warningCounts).toBeUndefined();
  });

  test("plain sentences in command mode are shown as say lines, not skipped", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const long = "사용자 브라우저 단 노드는 트래픽의 시작점을 명확히 하기 위해 권장됩니다. ".repeat(5).trim();
    const prose = [long, "", "현재 구성에는 외부 사용자에서 SLB로 진입하는 연결이 없어요."];
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      const { events } = await turn(ids, "브라우저 노드는 필요 없을까?", {
        qwen: fakeQwen(prose.join("\n"), { once: true }),
        clef: fakeClef({ intent: "structure_change", confidence: 0.93 }),
      });
      expect(of(events, "say").map((e) => e.text)).toEqual([long, prose[2]]);
      expect(of(events, "skip")).toEqual([]);
      expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 0, skipped: 0 });
      const msgs = await listMessages(ids.diagramId);
      expect(msgs[1]).toMatchObject({ role: "assistant", content: `${long}\n${prose[2]}`, meta: { says: [long, prose[2]], skipped: 0 } });
      // 일반 글로 답한 차례는 차례 기록에 줄 수만 남긴다(글은 넣지 않는다).
      expect(info.mock.calls.filter((c) => c[0] === "[chat] plain text shown as say")).toEqual([]);
      const calls = info.mock.calls.filter((c) => c[0] === "[turn]");
      expect(calls).toHaveLength(1);
      expect(calls[0]![1]).toMatchObject({ diagramId: ids.diagramId, plainLines: 2 });
      expect(JSON.stringify(calls)).not.toContain("트래픽의 시작점");
      expect((await logsOf(ids.userId))[0]).toMatchObject({ plainLines: 2 });
    } finally {
      info.mockRestore();
    }
  });

  test("the next command turn replays what a turn applied (says + commands) and drops turns that applied nothing", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const deps = { clef: fakeClef({ intent: "structure_change", confidence: 0.9 }) };
    const say = (t: string) => JSON.stringify({ op: "say", text: t });
    const add = { op: "add_node", id: "was-1", kind: "was", label: "WAS", parent: null };
    await turn(ids, "실패할 요청", { ...deps, qwen: fakeQwen('{"op":"broken', { once: true }) });
    await turn(ids, "말만 한 요청", { ...deps, qwen: fakeQwen("경로를 추가합니다.", { once: true }) });
    await turn(ids, "WAS 넣어 줘", { ...deps, qwen: fakeQwen([say("WAS 를 넣습니다."), JSON.stringify(add)].join("\n")) });
    // 저장된 명령은 화면용 목록에는 없다.
    expect((await listMessages(ids.diagramId)).every((m) => !("commands" in m.meta))).toBe(true);
    const qwen = fakeQwen(say("좋아요"));
    await turn(ids, "다음", { ...deps, qwen });
    expect(qwen.calls[0]!.slice(1, -1)).toEqual([
      { role: "user", content: "WAS 넣어 줘" },
      { role: "assistant", content: [say("WAS 를 넣습니다."), JSON.stringify(add)].join("\n") },
    ]);
  });

  test("abort mid-stream saves aborted version and releases lock", async () => {
    const ids = await makeOwnedDiagram();
    const ctrl = new AbortController();
    let cmds = 0;
    const { events, result } = await turn(
      ids,
      "그려줘",
      { qwen: fakeQwen(S2_LINES.join("\n"), { chunk: 20 }), clef: fakeClef(null) },
      {
        signal: ctrl.signal,
        onEvent(e) {
          if (e.t === "cmd" && ++cmds === 3) ctrl.abort();
        },
      },
    );
    expect(result).toEqual({ status: "ok" });
    expect(of(events, "cmd")).toHaveLength(3);
    expect(of(events, "error")).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", applied: 3, version: 1 });
    const vs = await versions(ids.diagramId);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ status: "aborted", source: "ai" });
    // 보낸 cmd 를 시작 상태에 다시 적용하면 저장된 상태와 같다
    const replay = applyCommands(emptyState(), of(events, "cmd").map((e) => e.cmd));
    expect(replay.errors).toEqual([]);
    expect(vs[0]!.state).toEqual({ ...replay.state, warnings: [] });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta).toMatchObject({ status: "aborted", applied: 3, version: 1 });

    // 잠금이 풀려 곧바로 다음 차례가 된다
    const next = await turn(ids, "다시", {
      qwen: fakeQwen(JSON.stringify({ op: "say", text: "네" })),
      clef: fakeClef(null),
    });
    expect(next.result).toEqual({ status: "ok" });
    expect(next.events.at(-1)).toMatchObject({ t: "done", status: "complete" });
  });

  test("second concurrent turn is rejected", async () => {
    const ids = await makeOwnedDiagram();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let thinking!: () => void;
    const started = new Promise<void>((r) => (thinking = r));
    const lines = [JSON.stringify({ op: "add_node", id: "web-1", kind: "web_server", label: "WEB#1", parent: null })];
    const a = turn(
      ids,
      "A",
      { qwen: fakeQwen(lines.join("\n"), { gate }), clef: fakeClef(null) },
      { onEvent: (e) => e.t === "status" && thinking() },
    );
    await started;

    const b = await turn(ids, "B", { qwen: neverQwen, clef: fakeClef(null) });
    expect(b.result).toEqual({ status: "busy" });
    expect(b.events).toEqual([{ t: "error", message: BUSY }]);

    release();
    const ra = await a;
    expect(ra.result).toEqual({ status: "ok" });
    expect(ra.events.at(-1)).toMatchObject({ t: "done", status: "complete", applied: 1, version: 1 });
    // B 는 사용자 메시지도 남기지 않는다
    expect((await listMessages(ids.diagramId)).map((m) => [m.role, m.content])).toEqual([
      ["user", "A"],
      ["assistant", ""],
    ]);
  });

  test("low-confidence or failed intent falls back to SYSTEM_PROMPT path", async () => {
    for (const r of [{ intent: "question" as const, confidence: 0.4 }, null]) {
      const ids = await makeOwnedDiagram();
      const qwen = fakeQwen(JSON.stringify({ op: "add_node", id: "web-1", kind: "web_server", label: "WEB#1", parent: null }));
      const { events } = await turn(ids, "WEB 하나", { qwen, clef: fakeClef(r) });
      expect(of(events, "start")[0]!.intent).toBeNull();
      expect(qwen.calls[0]![0]!.content).toBe(SYSTEM_PROMPT);
      expect(of(events, "cmd")).toHaveLength(1);
      expect(of(events, "answer")).toHaveLength(0);
      expect(events.at(-1)).toMatchObject({ t: "done", applied: 1, version: 1 });
      const msgs = await listMessages(ids.diagramId);
      expect(msgs[1]!.meta.intent).toBeUndefined();
    }
  });

  test("question intent streams answer deltas and creates no version", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, s2, { source: "import" });
    const answer = "WAS 는 Tomcat 두 대로 이중화되어 있어요. DB 는 Oracle Active-Standby 예요.";
    const qwen = fakeQwen(answer, { chunk: 8 });
    const { events } = await turn(ids, "WAS 는 몇 대야?", { qwen, clef: fakeClef({ intent: "question", confidence: 0.95 }) });
    expect(qwen.calls[0]![0]!.content).toBe(ANSWER_PROMPT);
    expect(of(events, "status").map((e) => e.phase)).toEqual(["thinking", "answering"]);
    expect(of(events, "answer").map((e) => e.delta).join("")).toBe(answer);
    expect(of(events, "cmd")).toHaveLength(0);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 0, skipped: 0 });
    expect(await versions(ids.diagramId)).toHaveLength(1);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({ role: "assistant", content: answer, meta: { intent: "question", status: "complete" } });
  });

  test("done carries the missing count and meta stores it when commands applied", async () => {
    const ids = await makeOwnedDiagram();
    const lines = [JSON.stringify({ op: "add_node", id: "was-1", kind: "was", label: "WAS#1", attrs: { hostname: "was-1" } })];
    const { events } = await turn(ids, "WAS 하나 그려줘", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });
    expect(events.at(-1)).toMatchObject({ t: "done", applied: 1, missing: 6 });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta.missing).toBe(6);
  });

  test("answer-only turn stores no missing meta", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, s2, { source: "import" });
    const { events } = await turn(ids, "WAS 는 몇 대야?", { qwen: fakeQwen("두 대예요."), clef: fakeClef({ intent: "question", confidence: 0.95 }) });
    expect(events.at(-1)).toHaveProperty("missing");
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta).not.toHaveProperty("missing");
  });

  test("history intent replies fixed text and open_history", async () => {
    const ids = await makeOwnedDiagram();
    const { events } = await turn(ids, "어제 버전으로 되돌려줘", {
      qwen: neverQwen,
      clef: fakeClef({ intent: "history", confidence: 0.8 }),
    });
    expect(events.map((e) => e.t)).toEqual(["start", "say", "open_history", "done"]);
    expect(of(events, "say")[0]!.text).toBe(HISTORY_TEXT);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 0 });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({ role: "assistant", content: HISTORY_TEXT, meta: { intent: "history" } });
    expect(await versions(ids.diagramId)).toHaveLength(0);
  });

  test("layout intent skips qwen and emits relayout", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, s2, { source: "import" });
    const { events } = await turn(ids, "구성도 좀 정리해줘", {
      qwen: neverQwen,
      clef: fakeClef({ intent: "layout", confidence: 0.8 }),
    });
    expect(events.map((e) => e.t)).toEqual(["start", "say", "relayout", "done"]);
    expect(of(events, "start")[0]).toMatchObject({ intent: "layout" });
    expect(of(events, "say")[0]!.text).toBe(layoutReply("fit"));
    expect(of(events, "relayout")[0]).toEqual({ t: "relayout", direction: "fit" });
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 0 });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({ role: "assistant", content: layoutReply("fit"), meta: { intent: "layout", says: [layoutReply("fit")] } });
    expect(await versions(ids.diagramId)).toHaveLength(1);
    expect(await logsOf(ids.userId)).toMatchObject([{ route: "layout", layoutRequest: "fit" }]);
  });

  test("가로로 정렬 요청은 오른쪽 방향을 싣고 그대로 답한다", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, s2, { source: "import" });
    const { events } = await turn(ids, "가로로 정렬", { qwen: neverQwen, clef: fakeClef({ intent: "layout", confidence: 0.8 }) });
    expect(events.map((e) => e.t)).toEqual(["start", "say", "relayout", "done"]);
    expect(of(events, "say")[0]!.text).toBe(layoutReply("right"));
    expect(of(events, "relayout")[0]!.direction).toBe("right");
    expect(await versions(ids.diagramId)).toHaveLength(1);
    expect(await logsOf(ids.userId)).toMatchObject([{ route: "layout", layoutRequest: "right" }]);
  });

  test("반대로 정렬 요청은 저장된 방향의 반대를 풀어 싣는다", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, s2, { source: "import" });
    await setLayoutDirection(ids.userId, ids.diagramId, "right");
    const { events } = await turn(ids, "반대로 정렬해 줘", { qwen: neverQwen, clef: fakeClef({ intent: "layout", confidence: 0.8 }) });
    expect(events.map((e) => e.t)).toEqual(["start", "say", "relayout", "done"]);
    expect(of(events, "say")[0]!.text).toBe(layoutReply("down"));
    expect(of(events, "relayout")[0]!.direction).toBe("down");
    expect(await logsOf(ids.userId)).toMatchObject([{ route: "layout", layoutRequest: "flip" }]);
  });

  test("종류끼리 정렬 요청은 못 한다고 답하고 다시 배치하지 않는다", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, s2, { source: "import" });
    const { events } = await turn(ids, "서버끼리 정렬", { qwen: neverQwen, clef: fakeClef({ intent: "layout", confidence: 0.8 }) });
    expect(events.map((e) => e.t)).toEqual(["start", "say", "done"]);
    expect(of(events, "say")[0]!.text).toBe(layoutReply("unsupported"));
    expect(await versions(ids.diagramId)).toHaveLength(1);
    expect(await logsOf(ids.userId)).toMatchObject([{ route: "layout", layoutRequest: "unsupported" }]);
  });

  test("재정렬 답 문구 네 가지는 글자 그대로 고정한다", () => {
    expect(layoutReply("down")).toBe("위에서 아래로 다시 정렬했어요.");
    expect(layoutReply("right")).toBe("왼쪽에서 오른쪽으로 다시 정렬했어요.");
    expect(layoutReply("fit")).toBe("화면에 맞는 방향으로 다시 정렬했어요.");
    expect(layoutReply("unsupported")).toBe("종류끼리 모으는 정렬은 아직 못 해요. '가로로 정렬'이나 '세로로 정렬'처럼 방향은 바꿀 수 있어요.");
  });

  test("assumption-change message is a structure change without asking Clef", async () => {
    const ids = await makeOwnedDiagram();
    const qwen = fakeQwen(JSON.stringify({ op: "say", text: "맞춰 볼게요" }));
    const clef = fakeClef({ intent: "layout", confidence: 0.99 });
    const { events } = await turn(ids, assumptionChangeMessage("environment", "사내 IDC"), { qwen, clef });
    expect(clef.calls).toHaveLength(0);
    // 구성 변경인데 반영 0(say 만)이라 한 번 다시 부른다.
    expect(qwen.calls).toHaveLength(2);
    expect(of(events, "start")[0]).toMatchObject({ intent: "structure_change" });
    expect(events.some((e) => e.t === "relayout")).toBe(false);
  });

  test("low-confidence layout intent takes the normal path", async () => {
    const ids = await makeOwnedDiagram();
    const qwen = fakeQwen(JSON.stringify({ op: "say", text: "그대로 둘게요" }));
    const { events } = await turn(ids, "정리", { qwen, clef: fakeClef({ intent: "layout", confidence: 0.5 }) });
    expect(qwen.calls).toHaveLength(1);
    expect(events.some((e) => e.t === "relayout")).toBe(false);
  });

  test("confirmed assumption change from the model is skipped", async () => {
    const ids = await makeOwnedDiagram();
    const base: DiagramState = {
      ...emptyState(),
      assumptions: { scale: { key: "scale", value: "100명", confirmed: true } },
    };
    await createVersion(ids.diagramId, base, { source: "import" });
    const lines = [
      JSON.stringify({ op: "set_assumption", key: "scale", value: "1만명" }),
      JSON.stringify({ op: "set_assumption", key: "deploy", value: "단일 리전" }),
    ];
    const { events } = await turn(ids, "그려줘", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });
    expect(of(events, "skip")).toHaveLength(1);
    expect(of(events, "cmd").map((e) => e.cmd)).toEqual([{ op: "set_assumption", key: "deploy", value: "단일 리전" }]);
    const latest = await getLatestInfraState(ids.diagramId);
    expect(latest!.number).toBe(2);
    expect(latest!.state.assumptions.scale).toEqual({ key: "scale", value: "100명", confirmed: true });
  });

  test("missing qwen config emits the AI-unavailable error", async () => {
    const ids = await makeOwnedDiagram();
    const clef = fakeClef({ intent: "structure_change", confidence: 0.9 });
    const { events, result } = await turn(ids, "그려줘", { qwen: null, clef });
    expect(result).toEqual({ status: "ok" });
    expect(events.map((e) => e.t)).toEqual(["start", "error", "done"]);
    expect(of(events, "error")[0]!.message).toBe(NO_AI);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 0, skipped: 0 });
    expect(clef.calls).toHaveLength(0);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user"]);
  });

  test("AI 가 없어도 done 의 빠진 정보 수는 망 지식으로 센다", async () => {
    const ids = await makeOwnedDiagram();
    const s = emptyState();
    s.groups.z1 = { id: "z1", groupKind: "network_zone", label: "행정망", parent: null };
    s.groups.z2 = { id: "z2", groupKind: "network_zone", label: "인터넷", parent: null };
    await createVersion(ids.diagramId, s, { source: "import" });
    const { events } = await turn(ids, "그려줘", { qwen: null, clef: fakeClef(null) });
    expect(events.at(-1)).toMatchObject({ t: "done", missing: 2 });
  });

  test("other user's diagram throws NotFoundError", async () => {
    const a = await makeOwnedDiagram();
    const b = await makeOwnedDiagram();
    await expect(
      turn({ userId: b.userId, diagramId: a.diagramId }, "x", { qwen: neverQwen, clef: fakeClef(null) }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  test("history passed to the model excludes system messages and the current message", async () => {
    const ids = await makeOwnedDiagram();
    const say = (t: string) => JSON.stringify({ op: "say", text: t });
    const add = JSON.stringify({ op: "add_node", id: "a", kind: "was", label: "a", parent: null });
    await turn(ids, "첫 요청", { qwen: fakeQwen([say("첫 답"), add].join("\n")), clef: fakeClef(null) });
    const { createMessage } = await import("@/server/chat/messages");
    await createMessage(ids.diagramId, "system", "v1로 되돌림 (새 버전 v2)");
    const qwen = fakeQwen(say("둘째 답"));
    const clef = fakeClef(null);
    await turn(ids, "둘째 요청", { qwen, clef });
    const msgs = qwen.calls[0]!;
    // 명령 경로(의도 없음)라 지난 답은 say 줄 + 그 차례에 적용한 명령 줄로 보낸다.
    expect(msgs.slice(1, -1)).toEqual([
      { role: "user", content: "첫 요청" },
      { role: "assistant", content: [say("첫 답"), add].join("\n") },
    ]);
    expect(msgs.at(-1)!.content).toContain("요청: 둘째 요청");
    expect(clef.calls[0]).toEqual({ input: "둘째 요청", context: { lastAssistant: "첫 답", openItems: [] } });
  });

  test("unexpected error keeps applied work as aborted version and hides the raw error", async () => {
    const ids = await makeOwnedDiagram();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const first = S2_LINES.slice(0, 3).join("\n") + "\n";
    const { events } = await turn(ids, "그려줘", {
      qwen: fakeQwen(first + S2_LINES.slice(3).join("\n"), { chunk: first.length, failAfter: first.length }),
      clef: fakeClef(null),
    });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
    expect(of(events, "error").map((e) => e.message)).toEqual([GENERIC_ERR]);
    expect(JSON.stringify(events)).not.toContain("10.0.0.1");
    expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", applied: 2, version: 1 });
    expect((await versions(ids.diagramId))[0]).toMatchObject({ status: "aborted" });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta).toMatchObject({ status: "error", applied: 2, version: 1 });
  });

  test("turn time cap aborts with the timeout error", async () => {
    const ids = await makeOwnedDiagram();
    const { events } = await turn(ids, "그려줘", {
      qwen: fakeQwen("", { hang: true }),
      clef: fakeClef(null),
      turnTimeoutMs: 50,
    });
    expect(of(events, "error").map((e) => e.message)).toEqual([TIMEOUT_TEXT]);
    expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", applied: 0, version: null });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta).toMatchObject({ status: "aborted" });
  });
  test("long skip reasons are capped at 120 chars", async () => {
    const ids = await makeOwnedDiagram();
    const long = "x".repeat(300);
    const lines = [JSON.stringify({ op: "add_node", id: "web-1", kind: "web_server", label: "W", parent: long.slice(0, 60) })];
    const { events } = await turn(ids, "그려줘", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });
    const [s] = of(events, "skip");
    expect(s!.reason.startsWith("건너뜀: ")).toBe(true);
    expect(s!.reason.length).toBeLessThanOrEqual(120);
  });

  test("think tags split across chunks never reach answer events or the stored message", async () => {
    const ids = await makeOwnedDiagram();
    const raw = "<think>속으로 생각</think>WAS 는 두 대예요.<think>또</think> DB 는 한 쌍이에요.";
    const { events } = await turn(ids, "몇 대야?", {
      qwen: fakeQwen(raw, { chunk: 3 }),
      clef: fakeClef({ intent: "question", confidence: 0.9 }),
    });
    const shown = of(events, "answer").map((e) => e.delta).join("");
    expect(shown).toBe("WAS 는 두 대예요. DB 는 한 쌍이에요.");
    for (const e of of(events, "answer")) expect(e.delta).not.toMatch(/think|<|>/);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({ role: "assistant", content: shown, meta: { status: "complete" } });
  });

  test("abort mid-answer stores the partial stripped text", async () => {
    const ids = await makeOwnedDiagram();
    const ctrl = new AbortController();
    let n = 0;
    const raw = "<think>음</think>첫 문장이에요. 둘째 문장이에요. 셋째 문장이에요.";
    const { events } = await turn(
      ids,
      "설명해줘",
      { qwen: fakeQwen(raw, { chunk: 4 }), clef: fakeClef({ intent: "other", confidence: 0.9 }) },
      {
        signal: ctrl.signal,
        onEvent(e) {
          if (e.t === "answer" && ++n === 3) ctrl.abort();
        },
      },
    );
    const shown = of(events, "answer").map((e) => e.delta).join("");
    expect(shown.length).toBeGreaterThan(0);
    expect(raw).toContain(shown);
    expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", version: null });
    const msgs = await listMessages(ids.diagramId);
    // 저장 글은 보낸 글을 앞뒤 공백만 다듬은 것
    expect(msgs[1]).toMatchObject({ content: shown.trim(), meta: { status: "aborted" } });
  });

  test("an emit that throws does not skip persistence (turn completes)", async () => {
    const ids = await makeOwnedDiagram();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    let cmds = 0;
    const events: ChatEvent[] = [];
    const result = await runChatTurn(
      {
        ...ids,
        text: "그려줘",
        signal: new AbortController().signal,
        emit(e) {
          if (cmds >= 2) throw new Error("stream closed");
          events.push(e);
          if (e.t === "cmd") cmds++;
        },
      },
      { qwen: fakeQwen(S2_LINES.join("\n")), clef: fakeClef(null) },
    );
    spy.mockRestore();
    expect(result).toEqual({ status: "ok" });
    expect(of(events, "cmd")).toHaveLength(2);
    const vs = await versions(ids.diagramId);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ status: "complete", source: "ai" });
    expect(vs[0]!.state).toEqual({ ...s2, warnings: [expect.objectContaining({ id: "spof:db-proxy", rule: "spof" })] });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta).toMatchObject({ status: "complete", applied: S2_CMDS, version: 1 });
  });

  test("missing_info_answer turn passes open items to clef and the prompt", async () => {
    const ids = await makeOwnedDiagram();
    const st = emptyState();
    st.nodes["was-1"] = { id: "was-1", kind: "was", label: "WAS#1", parent: null, attrs: { cpu: "4코어" }, unknown: ["ip"] };
    st.nodes["db-1"] = { id: "db-1", kind: "db_rdb", label: "DB", parent: null, attrs: {} };
    st.edges["e-was-1-db-1"] = { id: "e-was-1-db-1", from: "was-1", to: "db-1", edgeKind: "request", label: "" };
    await createVersion(ids.diagramId, st, { source: "import" });
    const missing = computeMissing(st).items.filter((m) => !m.unknown);
    expect(missing.length).toBeGreaterThan(0);

    const clef = fakeClef({ intent: "missing_info_answer", confidence: 0.9 });
    const qwen = fakeQwen(JSON.stringify({ op: "update_node", id: "was-1", attrs: { ram: "16GB" } }));
    await turn(ids, "WAS#1 RAM 은 16GB", { qwen, clef });

    // 글에 이름이 나온 대상(WAS#1, 그 연결)만 대상별로 묶어 넘긴다.
    const ctx = (clef.calls[0] as { context: { openItems?: string[] } }).context;
    expect(ctx.openItems).toHaveLength(2);
    const wasLine = ctx.openItems!.find((l) => l.startsWith("WAS#1: "))!;
    expect(wasLine.slice("WAS#1: ".length).split("·")).toContain("RAM");
    expect(wasLine).not.toContain("IP"); // 모름 항목 제외
    expect(wasLine).not.toContain("CPU"); // 이미 채워짐
    expect(ctx.openItems!.find((l) => l.startsWith("WAS#1 → DB: "))).toContain("프로토콜/포트");

    const msgs = qwen.calls[0]!;
    expect(msgs[0]).toEqual({ role: "system", content: SYSTEM_PROMPT });
    const user = msgs.at(-1)!.content;
    expect(user).toContain("\n\n채워야 할 정보:\n");
    expect(user).toContain("\nwas-1 ram(RAM)");
    expect(user).toContain("e-was-1-db-1 label(프로토콜/포트)");
    expect(user).not.toContain("was-1 ip(IP)");
    expect(user.indexOf("채워야 할 정보:")).toBeLessThan(user.indexOf("요청: WAS#1 RAM 은 16GB"));
  });

  test("structural change removes obsolete groups", async () => {
    const ids = await makeOwnedDiagram();
    const base = applyCommands(emptyState(), [
      { op: "add_group", id: "aws-region", group_kind: "cloud_region", label: "AWS 서울 리전", parent: null },
      { op: "add_group", id: "vpc", group_kind: "vpc", label: "서비스 VPC", parent: "aws-region" },
      { op: "add_group", id: "pub", group_kind: "subnet_public", label: "공개 구역", parent: "vpc" },
      { op: "add_group", id: "priv", group_kind: "subnet_private", label: "내부 구역", parent: "vpc" },
      { op: "add_group", id: "spare", group_kind: "dmz", label: "원래 빈 구역", parent: null },
      { op: "add_node", id: "client", kind: "client_web", label: "사용자", parent: null },
      { op: "add_node", id: "alb", kind: "lb_l7", label: "ALB", parent: "pub" },
      { op: "add_node", id: "was-1", kind: "was", label: "WAS#1", parent: "priv", attrs: { ip: "10.0.1.5" } },
      { op: "add_edge", from: "client", to: "alb", edge_kind: "request" },
      { op: "add_edge", from: "alb", to: "was-1", edge_kind: "request" },
      { op: "add_edge", from: "client", to: "vpc", edge_kind: "aux" },
    ] as Parameters<typeof applyCommands>[1]);
    expect(base.errors).toEqual([]);
    await createVersion(ids.diagramId, base.state, { source: "import" });
    const lines = [
      { op: "remove_node", id: "alb" },
      { op: "add_group", id: "idc", group_kind: "idc", label: "사내 IDC", parent: null },
      { op: "add_node", id: "l4", kind: "lb_l4", label: "L4", parent: "idc" },
      { op: "update_node", id: "was-1", parent: "idc" },
      { op: "add_edge", from: "client", to: "l4", edge_kind: "request" },
      { op: "add_edge", from: "l4", to: "was-1", edge_kind: "request" },
    ].map((l) => JSON.stringify(l));
    const { events } = await turn(ids, "가정 변경: 환경 → 사내 IDC", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });

    const latest = await getLatestInfraState(ids.diagramId);
    expect(latest!.number).toBe(2);
    const st = latest!.state;
    expect(Object.keys(st.groups).sort()).toEqual(["idc", "spare"]);
    expect(st.nodes["was-1"]).toMatchObject({ parent: "idc", attrs: { ip: "10.0.1.5" } });
    expect(Object.keys(st.edges).sort()).toEqual(["e-client-l4", "e-l4-was-1"]);

    // 정리된 그룹은 remove_group cmd 로도 나가, 클라이언트가 같은 상태에 닿는다.
    const cmds = of(events, "cmd").map((e) => e.cmd);
    const pruned = cmds.filter((c) => c.op === "remove_group").map((c) => (c as { id: string }).id);
    expect(pruned.sort()).toEqual(["aws-region", "priv", "pub", "vpc"]);
    const client = applyCommands(base.state, cmds);
    expect(client.errors).toEqual([]);
    expect(Object.keys(client.state.groups).sort()).toEqual(Object.keys(st.groups).sort());
    expect(Object.keys(client.state.edges).sort()).toEqual(Object.keys(st.edges).sort());
    expect(events.at(-1)).toMatchObject({ t: "done", applied: lines.length });
  });

  test("moving a node out before remove_group keeps it and its attrs", async () => {
    const ids = await makeOwnedDiagram();
    const base = applyCommands(emptyState(), [
      { op: "add_group", id: "aws-region", group_kind: "cloud_region", label: "AWS 서울 리전", parent: null },
      { op: "add_group", id: "vpc", group_kind: "vpc", label: "서비스 VPC", parent: "aws-region" },
      { op: "add_group", id: "priv", group_kind: "subnet_private", label: "내부 구역", parent: "vpc" },
      { op: "add_node", id: "client", kind: "client_web", label: "사용자", parent: null },
      { op: "add_node", id: "alb", kind: "lb_l7", label: "ALB", parent: "vpc" },
      { op: "add_node", id: "was-1", kind: "was", label: "WAS#1", parent: "priv", attrs: { ip: "10.0.1.5" } },
      { op: "add_edge", from: "client", to: "alb", edge_kind: "request" },
      { op: "add_edge", from: "alb", to: "was-1", edge_kind: "request" },
    ] as Parameters<typeof applyCommands>[1]);
    expect(base.errors).toEqual([]);
    await createVersion(ids.diagramId, base.state, { source: "import" });
    const lines = [
      { op: "add_group", id: "idc", group_kind: "idc", label: "사내 IDC", parent: null },
      { op: "update_node", id: "was-1", parent: "idc" },
      { op: "remove_group", id: "aws-region" },
      { op: "add_node", id: "l4", kind: "lb_l4", label: "L4", parent: "idc" },
      { op: "add_edge", from: "client", to: "l4", edge_kind: "request" },
      { op: "add_edge", from: "l4", to: "was-1", edge_kind: "request" },
    ].map((l) => JSON.stringify(l));
    const { events } = await turn(ids, "가정 변경: 환경 → 사내 IDC", { qwen: fakeQwen(lines.join("\n")), clef: fakeClef(null) });

    expect(of(events, "skip")).toEqual([]);
    const st = (await getLatestInfraState(ids.diagramId))!.state;
    expect(Object.keys(st.groups)).toEqual(["idc"]);
    expect(st.nodes["was-1"]).toMatchObject({ parent: "idc", attrs: { ip: "10.0.1.5" } });
    expect(st.nodes.alb).toBeUndefined();
    expect(Object.keys(st.edges).sort()).toEqual(["e-client-l4", "e-l4-was-1"]);
    expect(events.at(-1)).toMatchObject({ t: "done", applied: lines.length });
  });

  describe("warning check", () => {
    const PUBLIC_DB_LINES = [
      JSON.stringify({ op: "add_group", id: "pub", group_kind: "subnet_public", label: "공개", parent: null }),
      JSON.stringify({ op: "add_node", id: "db-1", kind: "db_rdb", label: "DB", parent: "pub" }),
    ];
    const TEMPLATE = "DB가 공개 구역에 있어요.";

    /** 첫 호출은 명령 줄, 둘째 호출(경고 문구)은 문구 줄을 흘리는 가짜 Qwen. */
    function seqQwen(first: string, second: string): QwenClient & { calls: ChatMessage[][] } {
      const a = fakeQwen(first);
      const b = fakeQwen(second);
      const calls: ChatMessage[][] = [];
      let n = 0;
      return {
        calls,
        streamCompletion(messages, o) {
          calls.push(messages);
          return (n++ === 0 ? a : b).streamCompletion(messages, o);
        },
      };
    }

    function spyClef() {
      const clef = fakeClef(null);
      const decide = vi.fn(async () => null as never);
      return Object.assign(clef, { decide });
    }

    test("turn saves warnings into the version and emits fresh ones before done", async () => {
      const ids = await makeOwnedDiagram();
      const text = JSON.stringify({ id: "db_public:db-1", text: "DB 가 공개 구역에 있어 위험해요." });
      const { events } = await turn(ids, "DB 그려줘", { qwen: seqQwen(PUBLIC_DB_LINES.join("\n"), text), clef: spyClef() });

      const idx = (t: string) => events.findIndex((e) => e.t === t);
      expect(events.some((e) => e.t === "status" && e.phase === "checking")).toBe(true);
      expect(idx("warnings")).toBeGreaterThan(idx("status"));
      expect(events.at(-1)!.t).toBe("done");
      expect(idx("warnings")).toBe(events.length - 2);
      const w = of(events, "warnings")[0]!;
      expect(w.items.map((x) => x.id).sort()).toEqual(["db_public:db-1", "spof:db-1"]);
      expect(w.items.find((x) => x.id === "db_public:db-1")!.text).toBe("DB 가 공개 구역에 있어 위험해요.");

      const latest = await getLatestInfraState(ids.diagramId);
      expect(latest!.state.warnings).toEqual(w.items);
      expect(Object.keys(latest!.state.nodes)).toEqual(["db-1"]);
      const msgs = await listMessages(ids.diagramId);
      expect(msgs[1]!.meta.warnings).toEqual(w.items);
    });

    test("ignored warning is not announced again", async () => {
      const ids = await makeOwnedDiagram();
      const base = { ...emptyState(), ignoredWarnings: ["db_public:db-1"] };
      await createVersion(ids.diagramId, base, { source: "import" });
      const { events } = await turn(ids, "DB 그려줘", { qwen: seqQwen(PUBLIC_DB_LINES.join("\n"), ""), clef: spyClef() });
      expect(of(events, "warnings")[0]!.items.map((x) => x.id)).toEqual(["spof:db-1"]);
      const latest = await getLatestInfraState(ids.diagramId);
      expect(latest!.state.warnings?.map((x) => x.id).sort()).toEqual(["db_public:db-1", "spof:db-1"]);
      expect(latest!.state.ignoredWarnings).toEqual(["db_public:db-1"]);
      const msgs = await listMessages(ids.diagramId);
      expect(msgs[1]!.meta.warnings?.map((x) => x.id)).toEqual(["spof:db-1"]);
    });

    test("code-only fresh warnings are skipped when all are ignored", async () => {
      const ids = await makeOwnedDiagram();
      const base = { ...emptyState(), ignoredWarnings: ["db_public:db-1", "spof:db-1"] };
      await createVersion(ids.diagramId, base, { source: "import" });
      const { events } = await turn(ids, "DB 그려줘", { qwen: seqQwen(PUBLIC_DB_LINES.join("\n"), ""), clef: spyClef() });
      expect(of(events, "warnings")).toHaveLength(0);
      const msgs = await listMessages(ids.diagramId);
      expect(msgs[1]!.meta).not.toHaveProperty("warnings");
    });

    test("abort during checking saves an aborted version with code warnings (no prior db_exposed) and frees the lock", async () => {
      const ids = await makeOwnedDiagram();
      const ctrl = new AbortController();
      const clef = spyClef();
      const { events } = await turn(
        ids,
        "DB 그려줘",
        { qwen: seqQwen(PUBLIC_DB_LINES.join("\n"), "never"), clef },
        {
          signal: ctrl.signal,
          onEvent(e) {
            if (e.t === "status" && e.phase === "checking") ctrl.abort();
          },
        },
      );
      expect(of(events, "error")).toHaveLength(0);
      expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", applied: 2 });
      const vs = await versions(ids.diagramId);
      expect(vs[0]).toMatchObject({ status: "aborted" });
      expect((await getLatestInfraState(ids.diagramId))!.state.warnings!.find((x) => x.id === "db_public:db-1")!.text).toBe(TEMPLATE);
      expect((await listMessages(ids.diagramId))[1]!.meta.status).toBe("aborted");
      const next = await turn(ids, "다시", { qwen: fakeQwen(JSON.stringify({ op: "say", text: "네" })), clef: fakeClef(null) });
      expect(next.events.at(-1)).toMatchObject({ t: "done", status: "complete" });
    });

    test("abort during checking keeps the previous db_exposed warning", async () => {
      const ids = await makeOwnedDiagram();
      const base = emptyState();
      base.groups["priv"] = { id: "priv", groupKind: "subnet_private", label: "내부", parent: null };
      base.nodes["db-9"] = { id: "db-9", kind: "db_rdb", label: "원장 DB", parent: "priv", attrs: {} };
      base.warnings = [{ id: "db_exposed:db-9", rule: "db_exposed", nodeId: "db-9", level: "warn", text: "예전 노출 문구", guide: "g" }];
      await createVersion(ids.diagramId, base, { source: "import" });
      const ctrl = new AbortController();
      const { events } = await turn(
        ids,
        "DB 그려줘",
        { qwen: seqQwen(PUBLIC_DB_LINES.join("\n"), "never"), clef: spyClef() },
        {
          signal: ctrl.signal,
          onEvent(e) {
            if (e.t === "status" && e.phase === "checking") ctrl.abort();
          },
        },
      );
      expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted" });
      const saved = (await getLatestInfraState(ids.diagramId))!.state.warnings!;
      expect(saved.find((x) => x.id === "db_exposed:db-9")!.text).toBe("예전 노출 문구");
      expect(of(events, "warnings").flatMap((w) => w.items.map((x) => x.id))).not.toContain("db_exposed:db-9");
    });

    test("turn time cap during checking saves aborted and emits the timeout error", async () => {
      const ids = await makeOwnedDiagram();
      const clef = fakeClef(null);
      clef.decide = vi.fn((_t, _q, sig: AbortSignal) => new Promise<never>((_r, rej) => sig.addEventListener("abort", () => rej(abortError()), { once: true })));
      const { events } = await turn(
        ids,
        "DB 그려줘",
        { qwen: fakeQwen(JSON.stringify({ op: "add_node", id: "db-1", kind: "db_rdb", label: "DB", parent: null })), clef, turnTimeoutMs: 400 },
      );
      expect(of(events, "error").map((e) => e.message)).toEqual([TIMEOUT_TEXT]);
      expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", applied: 1 });
      expect((await versions(ids.diagramId))[0]).toMatchObject({ status: "aborted" });
    });

    test("answer-only turn does not check", async () => {
      const ids = await makeOwnedDiagram();
      await createVersion(ids.diagramId, s2, { source: "import" });
      const clef = Object.assign(fakeClef({ intent: "question", confidence: 0.95 }), { decide: vi.fn(async () => null as never) });
      const { events } = await turn(ids, "몇 대야?", { qwen: fakeQwen("두 대예요."), clef });
      expect(events.some((e) => e.t === "status" && e.phase === "checking")).toBe(false);
      expect(of(events, "warnings")).toHaveLength(0);
      expect(clef.decide).not.toHaveBeenCalled();
      expect(await versions(ids.diagramId)).toHaveLength(1);
    });

    test("abort skips AI checks and keeps code warnings", async () => {
      const ids = await makeOwnedDiagram();
      const ctrl = new AbortController();
      const clef = spyClef();
      const { events } = await turn(
        ids,
        "DB 그려줘",
        { qwen: seqQwen([...PUBLIC_DB_LINES, JSON.stringify({ op: "say", text: "끝" })].join("\n"), "never"), clef },
        {
          signal: ctrl.signal,
          onEvent(e) {
            if (e.t === "cmd" && e.cmd.op === "add_node") ctrl.abort();
          },
        },
      );
      expect(events.at(-1)).toMatchObject({ t: "done", status: "aborted", applied: 2 });
      expect(clef.decide).not.toHaveBeenCalled();
      const latest = await getLatestInfraState(ids.diagramId);
      expect(latest!.state.warnings!.map((x) => x.id).sort()).toEqual(["db_public:db-1", "spof:db-1"]);
      expect(latest!.state.warnings!.find((x) => x.id === "db_public:db-1")!.text).toBe(TEMPLATE);
      expect(of(events, "status").some((e) => e.phase === "checking")).toBe(false);
    });
  });
});

describe("flow commands in a chat turn", () => {
  const j = (o: unknown) => JSON.stringify(o);
  const nodeLine = (id: string) => j({ op: "add_node", id, kind: "was", label: id, parent: null });
  const flowLine = (id: string, edge: string, from: string) =>
    j({ op: "add_flow", id, name: "주문", origin: "user", steps: [{ edge, from, short: "주문 요청", text: "주문을 보낸다" }] });
  const clef = () => fakeClef({ intent: "structure_change", confidence: 0.9 });

  /** 노드 a·b 와 연결 e-a-b 가 있는 구성도(버전 1). */
  async function base() {
    const ids = await makeOwnedDiagram();
    const s = applyCommands(emptyState(), [
      { op: "add_node", id: "a", kind: "was", label: "a", parent: null },
      { op: "add_node", id: "b", kind: "was", label: "b", parent: null },
      { op: "add_edge", id: "e-a-b", from: "a", to: "b", edge_kind: "request" },
    ]).state;
    await createVersion(ids.diagramId, s, { source: "import" });
    return ids;
  }

  test("turn with add_edge + add_flow referencing that new edge saves one version and one flow", async () => {
    const ids = await base();
    const lines = [nodeLine("c"), j({ op: "add_edge", id: "e-b-c", from: "b", to: "c", edge_kind: "request" }), flowLine("order", "e-b-c", "b")];
    const { events } = await turn(ids, "c 를 붙이고 흐름도 그려줘", { qwen: fakeQwen(lines.join("\n")), clef: clef() });
    expect(of(events, "skip")).toEqual([]);
    expect(of(events, "cmd").map((e) => e.cmd.op)).toEqual(["add_node", "add_edge", "add_flow"]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: 2, applied: 3, changed: 2, flows: 1, skipped: 0 });
    expect(await versions(ids.diagramId)).toHaveLength(2);
    const flows = await listFlows(ids.userId, ids.diagramId);
    expect(flows).toHaveLength(1);
    expect(flows[0]).toMatchObject({ id: "order", source: "ai", reviewed: false, problems: [], steps: [{ edge: "e-b-c", from: "b" }] });
    expect((await listMessages(ids.diagramId))[1]!.meta).toMatchObject({ applied: 3, changed: 2, flows: 1, version: 2 });
  });

  test("add_flow with an existing flow id updates that flow instead of being rejected", async () => {
    const ids = await base();
    await turn(ids, "주문 흐름 그려줘", { qwen: fakeQwen(flowLine("order", "e-a-b", "a")), clef: clef() });
    const again = j({ op: "add_flow", id: "order", name: "주문 다시", origin: "system", summary: "고친 요약", steps: [{ edge: "e-a-b", from: "a", short: "새 단계", text: "새 글" }] });
    const { events } = await turn(ids, "주문 흐름 고쳐 줘", { qwen: fakeQwen(again), clef: clef() });
    expect(of(events, "skip")).toEqual([]);
    expect(of(events, "cmd").map((e) => e.cmd.op)).toEqual(["update_flow"]);
    expect(events.at(-1)).toMatchObject({ t: "done", flows: 1, skipped: 0 });
    const flows = await listFlows(ids.userId, ids.diagramId);
    expect(flows).toHaveLength(1);
    // 출발(origin)은 기존 흐름 것을 둔다. 단계 글은 단계 글 지키기로 원래 흐름 것이 남는다.
    expect(flows[0]).toMatchObject({ id: "order", name: "주문 다시", origin: "user", summary: "고친 요약", steps: [{ edge: "e-a-b", from: "a", short: "주문 요청" }] });
  });

  test("flow-only turn creates no version but saves the flow and done.flows === 1", async () => {
    const ids = await base();
    const { events } = await turn(ids, "주문 흐름 그려줘", { qwen: fakeQwen(flowLine("order", "e-a-b", "a")), clef: clef() });
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, status: "complete", applied: 1, changed: 0, flows: 1, skipped: 0 });
    // 구성은 그대로라 정리·점검도 하지 않는다.
    expect(of(events, "status").some((e) => e.phase === "checking")).toBe(false);
    expect(await versions(ids.diagramId)).toHaveLength(1);
    expect((await listFlows(ids.userId, ids.diagramId)).map((f) => f.id)).toEqual(["order"]);
    const meta = (await listMessages(ids.diagramId))[1]!.meta;
    expect(meta).toMatchObject({ version: null, applied: 1, changed: 0, flows: 1 });
    expect(meta.missing).toBeUndefined();
  });

  test("invalid flow is reported as skip and not saved", async () => {
    const ids = await base();
    const lines = [flowLine("bad", "e-nope", "a"), flowLine("good", "e-a-b", "a")];
    const { events } = await turn(ids, "흐름 두 개", { qwen: fakeQwen(lines.join("\n")), clef: clef() });
    const skips = of(events, "skip");
    expect(skips).toHaveLength(1);
    expect(skips[0]!.reason).toContain("bad");
    expect(skips[0]!.reason).toContain("missing_edge");
    // 건너뜀은 done 앞에 온다.
    expect(events.indexOf(skips[0]!)).toBeLessThan(events.length - 1);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, applied: 2, changed: 0, flows: 1, skipped: 1 });
    expect((await listFlows(ids.userId, ids.diagramId)).map((f) => f.id)).toEqual(["good"]);
  });

  test("changed counts only structural", async () => {
    const ids = await base();
    const lines = [
      j({ op: "set_assumption", key: "scale", value: "100명" }),
      j({ op: "update_edge", id: "e-a-b", label: "HTTP 8080" }),
      flowLine("order", "e-a-b", "a"),
      j({ op: "remove_flow", id: "nope" }),
    ];
    const { events } = await turn(ids, "흐름과 라벨", { qwen: fakeQwen(lines.join("\n")), clef: clef() });
    expect(events.at(-1)).toMatchObject({ t: "done", version: 2, applied: 4, changed: 1, flows: 1, skipped: 1 });
  });

  test("update_flow keeps the saved text of steps that stay, unless the user asks to rewrite step text", async () => {
    const ids = await base();
    await turn(ids, "주문 흐름", { qwen: fakeQwen(flowLine("order", "e-a-b", "a")), clef: clef() });
    const rewrite = (short: string) =>
      j({ op: "update_flow", id: "order", steps: [{ edge: "e-a-b", from: "a", short, text: "AI 가 새로 쓴 글" }] });

    const { events } = await turn(ids, "주문 흐름 다시 맞춰 줘", { qwen: fakeQwen(rewrite("로그인 요청")), clef: clef() });
    const sent = of(events, "cmd")[0]!.cmd as { steps: { short: string }[] };
    expect(sent.steps[0]!.short).toBe("주문 요청"); // 화면에 보내는 명령도 지킨 글
    expect((await listFlows(ids.userId, ids.diagramId))[0]!.steps[0]).toMatchObject({ short: "주문 요청", text: "주문을 보낸다" });

    await turn(ids, "주문 흐름 단계 설명을 쉽게 바꿔 줘", { qwen: fakeQwen(rewrite("주문 보내기")), clef: clef() });
    expect((await listFlows(ids.userId, ids.diagramId))[0]!.steps[0]).toMatchObject({ short: "주문 보내기", text: "AI 가 새로 쓴 글" });
  });

  test("AI 가 연결을 지웠다가 같은 두 노드 사이에 다시 만들면 원래 연결을 두고, 새 id 를 가리킨 흐름 단계도 원래 id 로 저장한다", async () => {
    const ids = await base();
    await turn(ids, "주문 흐름", { qwen: fakeQwen(flowLine("order", "e-a-b", "a")), clef: clef() });
    const lines = [
      nodeLine("c"),
      j({ op: "remove_edge", id: "e-a-b" }),
      j({ op: "add_edge", id: "e9", from: "a", to: "b", edge_kind: "request", label: "HTTP 8080" }),
      j({ op: "add_edge", id: "e-b-c", from: "b", to: "c", edge_kind: "request" }),
      j({ op: "update_flow", id: "order", steps: [{ edge: "e9", from: "a", short: "주문", text: "주문" }, { edge: "e-b-c", from: "b", short: "저장", text: "저장한다" }] }),
    ];
    const { events } = await turn(ids, "c 를 붙이고 주문 흐름에 넣어 줘", { qwen: fakeQwen(lines.join("\n")), clef: clef() });
    expect(of(events, "skip")).toEqual([]);
    const cmds = of(events, "cmd").map((e) => e.cmd);
    expect(cmds.slice(0, 3)).toEqual([
      { op: "add_node", id: "c", kind: "was", label: "c", parent: null },
      { op: "update_edge", id: "e-a-b", label: "HTTP 8080" },
      { op: "add_edge", id: "e-b-c", from: "b", to: "c", edge_kind: "request" },
    ]);
    expect(cmds[3]).toMatchObject({ op: "update_flow", steps: [{ edge: "e-a-b", short: "주문 요청" }, { edge: "e-b-c" }] });
    expect(cmds.map((c) => c.op)).not.toContain("remove_edge");
    expect(events.at(-1)).toMatchObject({ t: "done", version: 2, applied: 4, changed: 3, flows: 1, skipped: 0 });

    // 클라이언트처럼 받은 명령을 차례 시작 상태에 다시 적용하면 저장된 구성과 같다.
    const prev = (await versions(ids.diagramId))[0]!.state as DiagramState;
    const replayed = applyCommands(prev, cmds).state;
    const st = (await getLatestInfraState(ids.diagramId))!.state;
    expect(replayed.edges).toEqual(st.edges);
    expect(Object.keys(st.edges).sort()).toEqual(["e-a-b", "e-b-c"]);
    expect(st.edges["e-a-b"]).toMatchObject({ from: "a", to: "b", label: "HTTP 8080" });

    const flows = await listFlows(ids.userId, ids.diagramId);
    expect(flows[0]).toMatchObject({ id: "order", problems: [], steps: [{ edge: "e-a-b", from: "a", short: "주문 요청", text: "주문을 보낸다" }, { edge: "e-b-c", from: "b" }] });
  });

  test("짝이 없는 연결 지우기는 차례 끝에 적용하고 센다", async () => {
    const ids = await base();
    const { events } = await turn(ids, "a-b 연결 지워줘", { qwen: fakeQwen(j({ op: "remove_edge", id: "e-a-b" })), clef: clef() });
    expect(of(events, "cmd").map((e) => e.cmd)).toEqual([{ op: "remove_edge", id: "e-a-b" }]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: 2, applied: 1, changed: 1, skipped: 0 });
    expect((await getLatestInfraState(ids.diagramId))!.state.edges).toEqual({});
  });

  test("saved flows are listed in the next prompt", async () => {
    const ids = await base();
    await turn(ids, "주문 흐름", { qwen: fakeQwen(flowLine("order", "e-a-b", "a")), clef: clef() });
    const qwen = fakeQwen(j({ op: "say", text: "네" }));
    await turn(ids, "흐름 이름 바꿔줘", { qwen, clef: clef() });
    // 흐름 블록 뒤에는 (경고가 있으면) 현재 경고, 그다음 참조 노드가 온다.
    const user = qwen.calls[0]!.at(-1)!.content;
    expect(user).toContain('흐름:\n흐름 order [user] "주문": e-a-b\n\n');
    expect(user.indexOf("흐름:\n")).toBeLessThan(user.indexOf("참조 노드:"));
  });
});

describe("network knowledge in a chat turn", () => {
  const j = (o: unknown) => JSON.stringify(o);
  const clef = () => fakeClef({ intent: "structure_change", confidence: 0.9 });
  const zoneLines = [
    j({ op: "add_group", id: "gov", group_kind: "network_zone", label: "행정망", parent: null }),
    j({ op: "add_group", id: "cloud", group_kind: "network_zone", label: "GCloud 인터넷망", parent: null }),
  ];

  /** 행정망 PC → 방화벽 → GCloud WAS (연결 둘) 구성도. 망 종류는 주어진 값으로 붙인다. */
  async function govBase(netTypes: { gov?: Group["netType"]; cloud?: Group["netType"] } = {}) {
    const ids = await makeOwnedDiagram();
    const s = emptyState();
    s.groups.gov = { id: "gov", groupKind: "network_zone", label: "행정망", parent: null, ...(netTypes.gov ? { netType: netTypes.gov } : {}) };
    s.groups.cloud = { id: "cloud", groupKind: "network_zone", label: "GCloud 인터넷망", parent: null, ...(netTypes.cloud ? { netType: netTypes.cloud } : {}) };
    s.nodes.pc = { id: "pc", kind: "admin_user", label: "업무 PC", parent: "gov", attrs: {} };
    s.nodes.fw = { id: "fw", kind: "firewall", label: "방화벽", parent: "gov", attrs: {} };
    s.nodes.was = { id: "was", kind: "was", label: "WAS", parent: "cloud", attrs: {} };
    s.edges["e-pc-fw"] = { id: "e-pc-fw", from: "pc", to: "fw", edgeKind: "request", label: "HTTPS 443" };
    s.edges["e-fw-was"] = { id: "e-fw-was", from: "fw", to: "was", edgeKind: "request", label: "HTTPS 443", payload: "api", direction: "one_way" };
    await createVersion(ids.diagramId, s, { source: "import" });
    return { ids, state: s };
  }
  const AI_TYPES = {
    gov: { key: "admin-net", source: "ai" as const, confirmed: false },
    cloud: { key: "gcloud-internet", source: "ai" as const, confirmed: false },
  };

  test("행정망 사례: AI 가 set_zone_type 두 개 + 방화벽 → network_link(guess) → WAS 를 그리면 버전 상태에 netType(ai), guess.replaced, set_link_guess cmd 이벤트", async () => {
    const ids = await makeOwnedDiagram();
    const lines = [
      ...zoneLines,
      j({ op: "set_zone_type", id: "gov", type: "admin-net" }),
      j({ op: "set_zone_type", id: "cloud", type: "gcloud-internet" }),
      j({ op: "add_node", id: "pc", kind: "admin_user", label: "업무 PC", parent: "gov" }),
      j({ op: "add_node", id: "fw", kind: "firewall", label: "방화벽", parent: "gov" }),
      j({ op: "add_node", id: "link-1", kind: "network_link", label: "망연계", parent: "gov", guess: true }),
      j({ op: "add_node", id: "was", kind: "was", label: "WAS", parent: "cloud" }),
      j({ op: "add_edge", id: "e-pc-fw", from: "pc", to: "fw", edge_kind: "request", label: "HTTPS 443" }),
      j({ op: "add_edge", id: "e-fw-link", from: "fw", to: "link-1", edge_kind: "request", label: "HTTPS 443", payload: "api", direction: "one_way" }),
      j({ op: "add_edge", id: "e-link-was", from: "link-1", to: "was", edge_kind: "request", label: "HTTPS 443" }),
    ];
    const qwen = fakeQwen(lines.join("\n"));
    const { events } = await turn(ids, "행정망 PC 에서 GCloud WAS 로 가게 그려줘", { qwen, clef: clef() });

    expect(of(events, "skip")).toEqual([]);
    // 프롬프트에 망 지식 블록이 들어간다.
    expect(qwen.calls[0]!.at(-1)!.content).toContain("망 종류:\nadmin-net ");
    const st = (await getLatestInfraState(ids.diagramId))!.state;
    expect(st.groups.gov!.netType).toEqual({ key: "admin-net", source: "ai", confirmed: false });
    expect(st.groups.cloud!.netType).toEqual({ key: "gcloud-internet", source: "ai", confirmed: false });
    const guess = { replaced: [], bridge: { from: "fw", to: "was", edgeKind: "request", label: "HTTPS 443", payload: "api", direction: "one_way" } };
    expect(st.nodes["link-1"]!.guess).toEqual(guess);
    const cmds = of(events, "cmd").map((e) => e.cmd);
    expect(cmds.at(-1)).toEqual({ op: "set_link_guess", id: "link-1", guess });
    // 서버가 만든 명령이라 applied·changed 로 세지 않는다. 망연계를 거치므로 연결 방식 예상 경고도 없다.
    expect(events.at(-1)).toMatchObject({ t: "done", version: 1, applied: lines.length, changed: lines.length, skipped: 0 });
    expect(st.warnings?.some((w) => w.rule === "link_expected")).toBe(false);
  });

  test("기존 연결을 망연계로 바꾼 차례는 그 연결을 지나던 흐름 단계를 둘로 나눈다", async () => {
    const { ids, state } = await govBase(AI_TYPES);
    const steps = [
      { edge: "e-pc-fw", from: "pc", short: "접속", text: "PC 가 방화벽으로 요청한다" },
      { edge: "e-fw-was", from: "fw", short: "업무 요청", text: "방화벽을 지나 WAS 로 간다" },
    ];
    await applyFlowOps(ids.diagramId, state, [{ op: "add_flow", id: "work", name: "업무", origin: "user", steps }], "ai");
    await confirmFlow(ids.userId, ids.diagramId, "work");

    const lines = [
      j({ op: "add_node", id: "link-1", kind: "network_link", label: "망연계", parent: "gov", guess: true }),
      j({ op: "add_edge", id: "e-fw-link", from: "fw", to: "link-1", edge_kind: "request", label: "HTTPS 443" }),
      j({ op: "add_edge", id: "e-link-was", from: "link-1", to: "was", edge_kind: "request", label: "HTTPS 443" }),
      j({ op: "remove_edge", id: "e-fw-was" }),
    ];
    const { events } = await turn(ids, "망연계 필요하면 넣어 줘", { qwen: fakeQwen(lines.join("\n")), clef: clef() });
    expect(of(events, "skip")).toEqual([]);
    const st = (await getLatestInfraState(ids.diagramId))!.state;
    expect(st.nodes["link-1"]!.guess).toEqual({
      replaced: [{ id: "e-fw-was", from: "fw", to: "was", edgeKind: "request", label: "HTTPS 443", payload: "api", direction: "one_way" }],
    });
    const flows = await listFlows(ids.userId, ids.diagramId);
    expect(flows[0]).toMatchObject({
      source: "ai",
      reviewed: true,
      problems: [],
      steps: [
        steps[0],
        { edge: "e-fw-link", from: "fw", short: "업무 요청", text: "방화벽을 지나 WAS 로 간다" },
        { edge: "e-link-was", from: "link-1", short: "업무 요청", text: "방화벽을 지나 WAS 로 간다" },
      ],
    });
  });

  test("모르는 망 종류 key 의 set_zone_type 은 건너뜀, 상태 그대로", async () => {
    const { ids, state } = await govBase();
    const { events } = await turn(ids, "망 종류 붙여 줘", { qwen: fakeQwen(j({ op: "set_zone_type", id: "gov", type: "no-such-net" }), { once: true }), clef: clef() });
    expect(of(events, "skip").map((e) => e.reason)).toEqual(["건너뜀: 알 수 없는 망 종류(no-such-net)"]);
    expect(of(events, "cmd")).toEqual([]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: null, applied: 0, skipped: 1 });
    expect((await getLatestInfraState(ids.diagramId))!.state).toEqual(state);
  });

  test("AI 가 set_link_guess 를 쓰면 건너뜀", async () => {
    const { ids, state } = await govBase();
    const line = j({ op: "set_link_guess", id: "fw", guess: { replaced: [] } });
    const { events } = await turn(ids, "x", { qwen: fakeQwen(line, { once: true }), clef: clef() });
    expect(of(events, "skip").map((e) => e.reason)).toEqual(["건너뜀: 지원하지 않는 명령(set_link_guess)"]);
    expect((await getLatestInfraState(ids.diagramId))!.state).toEqual(state);
  });

  test("사용자 확정 종류에 대한 set_zone_type 은 건너뜀", async () => {
    const { ids, state } = await govBase({ gov: { key: "admin-net", source: "user", confirmed: true } });
    const { events } = await turn(ids, "x", { qwen: fakeQwen(j({ op: "set_zone_type", id: "gov", type: "internet" }), { once: true }), clef: clef() });
    expect(of(events, "skip")).toHaveLength(1);
    expect(of(events, "skip")[0]!.reason).toContain("적용할 수 없는 명령(set_zone_type)");
    expect((await getLatestInfraState(ids.diagramId))!.state.groups.gov!.netType).toEqual(state.groups.gov!.netType);
    expect(await versions(ids.diagramId)).toHaveLength(1);
  });

  test("지식에 없는 key(지운 종류)의 사용자 종류는 확정으로 적지 않고 AI 가 다시 붙인다", async () => {
    const { ids } = await govBase({ gov: { key: "gone-net", source: "user", confirmed: true }, cloud: AI_TYPES.cloud });
    const qwen = fakeQwen(j({ op: "set_zone_type", id: "gov", type: "admin-net" }));
    const { events } = await turn(ids, "망 종류 붙여 줘", { qwen, clef: clef() });
    const user = qwen.calls[0]!.at(-1)!.content;
    expect(user).toContain('그룹 gov [network_zone] "행정망" parent=-\n');
    expect(user).not.toContain("gone-net");
    expect(of(events, "skip")).toEqual([]);
    expect(of(events, "cmd").map((e) => e.cmd)).toContainEqual({ op: "set_zone_type", id: "gov", type: "admin-net" });
    expect((await getLatestInfraState(ids.diagramId))!.state.groups.gov!.netType).toEqual({ key: "admin-net", source: "ai", confirmed: false });
  });

  test("망 지식 읽기 실패면 판정·프롬프트 블록 없이 지금처럼 끝난다", async () => {
    const { ids } = await govBase(AI_TYPES);
    const read = vi.spyOn(networkServer, "getNetworkKnowledge").mockRejectedValueOnce(new Error("db down"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const lines = [j({ op: "set_zone_type", id: "gov", type: "admin-net" }), j({ op: "update_node", id: "was", attrs: { ram: "16GB" } })];
      const qwen = fakeQwen(lines.join("\n"));
      const { events } = await turn(ids, "WAS 램 16GB", { qwen, clef: clef() });
      expect(read).toHaveBeenCalledWith(ids.userId);
      expect(err).toHaveBeenCalledWith("chat network knowledge failed", expect.any(Error));
      const user = qwen.calls[0]!.at(-1)!.content;
      expect(user).not.toContain("망 종류:");
      expect(user).not.toContain("망 짝 규칙:");
      expect(of(events, "skip").map((e) => e.reason)).toEqual(["건너뜀: 알 수 없는 망 종류(admin-net)"]);
      expect(events.at(-1)).toMatchObject({ t: "done", version: 2, status: "complete", changed: 1 });
      const st = (await getLatestInfraState(ids.diagramId))!.state;
      expect(st.nodes.was!.attrs.ram).toBe("16GB");
      expect(st.warnings?.some((w) => w.rule.startsWith("link_"))).toBe(false);
    } finally {
      read.mockRestore();
      err.mockRestore();
    }
  });

  test("link_expected 경고 문구는 Qwen 다듬기를 거치지 않는다", async () => {
    const { ids, state } = await govBase(AI_TYPES);
    const id = "link_expected:cloud--gov";
    // 지난 버전에 다른 문구가 저장돼 있어도 이어 쓰지 않는다.
    const stale = { id, rule: "link_expected" as const, nodeId: "was", level: "check" as const, text: "예전 문구", guide: "g" };
    await createVersion(ids.diagramId, { ...state, warnings: [stale] }, { source: "import" });
    const first = j({ op: "update_node", id: "was", attrs: { ram: "16GB" } });
    const rewrite = [j({ id, text: "다듬은 문구" }), j({ id: "spof:was", text: "다듬은 SPOF" })].join("\n");
    const calls: ChatMessage[][] = [];
    let n = 0;
    const a = fakeQwen(first);
    const b = fakeQwen(rewrite);
    const qwen: QwenClient = {
      streamCompletion(messages, o) {
        calls.push(messages);
        return (n++ === 0 ? a : b).streamCompletion(messages, o);
      },
    };
    const clefWithDecide = Object.assign(clef(), { decide: vi.fn(async () => null as never) });
    await turn(ids, "WAS 램 16GB", { qwen, clef: clefWithDecide });

    const st = (await getLatestInfraState(ids.diagramId))!.state;
    const knowledge = await networkServer.getNetworkKnowledge(ids.userId);
    const expected = evaluateRules(st, knowledge).find((w) => w.id === id)!;
    expect(expected.text).toContain("기관 규정과 방화벽 담당자에게 확인해 보세요.");
    expect(st.warnings!.find((w) => w.id === id)!.text).toBe(expected.text);
    // 문구 요청에도 link 경고는 들어가지 않는다.
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls.slice(1)) expect(JSON.stringify(c)).not.toContain(id);
  });
});

describe("turn save and log", () => {
  const j = (o: unknown) => JSON.stringify(o);
  const nodeLine = (id: string, kind = "was") => j({ op: "add_node", id, kind, label: id, parent: null });
  const flowLine = (id: string, edge: string, from: string) =>
    j({ op: "add_flow", id, name: "주문", origin: "user", steps: [{ edge, from, short: "주문 요청", text: "주문을 보낸다" }] });
  const draw = () => fakeClef({ intent: "structure_change", confidence: 0.9 });

  /** 노드 a·b 와 연결 e-a-b 가 있는 구성도(버전 1). */
  async function base() {
    const ids = await makeOwnedDiagram();
    const s = applyCommands(emptyState(), [
      { op: "add_node", id: "a", kind: "was", label: "a", parent: null },
      { op: "add_node", id: "b", kind: "was", label: "b", parent: null },
      { op: "add_edge", id: "e-a-b", from: "a", to: "b", edge_kind: "request" },
    ]).state;
    await createVersion(ids.diagramId, s, { source: "import" });
    return { ids, state: s };
  }

  /** Qwen 을 gate 로 멈춰 둔 사이 다른 쓰기(화면 입력 버전)를 끼워 넣고 차례를 마친다. */
  async function interleaved(ids: { userId: string; diagramId: string }, text: string, lines: string, inserted: DiagramState) {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    let thinking!: () => void;
    const started = new Promise<void>((r) => (thinking = r));
    const running = turn(ids, text, { qwen: fakeQwen(lines, { gate, once: true }), clef: draw() }, { onEvent: (e) => e.t === "status" && e.phase === "thinking" && thinking() });
    await started;
    await createVersion(ids.diagramId, inserted, { source: "form" });
    release();
    return running;
  }

  test("a complete draw turn writes one complete log row", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const { events } = await turn(ids, "IDC 이중화 그려줘", { qwen: fakeQwen(S2_LINES.join("\n")), clef: draw() });
    expect(events.at(-1)).toMatchObject({ t: "done", version: 2, status: "complete" });
    const rows = await logsOf(ids.userId);
    expect(rows).toHaveLength(1);
    const row = rows[0]!;
    expect(row).toMatchObject({
      kind: "chat",
      diagramId: ids.diagramId,
      status: "complete",
      route: "draw",
      version: 2,
      intent: "structure_change",
      clefIntent: "structure_change",
      clefWhy: "ok",
      applied: S2_CMDS,
      skipped: 0,
      retried: false,
      continuations: 0,
      nodes: Object.keys(s2.nodes).length,
      edges: Object.keys(s2.edges).length,
      error: null,
      rejectReason: null,
    });
    expect(row.applied).toBeGreaterThan(0);
    expect(row.clefConfidence).toBeCloseTo(0.9);
    for (const k of ["classifyMs", "modelMs", "checkMs", "saveMs", "totalMs"] as const) expect(row[k]).not.toBeNull();
    // 빈 건너뜀 개수는 넣지 않는다. 사용자 글은 어디에도 없다.
    expect(row.skipCounts).toBeNull();
    expect(JSON.stringify(row)).not.toContain("IDC 이중화");
  });

  test("busy turn logs busy", async () => {
    const ids = await makeOwnedDiagram();
    const held = await holdDiagramLock(ids.diagramId);
    try {
      const { result } = await turn(ids, "그려줘", { qwen: neverQwen, clef: fakeClef(null) });
      expect(result).toEqual({ status: "busy" });
    } finally {
      await held.release();
    }
    const rows = await logsOf(ids.userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "busy", route: "none", diagramId: ids.diagramId, version: null });
  });

  test("no qwen logs ai_unavailable", async () => {
    const ids = await makeOwnedDiagram();
    await turn(ids, "그려줘", { qwen: null, clef: draw() });
    const rows = await logsOf(ids.userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "ai_unavailable", route: "none", version: null });
  });

  test("stream error logs error; timeout logs timeout", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const a = await makeOwnedDiagram();
      const first = S2_LINES.slice(0, 3).join("\n") + "\n";
      await turn(a, "그려줘", { qwen: fakeQwen(first + S2_LINES.slice(3).join("\n"), { chunk: first.length, failAfter: first.length }), clef: fakeClef(null) });
      const [failed] = await logsOf(a.userId);
      expect(failed).toMatchObject({ status: "error", route: "draw", applied: 2, version: 1 });
      // 외부 호출 오류는 이름·상태 코드만 남긴다(상류가 되비춘 사용자 글이 섞이지 않게).
      expect(failed!.error).toMatch(/^(error \w+|http \d+|timeout|aborted)$/);
      expect(failed!.modelMs).not.toBeNull();

      const b = await makeOwnedDiagram();
      await turn(b, "그려줘", { qwen: fakeQwen("", { hang: true }), clef: fakeClef(null), turnTimeoutMs: 50 });
      const [timedOut] = await logsOf(b.userId);
      expect(timedOut).toMatchObject({ status: "timeout", route: "draw", version: null });
    } finally {
      err.mockRestore();
    }
  });

  test("someone else's diagram logs rejected without diagram_id", async () => {
    const a = await makeOwnedDiagram();
    const b = await makeOwnedDiagram();
    await expect(turn({ userId: b.userId, diagramId: a.diagramId }, "x", { qwen: neverQwen, clef: fakeClef(null) })).rejects.toBeInstanceOf(NotFoundError);
    const rows = await logsOf(b.userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "rejected", rejectReason: "not_found", diagramId: null, route: "none" });
  });

  test("assistant message failure rolls back the version", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const real = messagesModule.createMessage;
    const spy = vi.spyOn(messagesModule, "createMessage").mockImplementation(async (...a) => {
      if (a[1] === "assistant") throw new Error("message insert failed");
      return real(...a);
    });
    try {
      await expect(turn(ids, "WAS 하나", { qwen: fakeQwen(nodeLine("was-1")), clef: draw() })).rejects.toThrow("message insert failed");
    } finally {
      spy.mockRestore();
    }
    // 버전·응답 메시지 모두 남지 않는다(사용자 메시지는 차례 앞에서 따로 남긴다).
    expect(await versions(ids.diagramId)).toHaveLength(1);
    expect((await listMessages(ids.diagramId)).map((m) => m.role)).toEqual(["user"]);
    const rows = await logsOf(ids.userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "error", route: "draw", version: null, error: "Error: message insert failed" });
  });

  test("flow save SQL failure keeps version and message (savepoint)", async () => {
    const { ids } = await base();
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const spy = vi.spyOn(flowsModule, "applyFlowOps").mockImplementation(async (_d, _s, _o, _src, opts) => {
      await opts!.tx!.execute(sql`select 1/0`);
      throw new Error("unreachable");
    });
    let events: ChatEvent[];
    try {
      ({ events } = await turn(ids, "c 붙이고 주문 흐름", { qwen: fakeQwen([nodeLine("c"), flowLine("order", "e-a-b", "a")].join("\n")), clef: draw() }));
    } finally {
      spy.mockRestore();
      err.mockRestore();
    }
    expect(of(events, "skip").map((e) => e.reason)).toEqual(["건너뜀: 흐름을 저장하지 못했어요"]);
    expect(events.at(-1)).toMatchObject({ t: "done", version: 2, status: "complete", skipped: 1 });
    expect(await versions(ids.diagramId)).toHaveLength(2);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[1]!.meta).toMatchObject({ version: 2, skipped: 1 });
    expect(await listFlows(ids.userId, ids.diagramId)).toEqual([]);
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ status: "complete", version: 2, flowsSaved: 0, skipped: 1, skipCounts: { "flow db": 1 } });
  });

  test("stale structure turn saves only the notice", async () => {
    const ids = await makeOwnedDiagram();
    await createVersion(ids.diagramId, emptyState(), { source: "import" });
    const inserted = applyCommands(emptyState(), [{ op: "add_node", id: "form-1", kind: "web_server", label: "폼", parent: null }]).state;
    const { events, result } = await interleaved(ids, "WAS 하나 그려줘", nodeLine("was-1"), inserted);
    expect(result).toEqual({ status: "ok" });

    // 끼워 넣은 버전이 최신으로 남고, 차례의 구성은 저장되지 않는다.
    const vs = await versions(ids.diagramId);
    expect(vs.map((v) => [v.number, v.source])).toEqual([
      [1, "import"],
      [2, "form"],
    ]);
    expect(Object.keys((await getLatestInfraState(ids.diagramId))!.state.nodes)).toEqual(["form-1"]);

    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[1]).toMatchObject({ content: STALE_TURN_MESSAGE, meta: { status: "error", version: null, says: [STALE_TURN_MESSAGE], applied: 1, changed: 1 } });

    expect(of(events, "warnings")).toEqual([]);
    expect(events.slice(-2)).toEqual([
      { t: "error", message: STALE_TURN_MESSAGE },
      expect.objectContaining({ t: "done", version: null, status: "aborted", applied: 1, changed: 1, assistantMessageId: msgs[1]!.id }),
    ]);
    const rows = await logsOf(ids.userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "stale", route: "draw", version: null, applied: 1 });
    expect(rows[0]!.error).toMatch(/^StaleVersionError: /);
  });

  test("stale flow-only turn saves no flow", async () => {
    const { ids, state } = await base();
    const inserted = applyCommands(state, [{ op: "update_node", id: "a", label: "a2" }]).state;
    const { events } = await interleaved(ids, "주문 흐름 그려줘", flowLine("order", "e-a-b", "a"), inserted);

    expect(await listFlows(ids.userId, ids.diagramId)).toEqual([]);
    expect((await versions(ids.diagramId)).map((v) => v.source)).toEqual(["import", "form"]);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[1]).toMatchObject({ content: STALE_TURN_MESSAGE, meta: { status: "error", version: null } });
    expect(msgs[1]!.meta).not.toHaveProperty("flows");
    expect(events.slice(-2)).toEqual([
      { t: "error", message: STALE_TURN_MESSAGE },
      expect.objectContaining({ t: "done", version: null, status: "aborted" }),
    ]);
    expect(events.at(-1)).not.toHaveProperty("flows");
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ status: "stale", version: null, flowsSaved: 0 });
  });

  test("exposed fingerprints fill over turns", async () => {
    const ids = await makeOwnedDiagram();
    const s = emptyState();
    for (let i = 1; i <= 7; i++) s.nodes[`db-${i}`] = { id: `db-${i}`, kind: "db_rdb", label: `DB ${i}`, parent: null, attrs: {} };
    await createVersion(ids.diagramId, s, { source: "import" });
    const judge = () => Object.assign(fakeClef(null), { decide: vi.fn(async () => ({ q: { noul: 0.1 } }) as never) });
    const checks = async () => Object.keys((await getLatestInfraState(ids.diagramId))!.state.exposedChecks ?? {});

    const c1 = judge();
    await turn(ids, "웹 하나", { qwen: fakeQwen(nodeLine("web-1", "web_server"), { once: true }), clef: c1 });
    expect(c1.decide).toHaveBeenCalledTimes(5);
    expect(await checks()).toHaveLength(5);

    // 데이터 노드와 이어지지 않은 노드: 앞의 지문은 그대로라 남은 두 개만 판정한다.
    const c2 = judge();
    await turn(ids, "웹 하나 더", { qwen: fakeQwen(nodeLine("web-2", "web_server"), { once: true }), clef: c2 });
    expect(c2.decide).toHaveBeenCalledTimes(2);
    expect((await checks()).sort()).toEqual(["db-1", "db-2", "db-3", "db-4", "db-5", "db-6", "db-7"]);

    // 이름을 바꾼 노드만 다시 판정한다.
    const c3 = judge();
    await turn(ids, "이름 바꿔", { qwen: fakeQwen(j({ op: "update_node", id: "db-3", label: "원장 DB" }), { once: true }), clef: c3 });
    expect(c3.decide).toHaveBeenCalledTimes(1);

    const rows = await logsOf(ids.userId);
    expect(rows.map((r) => [r.exposedJudged, r.exposedFailed, r.exposedPending])).toEqual([
      [5, 0, 2],
      [2, 0, 0],
      [1, 0, 0],
    ]);
  });
});
