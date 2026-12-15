import { and, eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { diagramVersions, turnLogs } from "@/db/schema";
import type { TextKind } from "@/domain/diagramKinds";
import { checkMessage, type MermaidCheckFail } from "@/domain/mermaidCheck";
import type { ChatEvent } from "@/server/chat/events";
import { listMessages } from "@/server/chat/messages";
import { AI_UNAVAILABLE_MESSAGE, STALE_TURN_MESSAGE, TIMEOUT_MESSAGE } from "@/server/chat/pipeline";
import { retryMessage, TEXT_SAVED_FALLBACK } from "@/server/chat/textPrompt";
import { MAX_TEXT_RETRIES, runTextTurn, TEXT_FAILED_MESSAGE, TEXT_STALE_TURN_MESSAGE } from "@/server/chat/textTurn";
import type { ClefClient } from "@/server/llm/clef";
import type { ChatMessage, QwenClient } from "@/server/llm/qwen";
import { validateMermaid } from "@/server/mermaid/validate";
import { createDiagram, createProject } from "@/server/projects";
import { createVersion, getLatestText, listVersions } from "@/server/versions";

import { makeOwnedDiagram } from "./helpers";

const SEQ = "sequenceDiagram\n U->>S: 주문";
const SEQ_BAD = "sequenceDiagram\n U->>";
const fenced = (prose: string, block: string) => `${prose}\n\`\`\`mermaid\n${block}\n\`\`\``;

function abortError() {
  return new DOMException("The operation was aborted.", "AbortError");
}

type Answer = string | { text: string; finishReason?: string };

/**
 * 미리 정한 답을 차례로 돌려주는 가짜 Qwen. 답을 다 쓰면 던진다(더 부르면 안 된다).
 * before 는 n 번째 호출이 글을 흘리기 전에 부른다. hang 이면 신호가 끊길 때까지 기다린다.
 */
function scriptedQwen(
  answers: Answer[],
  opts: { chunk?: number; before?: (n: number) => Promise<void>; hang?: boolean } = {},
): QwenClient & { calls: ChatMessage[][] } {
  const calls: ChatMessage[][] = [];
  return {
    calls,
    async streamCompletion(messages, { signal, onDelta }) {
      calls.push(messages);
      const n = calls.length;
      const a = answers[n - 1];
      if (a === undefined) throw new Error(`unexpected qwen call #${n}`);
      const { text, finishReason = "stop" } = typeof a === "string" ? { text: a } : a;
      if (opts.before) await opts.before(n);
      if (opts.hang) {
        if (signal.aborted) throw abortError();
        await new Promise((_r, reject) => signal.addEventListener("abort", () => reject(abortError()), { once: true }));
      }
      const size = opts.chunk ?? 5;
      for (let i = 0; i < text.length; i += size) {
        if (signal.aborted) throw abortError();
        onDelta(text.slice(i, i + size));
        await new Promise((r) => setImmediate(r));
      }
      if (signal.aborted) throw abortError();
      return { text, finishReason };
    },
  };
}

/** 학습 중이 아닌 글 차례는 Clef 를 부르지 않는다. */
const unusedClef: ClefClient = {
  async decide() {
    throw new Error("clef must not be called");
  },
  async classifyIntent() {
    throw new Error("clef must not be called");
  },
};

async function makeText(kind: TextKind) {
  const { userId } = await makeOwnedDiagram();
  const p = await createProject(userId, "text-turn-p");
  const d = await createDiagram(userId, p.id, "글", kind);
  return { userId, diagramId: d.id, kind };
}

async function turn(
  ids: { userId: string; diagramId: string; kind: TextKind },
  text: string,
  qwen: QwenClient | null,
  opts: { signal?: AbortSignal; onEvent?: (e: ChatEvent) => void; turnTimeoutMs?: number; session?: { id: string } | "new" } = {},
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
    { qwen, clef: unusedClef, ...(opts.turnTimeoutMs !== undefined ? { turnTimeoutMs: opts.turnTimeoutMs } : {}) },
  );
  return { events, result };
}

const of = <T extends ChatEvent["t"]>(events: ChatEvent[], t: T) =>
  events.filter((e): e is Extract<ChatEvent, { t: T }> => e.t === t);
