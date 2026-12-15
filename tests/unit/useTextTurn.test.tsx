import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { BUSY_MESSAGE } from "@/server/chat/busy";
import type { ChatEvent, MessageMeta } from "@/server/chat/events";
import { textMessagesToLines } from "@/ui/chat/lines";
import { useTextTurn } from "@/ui/textDiagram/useTextTurn";

const enc = new TextEncoder();
const nd = (evs: ChatEvent[]) => evs.map((e) => JSON.stringify(e) + "\n").join("");

function streamOf(chunks: string[], signal?: AbortSignal, hang = false): Response {
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (const ch of chunks) c.enqueue(enc.encode(ch));
      if (hang) signal?.addEventListener("abort", () => c.error(new DOMException("aborted", "AbortError")));
      else c.close();
    },
  });
  return new Response(body, { status: 200 });
}

const FAILED = "문법이 맞지 않아 그리지 못했어요.";
const FALLBACK = "그림을 바꿨어요.";
const TEXT = "sequenceDiagram\n  A->>B: 안녕";

function setup() {
  const onSaved = vi.fn();
  const onDraft = vi.fn();
  const hook = renderHook(() => useTextTurn("d1", { onSaved, onDraft }));
  return { ...hook, onSaved, onDraft };
}

afterEach(() => vi.unstubAllGlobals());

test("[start, answer×2, text_done{version:2,text}] → 답 글 한 줄과 onSaved(2, text)", async () => {
  const fetchMock = vi.fn(async () =>
    streamOf([
      nd([
        { t: "start", messageId: "u", intent: null },
        { t: "status", phase: "thinking" },
        { t: "answer", delta: "A 와 B 가 " },
        { t: "answer", delta: "인사해요." },
        { t: "status", phase: "drawing" },
        { t: "status", phase: "checking" },
        { t: "text_done", version: 2, status: "complete", text: TEXT, assistantMessageId: "m" },
      ]),
    ]),
  );
  vi.stubGlobal("fetch", fetchMock);
  const h = setup();
  await act(() => h.result.current.send("인사하는 그림"));
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/diagrams/d1/chat");
  expect(JSON.parse(String(init.body))).toEqual({ text: "인사하는 그림" });
  expect(h.result.current.lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "인사하는 그림"],
    ["assistant", "A 와 B 가 인사해요."],
  ]);
  expect(h.onSaved).toHaveBeenCalledWith(2, TEXT);
  expect(h.onDraft).not.toHaveBeenCalled();
  expect(h.result.current.busy).toBe(false);
});

test("차례 중에는 진행 카드가 글 차례 단계(그리는 중)를 보이고, 끝나면 치운다", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      const body = new ReadableStream<Uint8Array>({
        async start(c) {
          c.enqueue(enc.encode(nd([{ t: "start", messageId: "u", intent: null }, { t: "status", phase: "drawing" }])));
          await gate;
          c.enqueue(enc.encode(nd([{ t: "text_done", version: null, status: "complete", assistantMessageId: "m" }])));
          c.close();
        },
      });
      return new Response(body, { status: 200 });
    }),
  );
  const h = setup();
  let p!: Promise<void>;
  act(() => {
    p = h.result.current.send("그려 줘");
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  const card = h.result.current.lines.find((l) => l.kind === "card")?.card;
  expect(card).toMatchObject({ mode: "text", step: "drawing" });
  expect(h.result.current.busy).toBe(true);
  release();
  await act(() => p);
  expect(h.result.current.lines.some((l) => l.kind === "card")).toBe(false);
});

test("text_done{status:failed, draft, draftError} → onDraft, 그 답 줄에 초안(코드 탭에서 열기)이 실린다", async () => {
  const draftError = { line: 2, message: "2번째 줄에서 문법이 맞지 않아요." };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      streamOf([
        nd([
          { t: "start", messageId: "u", intent: null },
          { t: "answer", delta: "그려 볼게요." },
          { t: "status", phase: "drawing" },
          { t: "status", phase: "drawing", retry: true },
          { t: "answer", delta: `\n${FAILED}` },
          { t: "text_done", version: null, status: "failed", draft: "sequenceDiagram\n  A-->>>", draftError, assistantMessageId: "m" },
        ]),
      ]),
    ),
  );
  const h = setup();
  await act(() => h.result.current.send("그려 줘"));
  expect(h.onDraft).toHaveBeenCalledWith("sequenceDiagram\n  A-->>>", draftError);
  expect(h.onSaved).not.toHaveBeenCalled();
  const answer = h.result.current.lines.find((l) => l.kind === "assistant")!;
  expect(answer.meta?.draft).toBe("sequenceDiagram\n  A-->>>");
  expect(answer.meta?.draftError).toEqual(draftError);
  // 서버가 흘린 실패 문구를 화면이 다시 붙이지 않는다.
  const all = h.result.current.lines.map((l) => l.text).join("\n");
  expect(all.split(FAILED)).toHaveLength(2);
});

