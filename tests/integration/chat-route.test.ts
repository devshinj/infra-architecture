import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { diagrams, diagramVersions, messages } from "@/db/schema";
import { POST } from "@/app/api/diagrams/[id]/chat/route";
import { setChatDepsForTest } from "@/server/chat/deps";
import type { ChatEvent } from "@/server/chat/events";
import type { ChatDeps } from "@/server/chat/pipeline";
import { createGuideRun } from "@/server/guide/runs";
import type { ClefClient } from "@/server/llm/clef";
import type { QwenClient } from "@/server/llm/qwen";
import { createDiagram, createProject } from "@/server/projects";

import { makeOwnedDiagram } from "./helpers";

// 이 구성도에 저장된 메시지 글. 거절한 요청이 글을 남기지 않았는지 볼 때 쓴다.
async function savedTexts(diagramId: string): Promise<string[]> {
  const rows = await db.select().from(messages).where(eq(messages.diagramId, diagramId));
  return rows.map((m) => m.content);
}

vi.mock("@/auth", () => ({ auth: vi.fn() }));
import { auth } from "@/auth";

const authMock = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

const clef: ClefClient = {
  async decide() {
    throw new Error("unused");
  },
  async classifyIntent() {
    return { intent: "structure_change", confidence: 0.9 };
  },
};

const LINES = [
  JSON.stringify({ op: "say", text: "그리는 중" }),
  JSON.stringify({ op: "add_node", id: "web-1", kind: "web_server", label: "WEB#1", parent: null }),
].join("\n");

function qwenOf(text: string, gate?: Promise<void>): QwenClient {
  return {
    async streamCompletion(_m, { signal, onDelta }) {
      if (gate) await gate;
      for (let i = 0; i < text.length; i += 20) {
        if (signal.aborted) throw new DOMException("aborted", "AbortError");
        onDelta(text.slice(i, i + 20));
        await new Promise((r) => setImmediate(r));
      }
      return { text, finishReason: "stop" };
    },
  };
}