const answerText = (events: ChatEvent[]) => of(events, "answer").map((e) => e.delta).join("");
const textDone = (events: ChatEvent[]) => {
  const last = events.at(-1);
  if (last?.t !== "text_done") throw new Error(`last event is ${last?.t}`);
  return last;
};
const logsOf = (userId: string) => db.select().from(turnLogs).where(eq(turnLogs.userId, userId)).orderBy(turnLogs.createdAt);

/** 흘린 답 글에 블록이 새지 않았는지. */
function expectNoBlockLeak(events: ChatEvent[]) {
  const shown = answerText(events);
  expect(shown).not.toContain("```");
  expect(shown).not.toMatch(/sequenceDiagram|erDiagram|->>/);
}

async function failOf(kind: TextKind, text: string): Promise<MermaidCheckFail> {
  const r = await validateMermaid(kind, text);
  if (r.ok) throw new Error("expected a failing text");
  return r;
}

describe("runTextTurn", () => {
  test("(a) 통과하면 블록은 흘리지 않고 새 버전을 assistant 메시지에 묶어 저장한다", async () => {
    const ids = await makeText("sequence");
    const qwen = scriptedQwen([fenced("주문을 넣었어요.", SEQ)]);
    const { events, result } = await turn(ids, "주문 단계를 넣어 줘", qwen);

    expect(result).toEqual({ status: "ok" });
    expect(events.filter((e) => e.t !== "status").map((e) => e.t)).toEqual([
      "start",
      ...of(events, "answer").map(() => "answer"),
      "text_done",
    ]);
    expect(answerText(events).trim()).toBe("주문을 넣었어요.");
    expectNoBlockLeak(events);
    expect(of(events, "status")).toEqual([
      { t: "status", phase: "thinking" },
      { t: "status", phase: "drawing" },
      { t: "status", phase: "checking" },
    ]);

    const done = textDone(events);
    expect(done).toEqual({ t: "text_done", version: 2, status: "complete", text: SEQ, assistantMessageId: expect.any(String) });

    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[0]).toMatchObject({ id: of(events, "start")[0]!.messageId, content: "주문 단계를 넣어 줘" });
    expect(msgs[1]).toMatchObject({ id: done.assistantMessageId, content: "주문을 넣었어요.", meta: { version: 2, status: "complete" } });

    const vs = await listVersions(ids.diagramId);
    expect(vs[0]).toMatchObject({ number: 2, source: "ai", status: "complete", summary: "2줄 추가" });
    const [v2] = await db
      .select({ messageId: diagramVersions.messageId })
      .from(diagramVersions)
      .where(and(eq(diagramVersions.diagramId, ids.diagramId), eq(diagramVersions.number, 2)));
    expect(v2!.messageId).toBe(done.assistantMessageId);
    expect(await getLatestText(ids.diagramId)).toEqual({ number: 2, text: SEQ });
  });

  test("지금 글과 같으면 버전을 만들지 않고, 설명 없이 블록만 오면 대신 문구를 남긴다", async () => {
    const ids = await makeText("sequence");
    await turn(ids, "그려 줘", scriptedQwen([fenced("그렸어요.", SEQ)]));

    const same = await turn(ids, "다시", scriptedQwen([fenced("그대로예요.", SEQ)]));
    expect(textDone(same.events)).toEqual({ t: "text_done", version: null, status: "complete", assistantMessageId: expect.any(String) });
    expect((await listVersions(ids.diagramId)).length).toBe(2);

    const bare = await turn(ids, "하나 더", scriptedQwen([`\`\`\`mermaid\n${SEQ}\n S->>U: 확인\n\`\`\``]));
    expect(textDone(bare.events)).toMatchObject({ version: 3, status: "complete" });
    expect(answerText(bare.events)).toBe(TEXT_SAVED_FALLBACK);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs.at(-1)).toMatchObject({ content: TEXT_SAVED_FALLBACK, meta: { version: 3, status: "complete" } });
  });

  test("(b) 블록이 없으면 답만 저장하고 버전은 그대로", async () => {
    const ids = await makeText("sequence");
    const { events } = await turn(ids, "이건 뭐야?", scriptedQwen(["주문 흐름을 그리는 다이어그램이에요."]));
    expect(textDone(events)).toEqual({ t: "text_done", version: null, status: "complete", assistantMessageId: expect.any(String) });
    expect(answerText(events)).toBe("주문 흐름을 그리는 다이어그램이에요.");
    expect(of(events, "status").map((e) => e.phase)).toEqual(["thinking"]);
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({ content: "주문 흐름을 그리는 다이어그램이에요.", meta: { version: null, status: "complete" } });
  });

  test("(c) 첫 답이 틀리면 오류를 돌려주고 다시 쓰게 해, 맞으면 저장한다", async () => {
    const ids = await makeText("sequence");
    const first = fenced("주문을 넣었어요.", SEQ_BAD);
    const qwen = scriptedQwen([first, fenced("고쳤어요.", SEQ)]);
    const { events } = await turn(ids, "주문 넣어 줘", qwen);

    expect(qwen.calls).toHaveLength(2);
    const fail = await failOf("sequence", SEQ_BAD);
    // 앞선 답은 블록까지 원문 그대로 assistant 글로, 그 뒤에 다시 쓰라는 글
    expect(qwen.calls[1]!.slice(0, qwen.calls[0]!.length)).toEqual(qwen.calls[0]);
    expect(qwen.calls[1]!.at(-2)).toEqual({ role: "assistant", content: first });
    expect(qwen.calls[1]!.at(-1)).toEqual(retryMessage(fail, "sequence"));

    expect(of(events, "status")).toEqual([
      { t: "status", phase: "thinking" },
      { t: "status", phase: "drawing" },
      { t: "status", phase: "checking" },
      { t: "status", phase: "drawing", retry: true },
      { t: "status", phase: "checking" },
    ]);
    // 다시 쓴 답의 글은 흘리지 않는다
    expect(answerText(events).trim()).toBe("주문을 넣었어요.");
    expectNoBlockLeak(events);
    expect(textDone(events)).toMatchObject({ version: 2, status: "complete", text: SEQ });
    expect(await getLatestText(ids.diagramId)).toEqual({ number: 2, text: SEQ });
    expect((await listMessages(ids.diagramId))[1]).toMatchObject({ content: "주문을 넣었어요.", meta: { version: 2, status: "complete" } });
  });

  test("(d) 세 번 다 틀리면 버전 없이 마지막 초안과 오류를 남긴다", async () => {
    const ids = await makeText("sequence");
    const third = "sequenceDiagram\n A->>";
    const qwen = scriptedQwen([fenced("주문을 넣었어요.", SEQ_BAD), fenced("고쳤어요.", "sequenceDiagram\n S->>"), fenced("다시 고쳤어요.", third)]);
    const { events } = await turn(ids, "주문 넣어 줘", qwen);

    expect(qwen.calls).toHaveLength(1 + MAX_TEXT_RETRIES);
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    const fail = await failOf("sequence", third);
    const draftError = { ...(fail.reason === "syntax" && fail.line ? { line: fail.line } : {}), message: checkMessage(fail, "sequence") };
    const done = textDone(events);
    expect(done).toEqual({ t: "text_done", version: null, status: "failed", draft: third, draftError, assistantMessageId: expect.any(String) });
    expectNoBlockLeak(events);
    expect(answerText(events).trim()).toBe(`주문을 넣었어요.\n${TEXT_FAILED_MESSAGE}`);

    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.id).toBe(done.assistantMessageId);
    expect(msgs[1]!.content).toBe(`주문을 넣었어요.\n${TEXT_FAILED_MESSAGE}`);
    expect(msgs[1]!.content.endsWith(TEXT_FAILED_MESSAGE)).toBe(true);
    expect(msgs[1]!.meta).toMatchObject({ version: null, status: "error", draft: third, draftError });
  });

  test("(e) 출력 한도로 닫히지 않은 블록은 검사 없이 실패로 보고 다시 쓰게 한다", async () => {
    const ids = await makeText("sequence");
    const cut = (prose: string, block: string) => ({ text: `${prose}\n\`\`\`mermaid\n${block}\n`, finishReason: "length" });
    const qwen = scriptedQwen([cut("넣었어요.", SEQ), cut("다시요.", SEQ), cut("또요.", "sequenceDiagram\n U->>S: 끊김")]);
    const { events } = await turn(ids, "주문 넣어 줘", qwen);

    expect(qwen.calls).toHaveLength(3);
    expect(qwen.calls[1]!.at(-1)!.role).toBe("user");
    expect(qwen.calls[1]!.at(-1)!.content).toContain("검사를 통과하지 못했어요");
    // 모델에게 주는 사유는 그대로(블록이 닫히지 않음), 사용자에게 보이는 초안 오류는 원인에 맞는 문구.
    expect(qwen.calls[1]!.at(-1)!.content).toContain("```mermaid 블록이 ``` 로 닫히지 않았어요(글이 끊겼어요)");
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    const done = textDone(events);
    expect(done).toMatchObject({ version: null, status: "failed", draft: "sequenceDiagram\n U->>S: 끊김", draftError: { message: "글이 끝까지 오지 않았어요." } });
    expect((done as { draftError?: unknown }).draftError).toEqual({ message: "글이 끝까지 오지 않았어요." }); // 줄 번호 없음
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]).toMatchObject({
      content: `넣었어요.\n${TEXT_FAILED_MESSAGE}`,
      meta: { status: "error", version: null, draft: "sequenceDiagram\n U->>S: 끊김", draftError: { message: "글이 끝까지 오지 않았어요." } },
    });
  });

  test("빈 블록과 여는 줄만 있고 끝난 답도 실패로 보고 빈 글을 저장하지 않는다", async () => {
    const ids = await makeText("sequence");
    await turn(ids, "그려 줘", scriptedQwen([fenced("그렸어요.", SEQ)]));

    const empty = "비웠어요.\n```mermaid\n   \n```";
    const q1 = scriptedQwen([empty, empty, empty]);
    const r1 = await turn(ids, "비워 줘", q1);
    expect(textDone(r1.events)).toMatchObject({ version: null, status: "failed", draftError: { message: "그림 글이 비어 있었어요." } });
    expect(q1.calls[1]!.at(-1)!.content).toContain("```mermaid 블록이 비어 있어요");

    const open = "비웠어요.\n```mermaid";
    const q2 = scriptedQwen([open, open, open]);
    const r2 = await turn(ids, "비워 줘", q2);
    expect(q2.calls).toHaveLength(3);
    expect(textDone(r2.events)).toMatchObject({ version: null, status: "failed", draftError: { message: "글이 끝까지 오지 않았어요." } });
    expectNoBlockLeak(r2.events);
    expect(answerText(r2.events).trim()).toBe(`비웠어요.\n${TEXT_FAILED_MESSAGE}`);

    expect(await getLatestText(ids.diagramId)).toEqual({ number: 2, text: SEQ });
  });

  test("(f) 다른 종류의 글은 다시 쓰기 대상이고 끝까지 오면 실패", async () => {
    const ids = await makeText("er");
    const qwen = scriptedQwen([fenced("그렸어요.", SEQ), fenced("다시요.", SEQ), fenced("또요.", SEQ)]);
    const { events } = await turn(ids, "주문 순서 그려 줘", qwen);

    expect(qwen.calls).toHaveLength(3);
    expect(qwen.calls[1]!.at(-1)).toEqual(retryMessage(await failOf("er", SEQ), "er"));
    expect(textDone(events)).toMatchObject({
      version: null,
      status: "failed",
      draft: SEQ,
      draftError: { message: "이 다이어그램은 ER이에요. 다른 종류는 새로 만들어 주세요." },
    });
    expect((await listVersions(ids.diagramId)).length).toBe(1);
  });

  test("(g) AI 가 없으면 인프라와 같은 문구로 끝내고 버전은 그대로", async () => {
    const ids = await makeText("sequence");
    const { events } = await turn(ids, "그려 줘", null);
    expect(events.map((e) => e.t)).toEqual(["start", "error", "text_done"]);
    expect(of(events, "error")[0]!.message).toBe(AI_UNAVAILABLE_MESSAGE);
    expect(textDone(events)).toMatchObject({ version: null, assistantMessageId: "" });
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    expect((await listMessages(ids.diagramId)).map((m) => m.role)).toEqual(["user"]);
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ kind: "chat", route: "none", status: "ai_unavailable" });
  });

  test("(h) 차례 도중 다른 쓰기가 끼어들면 이번 저장은 버리고 안내만 남긴다", async () => {
    const ids = await makeText("sequence");
    const other = "sequenceDiagram\n A->>B: 직접 고침";
    // 직접 수정(saveDiagramText)은 같은 구성도 잠금을 기다리다 바쁨으로 끝나므로, 잠금을 거치지 않고 버전을 바로 넣어 끼어든다.
    const qwen = scriptedQwen([fenced("넣었어요.", SEQ)], {
      before: async () => {
        await createVersion(ids.diagramId, { format: "mermaid", text: other }, { source: "form" });
      },
    });
    const { events, result } = await turn(ids, "주문 넣어 줘", qwen);

    expect(result).toEqual({ status: "ok" });
    const vs = await listVersions(ids.diagramId);
    expect(vs.map((v) => [v.number, v.source])).toEqual([
      [2, "form"],
      [1, "import"],
    ]);
    expect(await getLatestText(ids.diagramId)).toEqual({ number: 2, text: other });
    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    // 글 차례는 「다이어그램」 문구, 인프라 차례 문구(STALE_TURN_MESSAGE)는 그대로다.
    expect(TEXT_STALE_TURN_MESSAGE).toBe("다른 곳에서 다이어그램이 바뀌어 이번 변경을 저장하지 못했어요. 바뀐 다이어그램을 보고 다시 보내 주세요.");
    expect(STALE_TURN_MESSAGE).toBe("다른 곳에서 구성도가 바뀌어 이번 변경을 저장하지 못했어요. 바뀐 구성도를 보고 다시 보내 주세요.");
    expect(msgs[1]).toMatchObject({ content: TEXT_STALE_TURN_MESSAGE, meta: { version: null, status: "error" } });
    expect(events.slice(-2)).toEqual([
      { t: "error", message: TEXT_STALE_TURN_MESSAGE },
      { t: "text_done", version: null, status: "aborted", assistantMessageId: msgs[1]!.id },
    ]);
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "text", status: "stale", version: null });
    expect(row!.error).toMatch(/^StaleVersionError: /);
  });

  test("(i) 차례 기록에 route text 한 줄과 걸린 시간이 남는다", async () => {
    const ids = await makeText("sequence");
    await turn(ids, "주문 넣어 줘", scriptedQwen([fenced("넣었어요.", SEQ_BAD), fenced("고쳤어요.", SEQ)]));
    const rows = await logsOf(ids.userId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "chat", diagramId: ids.diagramId, route: "text", status: "complete", version: 2, retried: true });
    expect(rows[0]!.modelMs).toEqual(expect.any(Number));
    expect(rows[0]!.checkMs).toEqual(expect.any(Number));
    expect(rows[0]!.saveMs).toEqual(expect.any(Number));
    expect(rows[0]!.error).toBeNull();
  });

  test("끝까지 실패한 차례는 기록에 error 와 검사 사유만 남긴다", async () => {
    const ids = await makeText("er");
    await turn(ids, "그려 줘", scriptedQwen([fenced("a", SEQ), fenced("b", SEQ), fenced("c", SEQ)]));
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "text", status: "error", version: null, retried: true, error: "check failed: kind" });
  });

  test("중단되면 버전 없이 흘린 글까지만 aborted 로 저장한다", async () => {
    const ids = await makeText("sequence");
    const ctrl = new AbortController();
    let n = 0;
    const { events } = await turn(ids, "주문 넣어 줘", scriptedQwen([fenced("주문 단계를 넣고 확인 응답도 붙였어요.", SEQ)], { chunk: 3 }), {
      signal: ctrl.signal,
      onEvent: (e) => {
        if (e.t === "answer" && ++n === 2) ctrl.abort();
      },
    });
    expect(of(events, "error")).toEqual([]);
    const done = textDone(events);
    expect(done).toMatchObject({ version: null, status: "aborted" });
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    const msgs = await listMessages(ids.diagramId);
    expect(msgs.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(msgs[1]).toMatchObject({ id: done.assistantMessageId, content: answerText(events).trim(), meta: { version: null, status: "aborted" } });
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "text", status: "aborted", version: null });
  });

  test("블록을 쓰는 중에 끊겨도 버전은 생기지 않는다", async () => {
    const ids = await makeText("sequence");
    const ctrl = new AbortController();
    const { events } = await turn(ids, "주문 넣어 줘", scriptedQwen([fenced("넣었어요.", `${SEQ}\n S->>U: 확인\n S->>U: 끝`)], { chunk: 4 }), {
      signal: ctrl.signal,
      onEvent: (e) => {
        if (e.t === "status" && e.phase === "drawing") ctrl.abort();
      },
    });
    expect(textDone(events)).toMatchObject({ version: null, status: "aborted" });
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    expect((await listMessages(ids.diagramId))[1]).toMatchObject({ content: "넣었어요.", meta: { status: "aborted", version: null } });
  });

  test("시간 초과면 안내를 보내고 기록은 timeout", async () => {
    const ids = await makeText("sequence");
    const { events } = await turn(ids, "주문 넣어 줘", scriptedQwen([fenced("x", SEQ)], { hang: true }), { turnTimeoutMs: 50 });
    expect(of(events, "error")).toEqual([{ t: "error", message: TIMEOUT_MESSAGE }]);
    expect(textDone(events)).toMatchObject({ version: null, status: "aborted" });
    expect((await listVersions(ids.diagramId)).length).toBe(1);
    expect((await listMessages(ids.diagramId)).map((m) => [m.role, m.meta.status])).toEqual([
      ["user", undefined],
      ["assistant", "aborted"],
    ]);
    const [row] = await logsOf(ids.userId);
    expect(row).toMatchObject({ route: "text", status: "timeout" });
  });

  test("20,000자를 넘는 실패 초안도 잘라서 메타에 저장한다", async () => {
    const ids = await makeText("sequence");
    const huge = `sequenceDiagram\n${" A->>B: x\n".repeat(2600)}`.trimEnd();
    expect(huge.length).toBeGreaterThan(20_000);
    const qwen = scriptedQwen([fenced("길어요.", huge), fenced("길어요.", huge), fenced("길어요.", huge)], { chunk: 4000 });
    const { events } = await turn(ids, "많이 그려 줘", qwen);
    const done = textDone(events);
    expect(done).toMatchObject({ status: "failed", draftError: { message: "글이 너무 길어요(최대 20,000자)." } });
    expect(done.draft).toBe(huge.slice(0, 20_000));
    const msgs = await listMessages(ids.diagramId);
    expect(msgs[1]!.meta.draft).toBe(huge.slice(0, 20_000));
    expect(msgs[1]!.meta.status).toBe("error");
  });

  test("세션 대화는 그 줄기 기록을 모델에 보내고 메시지를 그 세션에 쌓는다", async () => {
    const ids = await makeText("sequence");
    const first = await turn(ids, "주문 넣어 줘", scriptedQwen([fenced("넣었어요.", SEQ)]), { session: "new" });
    const session = of(first.events, "session")[0]!.session;
    expect(first.events[0]!.t).toBe("session");

    const qwen = scriptedQwen(["두 단계예요."]);
    await turn(ids, "몇 단계야?", qwen, { session: { id: session.id } });
    const sent = qwen.calls[0]!;
    expect(sent[0]!.role).toBe("system");
    expect(sent[0]!.content).toContain(SEQ);
    expect(sent.slice(1)).toEqual([
      { role: "user", content: "주문 넣어 줘" },
      { role: "assistant", content: "넣었어요." },
      { role: "user", content: "몇 단계야?" },
    ]);
    expect((await listMessages(ids.diagramId, 100, session.id)).map((m) => m.content)).toEqual(["주문 넣어 줘", "넣었어요.", "몇 단계야?", "두 단계예요."]);
    expect(await listMessages(ids.diagramId)).toEqual([]);
  });
});