test("설명 없이 저장된 차례: 서버가 흘린 대신 문구가 한 번만 보인다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      streamOf([
        nd([
          { t: "start", messageId: "u", intent: null },
          { t: "status", phase: "drawing" },
          { t: "answer", delta: FALLBACK },
          { t: "text_done", version: 3, status: "complete", text: TEXT, assistantMessageId: "m" },
        ]),
      ]),
    ),
  );
  const h = setup();
  await act(() => h.result.current.send("그려 줘"));
  const all = h.result.current.lines.map((l) => l.text).join("\n");
  expect(all.split(FALLBACK)).toHaveLength(2);
  expect(h.onSaved).toHaveBeenCalledWith(3, TEXT);
});

test("409 → 바쁨 문구 줄", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: BUSY_MESSAGE }, { status: 409 })));
  const h = setup();
  await act(() => h.result.current.send("그려 줘"));
  expect(h.result.current.lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "그려 줘"],
    ["error", BUSY_MESSAGE],
  ]);
  expect(h.result.current.busy).toBe(false);
});

test("오류 이벤트는 오류 줄로 남는다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      streamOf([nd([{ t: "start", messageId: "u", intent: null }, { t: "error", message: "AI 오류" }, { t: "text_done", version: null, status: "aborted", assistantMessageId: "m" }])]),
    ),
  );
  const h = setup();
  await act(() => h.result.current.send("그려 줘"));
  expect(h.result.current.lines.filter((l) => l.kind === "error").map((l) => l.text)).toEqual(["AI 오류"]);
});

test("stop 하면 중단 안내가 남는다", async () => {
  vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => streamOf([nd([{ t: "start", messageId: "u", intent: null }])], init.signal ?? undefined, true)));
  const h = setup();
  let p!: Promise<void>;
  act(() => {
    p = h.result.current.send("그려 줘");
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  act(() => h.result.current.stop());
  await act(() => p);
  expect(h.result.current.lines.at(-1)).toMatchObject({ kind: "system", text: "중단했어요." });
  expect(h.result.current.busy).toBe(false);
});

test("stop 으로 text_done 없이 끝나면 onInterrupted 를 부른다", async () => {
  vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => streamOf([nd([{ t: "start", messageId: "u", intent: null }])], init.signal ?? undefined, true)));
  const onInterrupted = vi.fn();
  const h = renderHook(() => useTextTurn("d1", { onSaved: vi.fn(), onDraft: vi.fn(), onInterrupted }));
  let p!: Promise<void>;
  act(() => {
    p = h.result.current.send("그려 줘");
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  expect(onInterrupted).not.toHaveBeenCalled();
  act(() => h.result.current.stop());
  await act(() => p);
  expect(onInterrupted).toHaveBeenCalledTimes(1);
});

test("text_done 까지 받은 차례와 요청 전에 거절된 차례는 onInterrupted 를 부르지 않는다", async () => {
  const onInterrupted = vi.fn();
  const h = renderHook(() => useTextTurn("d1", { onSaved: vi.fn(), onDraft: vi.fn(), onInterrupted }));
  vi.stubGlobal("fetch", vi.fn(async () => streamOf([nd([{ t: "start", messageId: "u", intent: null }, { t: "text_done", version: null, status: "complete", assistantMessageId: "m" }])])));
  await act(() => h.result.current.send("그려 줘"));
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "바빠요" }), { status: 409 })));
  await act(() => h.result.current.send("또 그려 줘"));
  expect(onInterrupted).not.toHaveBeenCalled();
});