function req(id: string, body: unknown, signal?: AbortSignal) {
  return new Request(`http://localhost/api/diagrams/${id}/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
}
const call = (id: string, body: unknown, signal?: AbortSignal) =>
  POST(req(id, body, signal), { params: Promise.resolve({ id }) });

async function readEvents(res: Response): Promise<ChatEvent[]> {
  const text = await res.text();
  return text.split("\n").filter(Boolean).map((l) => JSON.parse(l) as ChatEvent);
}

beforeEach(() => {
  setChatDepsForTest({ qwen: qwenOf(LINES), clef });
});
afterEach(() => {
  setChatDepsForTest(null);
  authMock.mockReset();
});

describe("POST /api/diagrams/:id/chat", () => {
  test("streams ndjson events in order and ends with done", async () => {
    const ids = await makeOwnedDiagram();
    authMock.mockResolvedValue({ user: { id: ids.userId } });
    const res = await call(ids.diagramId, { text: "웹서버 그려줘" });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/x-ndjson; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-accel-buffering")).toBe("no");
    const events = await readEvents(res);
    expect(events[0]!.t).toBe("start");
    expect(events.map((e) => e.t)).toContain("cmd");
    expect(events.at(-1)).toMatchObject({ t: "done", status: "complete", applied: 1 });
  });

  test("401 without session, 404 for another user's diagram, 400 for bad text", async () => {
    const ids = await makeOwnedDiagram();
    const other = await makeOwnedDiagram();
    authMock.mockResolvedValue(null);
    const r401 = await call(ids.diagramId, { text: "x" });
    expect(r401.status).toBe(401);
    expect(await r401.json()).toEqual({ error: "로그인이 필요해요." });

    authMock.mockResolvedValue({ user: { id: other.userId } });
    const r404 = await call(ids.diagramId, { text: "x" });
    expect(r404.status).toBe(404);
    expect(await r404.json()).toEqual({ error: "다이어그램을 찾을 수 없어요." });

    authMock.mockResolvedValue({ user: { id: ids.userId } });
    for (const body of [{ text: "" }, { text: "   " }, { text: "a".repeat(4001) }, {}, { text: 3 }]) {
      const r = await call(ids.diagramId, body);
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual({ error: "메시지를 1~4000자로 입력해 주세요." });
    }
    // 한도를 넘겨 400 을 받은 글은 저장하지 않는다(화면이 글을 입력창에 되돌려도 중복이 생기지 않는다).
    expect(await savedTexts(ids.diagramId)).not.toContain("a".repeat(4001));
    const bad = await POST(
      new Request("http://localhost/x", { method: "POST", headers: { "content-type": "application/json" }, body: "{nope" }),
      { params: Promise.resolve({ id: ids.diagramId }) },
    );
    expect(bad.status).toBe(400);
    const noType = await POST(
      new Request("http://localhost/x", { method: "POST", headers: { "content-type": "text/plain" }, body: '{"text":"hi"}' }),
      { params: Promise.resolve({ id: ids.diagramId }) },
    );
    expect(noType.status).toBe(400);
  });

  test("a session POST to a learning diagram is 400 with the lock message", async () => {
    const ids = await makeOwnedDiagram();
    await createGuideRun({ diagramId: ids.diagramId, guideId: "shop", env: "onprem" });
    authMock.mockResolvedValue({ user: { id: ids.userId } });
    const r = await call(ids.diagramId, { text: "방화벽을 둬 줘", newSession: true });
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: "학습 중에는 바꿀 수 없어요. 학습을 그만두면 바꿀 수 있어요." });
  });

  test("409 when a turn is already running", async () => {
    const ids = await makeOwnedDiagram();
    authMock.mockResolvedValue({ user: { id: ids.userId } });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    setChatDepsForTest({ qwen: qwenOf(LINES, gate), clef });
    const first = await call(ids.diagramId, { text: "하나" });
    expect(first.status).toBe(200);
    const second = await call(ids.diagramId, { text: "둘" });
    expect(second.status).toBe(409);
    expect(await second.json()).toEqual({ error: "다른 응답을 처리하고 있어요. 끝난 뒤 다시 보내 주세요." });
    // 409 로 거절한 글은 저장하지 않는다.
    expect(await savedTexts(ids.diagramId)).not.toContain("둘");
    release();
    const events = await readEvents(first);
    expect(events.at(-1)!.t).toBe("done");
  });

  test("409 and nothing saved when the account already runs two turns", async () => {
    const ids = await makeOwnedDiagram();
    const [project] = await db.select({ id: diagrams.projectId }).from(diagrams).where(eq(diagrams.id, ids.diagramId));
    const extra: string[] = [];
    for (let i = 0; i < 2; i++) {
      const [d] = await db.insert(diagrams).values({ projectId: project!.id, name: `d${i}` }).returning({ id: diagrams.id });
      extra.push(d!.id);
    }
    authMock.mockResolvedValue({ user: { id: ids.userId } });
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    setChatDepsForTest({ qwen: qwenOf(LINES, gate), clef });
    const a = await call(ids.diagramId, { text: "하나" });
    const b = await call(extra[0]!, { text: "둘" });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    const c = await call(extra[1]!, { text: "셋" });
    expect(c.status).toBe(409);
    expect(await c.json()).toEqual({ error: "다른 응답을 처리하고 있어요. 끝난 뒤 다시 보내 주세요." });
    expect(await savedTexts(extra[1]!)).not.toContain("셋");
    release();
    await readEvents(a);
    await readEvents(b);
  });

  async function disconnectCase(how: "signal" | "cancel") {
    const ids = await makeOwnedDiagram();
    authMock.mockResolvedValue({ user: { id: ids.userId } });
    const long = Array.from({ length: 200 }, (_, i) =>
      JSON.stringify({ op: "add_node", id: `n-${i}`, kind: "web_server", label: `N${i}`, parent: null }),
    ).join(String.fromCharCode(10));
    setChatDepsForTest({ qwen: qwenOf(long), clef });
    const ac = new AbortController();
    const res = await call(ids.diagramId, { text: "많이" }, how === "signal" ? ac.signal : undefined);
    const reader = res.body!.getReader();
    const dec = new TextDecoder();
    let seen = "";
    while (!seen.includes('"t":"cmd"')) {
      const { value, done } = await reader.read();
      if (done) break;
      seen += dec.decode(value);
    }
    if (how === "signal") ac.abort();
    else await reader.cancel();
    await vi.waitFor(
      async () => {
        const vs = await db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, ids.diagramId));
        expect(vs.map((v) => v.status)).toContain("aborted");
      },
      { timeout: 5000 },
    );
  }

  test("request signal abort aborts the turn", () => disconnectCase("signal"));
  test("response reader cancel aborts the turn", () => disconnectCase("cancel"));
});

describe("POST /api/diagrams/:id/chat 종류별 갈래", () => {
  async function makeSequence(userId: string) {
    const p = await createProject(userId, "route-text-p");
    return (await createDiagram(userId, p.id, "시퀀스", "sequence")).id;
  }
  const SEQ_ANSWER = "주문을 넣었어요.\n```mermaid\nsequenceDiagram\n U->>S: 주문\n```";

  test("(j) 시퀀스 다이어그램은 글 차례로 돌아 text_done 이 오고, 구성도는 지금처럼 done 이 온다", async () => {
    const ids = await makeOwnedDiagram();
    const seqId = await makeSequence(ids.userId);
    authMock.mockResolvedValue({ user: { id: ids.userId } });

    setChatDepsForTest({ qwen: qwenOf(SEQ_ANSWER), clef });
    // 되묻기 답(choices)은 글 차례에서 쓰지 않는다.
    const text = await call(seqId, { text: "주문 넣어 줘", choices: { db_ha: "yes" } });
    expect(text.status).toBe(200);
    const tev = await readEvents(text);
    expect(tev[0]).toMatchObject({ t: "start", intent: null });
    expect(tev.map((e) => e.t)).not.toContain("cmd");
    expect(tev.at(-1)).toMatchObject({ t: "text_done", version: 2, status: "complete", text: "sequenceDiagram\n U->>S: 주문" });
    const answered = tev.flatMap((e) => (e.t === "answer" ? [e.delta] : [])).join("");
    expect(answered).not.toContain("```");
    expect(answered.trim()).toBe("주문을 넣었어요.");

    setChatDepsForTest({ qwen: qwenOf(LINES), clef });
    const infra = await call(ids.diagramId, { text: "웹서버 그려줘" });
    expect(infra.status).toBe(200);
    const iev = await readEvents(infra);
    expect(iev.at(-1)).toMatchObject({ t: "done", status: "complete", applied: 1 });
    expect(iev.map((e) => e.t)).not.toContain("text_done");
  });

  test("글 다이어그램도 409·404·400 을 같이 쓴다", async () => {
    const ids = await makeOwnedDiagram();
    const other = await makeOwnedDiagram();
    const seqId = await makeSequence(ids.userId);

    authMock.mockResolvedValue({ user: { id: other.userId } });
    expect((await call(seqId, { text: "x" })).status).toBe(404);

    authMock.mockResolvedValue({ user: { id: ids.userId } });
    expect((await call(seqId, { text: "" })).status).toBe(400);

    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    setChatDepsForTest({ qwen: qwenOf(SEQ_ANSWER, gate), clef });
    const first = await call(seqId, { text: "하나" });
    expect(first.status).toBe(200);
    const second = await call(seqId, { text: "둘" });
    expect(second.status).toBe(409);
    expect(await savedTexts(seqId)).not.toContain("둘");
    release();
    expect((await readEvents(first)).at(-1)!.t).toBe("text_done");
  });
});