test("세션 차례: 새 세션은 newSession 으로 보내고 session 이벤트를 넘긴다", async () => {
  const fetchMock = vi.fn(async () =>
    streamOf([
      nd([
        { t: "session", session: { id: "s1", kind: "diagram", nodeId: null, nodeLabel: null, title: "그려 줘", updatedAt: "2026-12-11T00:00:00.000Z" } },
        { t: "start", messageId: "u", intent: null },
        { t: "answer", delta: "네" },
        { t: "text_done", version: null, status: "complete", assistantMessageId: "m" },
      ]),
    ]),
  );
  vi.stubGlobal("fetch", fetchMock);
  const sessionLines: Record<string, { kind: string; text: string }[]> = {};
  // useSessions.upsert 처럼 새 세션 줄을 서버가 준 id 로 옮긴다.
  const onSession = vi.fn((s: { id: string }) => {
    sessionLines[s.id] = sessionLines.new ?? [];
    delete sessionLines.new;
  });
  const onSessionLines = vi.fn((key: string, fn: (ls: never[]) => { kind: string; text: string }[]) => {
    sessionLines[key] = fn((sessionLines[key] ?? []) as never[]);
  });
  const h = renderHook(() => useTextTurn("d1", { onSaved: vi.fn(), onDraft: vi.fn(), onSession, onSessionLines: onSessionLines as never }));
  await act(() => h.result.current.send("그려 줘", { sessionId: null }));
  const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(JSON.parse(String(init.body))).toEqual({ text: "그려 줘", newSession: true });
  expect(onSession).toHaveBeenCalledWith(expect.objectContaining({ id: "s1" }));
  expect(h.result.current.lines).toEqual([]);
  expect(Object.values(sessionLines).flat().map((l) => l.kind)).toEqual(["user", "assistant"]);
});

test("textMessagesToLines: 글 차례 메시지는 카드·요약 없이 답 글만, 실패한 답은 초안을 싣는다", () => {
  const row = (id: string, role: "user" | "assistant" | "system", content: string, meta: MessageMeta = {}) => ({ id, role, content, meta, createdAt: new Date(0) });
  const draftError = { line: 2, message: "2번째 줄에서 문법이 맞지 않아요." };
  const lines = textMessagesToLines([
    row("u1", "user", "그려 줘"),
    row("a1", "assistant", `설명\n${FAILED}`, { version: null, status: "error", draft: "bad", draftError }),
    row("u2", "user", "다시"),
    row("a2", "assistant", FALLBACK, { version: 3, status: "complete" }),
    row("s1", "system", "2번 버전으로 되돌렸어요"),
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "그려 줘"],
    ["assistant", `설명\n${FAILED}`],
    ["user", "다시"],
    ["assistant", FALLBACK],
    ["system", "2번 버전으로 되돌렸어요"],
  ]);
  expect(lines[1]!.meta).toMatchObject({ draft: "bad", draftError });
  expect(lines[1]!.turn).toBe("a1");
});

test("학습 차례: say 는 답 글 줄이 되고 guide 이벤트는 onGuide 로 간다", async () => {
  const view = { guideId: "shop", title: "쇼핑몰", stage: "sequence", stageTitle: "시퀀스", env: null, envChoices: [], step: 1, total: 4, status: "active", current: null };
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      streamOf([
        nd([
          { t: "start", messageId: "u", intent: null },
          { t: "say", text: "주문 흐름을 그렸어요." },
          { t: "guide", view },
          { t: "text_done", version: 2, status: "complete", text: TEXT, assistantMessageId: "m" },
        ] as ChatEvent[]),
      ]),
    ),
  );
  const onSaved = vi.fn();
  const onGuide = vi.fn();
  const hook = renderHook(() => useTextTurn("d1", { onSaved, onDraft: vi.fn(), onGuide }));
  await act(() => hook.result.current.send("고객이 주문해"));
  expect(hook.result.current.lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "고객이 주문해"],
    ["assistant", "주문 흐름을 그렸어요."],
  ]);
  expect(onGuide).toHaveBeenCalledWith(view);
  expect(onSaved).toHaveBeenCalledWith(2, TEXT);
});

test("replaceLines 는 기본 대화 줄을 통째로 바꾼다", async () => {
  const hook = renderHook(() => useTextTurn("d1", { onSaved: vi.fn(), onDraft: vi.fn() }));
  act(() => hook.result.current.replaceLines([{ id: "x", kind: "assistant", text: "저장된 줄" }]));
  expect(hook.result.current.lines.map((l) => l.text)).toEqual(["저장된 줄"]);
});
