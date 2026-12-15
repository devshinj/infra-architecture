import { afterEach, describe, expect, test, vi } from "vitest";

import { PUT as textPut } from "@/app/api/diagrams/[id]/text/route";
import { BUSY_MESSAGE } from "@/server/chat/busy";
import { createDiagram, createProject } from "@/server/projects";
import { NOT_TEXT_MESSAGE, readDiagramText, saveDiagramText, TEXT_STALE_MESSAGE } from "@/server/diagramText";
import { LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { quitGuide, startGuideStage } from "@/server/guide/start";
import { getLatestState, listVersions } from "@/server/versions";

import { holdDiagramLock, makeOwnedDiagram } from "./helpers";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
import { auth } from "@/auth";

const authMock = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;
afterEach(() => authMock.mockReset());

async function makeEr() {
  const { userId } = await makeOwnedDiagram();
  const p = await createProject(userId, "text-p");
  const d = await createDiagram(userId, p.id, "ER", "er");
  return { userId, diagramId: d.id };
}

const count = async (id: string) => (await listVersions(id)).length;
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const put = (id: string, body: unknown, raw = false) =>
  textPut(
    new Request(`http://localhost/api/diagrams/${id}/text`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: raw ? (body as string) : JSON.stringify(body),
    }),
    ctx(id),
  );

describe("saveDiagramText", () => {
  test("CRLF 정리·같은 글·틀린 글·다른 종류·옛 번호", async () => {
    const { userId, diagramId } = await makeEr();
    const ok = await saveDiagramText({ userId, diagramId, text: "erDiagram\r\n ORDER ||--o{ ITEM : has\r\n", expectedVersion: 1, source: "form" });
    expect(ok).toEqual({ ok: true, version: 2, text: "erDiagram\n ORDER ||--o{ ITEM : has" });
    expect((await listVersions(diagramId))[0]).toMatchObject({ number: 2, source: "form", summary: "2줄 추가" });
    expect(await getLatestState(diagramId)).toEqual({ number: 2, state: { format: "mermaid", text: "erDiagram\n ORDER ||--o{ ITEM : has" } });

    expect(await saveDiagramText({ userId, diagramId, text: "erDiagram\n ORDER ||--o{ ITEM : has", expectedVersion: 2, source: "form" })).toMatchObject({ ok: true, version: 2, unchanged: true });
    expect(await count(diagramId)).toBe(2);

    expect(await saveDiagramText({ userId, diagramId, text: "erDiagram\n ORDER ||--", expectedVersion: 2, source: "form" })).toMatchObject({ ok: false, kind: "invalid" });
    expect(await saveDiagramText({ userId, diagramId, text: "sequenceDiagram\n A->>B: x", expectedVersion: 2, source: "form" })).toMatchObject({
      ok: false,
      kind: "invalid",
      message: "이 다이어그램은 ER이에요. 다른 종류는 새로 만들어 주세요.",
    });
    expect(await saveDiagramText({ userId, diagramId, text: "erDiagram\n A ||--o{ B : x", expectedVersion: 1, source: "form" })).toEqual({ ok: false, kind: "stale", latestVersion: 2 });
    expect(await count(diagramId)).toBe(2);
  });

  test("%%{ 지시문은 거절한다", async () => {
    const { userId, diagramId } = await makeEr();
    const r = await saveDiagramText({ userId, diagramId, text: "%%{init: {}}%%\nerDiagram\n A ||--o{ B : x", expectedVersion: 1, source: "form" });
    expect(r).toMatchObject({ ok: false, kind: "invalid", fail: { reason: "directive" } });
    expect(await count(diagramId)).toBe(1);
  });

  test("frontmatter(--- config:) 도 지시문처럼 거절하고 버전이 늘지 않는다", async () => {
    const { userId, diagramId } = await makeEr();
    const text = "---\nconfig:\n  theme: forest\n  themeCSS: '.er rect{fill:red}'\n---\nerDiagram\n A ||--o{ B : x";
    const r = await saveDiagramText({ userId, diagramId, text, expectedVersion: 1, source: "form" });
    expect(r).toMatchObject({ ok: false, kind: "invalid", fail: { reason: "directive" }, message: "설정 지시문(%%{ }%%)은 쓸 수 없어요." });
    expect(await count(diagramId)).toBe(1);
  });

  test("expectedVersion 이 없으면 비교하지 않고, summary 를 주면 그대로 쓴다", async () => {
    const { userId, diagramId } = await makeEr();
    const r = await saveDiagramText({ userId, diagramId, text: "erDiagram\n A ||--o{ B : x", source: "mcp", via: "mcp", summary: "MCP 로 고침" });
    expect(r).toMatchObject({ ok: true, version: 2 });
    expect((await listVersions(diagramId))[0]).toMatchObject({ number: 2, source: "mcp", via: "mcp", summary: "MCP 로 고침" });
  });

  test("빈 글로 저장하면 그림을 비운다", async () => {
    const { userId, diagramId } = await makeEr();
    await saveDiagramText({ userId, diagramId, text: "erDiagram\n A ||--o{ B : x", expectedVersion: 1, source: "form" });
    expect(await saveDiagramText({ userId, diagramId, text: "  \n", expectedVersion: 2, source: "form" })).toEqual({ ok: true, version: 3, text: "" });
    expect(await getLatestState(diagramId)).toEqual({ number: 3, state: { format: "mermaid", text: "" } });
    expect((await listVersions(diagramId))[0]).toMatchObject({ number: 3, summary: "2줄 삭제" });
  });

  test("잠금이 잡혀 있으면 busy, 버전은 그대로", async () => {
    const { userId, diagramId } = await makeEr();
    const held = await holdDiagramLock(diagramId);
    try {
      expect(await saveDiagramText({ userId, diagramId, text: "erDiagram\n A ||--o{ B : x", expectedVersion: 1, source: "form" })).toEqual({ ok: false, kind: "busy" });
    } finally {
      await held.release();
    }
    expect(await count(diagramId)).toBe(1);
  });

  test("구성도(인프라)는 not_text, 상태 그대로", async () => {
    const { userId, diagramId } = await makeOwnedDiagram();
    const before = await count(diagramId);
    expect(await saveDiagramText({ userId, diagramId, text: "erDiagram", expectedVersion: 1, source: "form" })).toEqual({ ok: false, kind: "not_text" });
    expect(await count(diagramId)).toBe(before);
  });

  test("남의 다이어그램은 NotFoundError", async () => {
    const mine = await makeEr();
    const other = await makeOwnedDiagram();
    await expect(saveDiagramText({ userId: other.userId, diagramId: mine.diagramId, text: "", source: "form" })).rejects.toThrow();
  });

  test("같은 expectedVersion 으로 겹친 두 저장은 하나만 버전을 만든다", async () => {
    const { userId, diagramId } = await makeEr();
    const [a, b] = await Promise.all([
      saveDiagramText({ userId, diagramId, text: "erDiagram\n A ||--o{ B : a", expectedVersion: 1, source: "form" }),
      saveDiagramText({ userId, diagramId, text: "erDiagram\n C ||--o{ D : c", expectedVersion: 1, source: "form" }),
    ]);
    const results = [a, b];
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    const loser = results.find((r) => !r.ok)!;
    expect(loser.ok === false && (loser.kind === "stale" || loser.kind === "busy")).toBe(true);
    expect(await count(diagramId)).toBe(2);
  });
});

describe("readDiagramText", () => {
  test("글 종류는 종류·번호·글, 인프라는 NOT_TEXT_MESSAGE", async () => {
    const { userId, diagramId } = await makeEr();
    expect(await readDiagramText(userId, diagramId)).toEqual({ kind: "er", version: 1, text: "" });
    const infra = await makeOwnedDiagram();
    await expect(readDiagramText(infra.userId, infra.diagramId)).rejects.toThrow(NOT_TEXT_MESSAGE);
  });
});

describe("PUT /api/diagrams/[id]/text", () => {
  test("200·400·401·404·409", async () => {
    const { userId, diagramId } = await makeEr();

    authMock.mockResolvedValue(null);
    expect((await put(diagramId, { text: "", expectedVersion: 1 })).status).toBe(401);

    authMock.mockResolvedValue({ user: { id: userId } });
    const ok = await put(diagramId, { text: "erDiagram\r\n A ||--o{ B : x", expectedVersion: 1 });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ version: 2, text: "erDiagram\n A ||--o{ B : x" });

    const bad = await put(diagramId, { text: "erDiagram\n A ||--", expectedVersion: 2 });
    expect(bad.status).toBe(400);
    const badBody = (await bad.json()) as { error: string; line?: number };
    expect(typeof badBody.error).toBe("string");

    const kind = await put(diagramId, { text: "sequenceDiagram\n A->>B: x", expectedVersion: 2 });
    expect(kind.status).toBe(400);
    expect(await kind.json()).toEqual({ error: "이 다이어그램은 ER이에요. 다른 종류는 새로 만들어 주세요." });

    expect((await put(diagramId, { text: 1, expectedVersion: 2 })).status).toBe(400);
    expect((await put(diagramId, { text: "", expectedVersion: "x" })).status).toBe(400);
    expect((await put(diagramId, { text: "x".repeat(40_001), expectedVersion: 2 })).status).toBe(400);
    expect((await put(diagramId, "not json", true)).status).toBe(400);

    const stale = await put(diagramId, { text: "erDiagram\n C ||--o{ D : y", expectedVersion: 1 });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toEqual({ error: TEXT_STALE_MESSAGE, latestVersion: 2 });

    const held = await holdDiagramLock(diagramId);
    try {
      const busy = await put(diagramId, { text: "erDiagram\n C ||--o{ D : y", expectedVersion: 2 });
      expect(busy.status).toBe(409);
      expect(await busy.json()).toEqual({ error: BUSY_MESSAGE });
    } finally {
      await held.release();
    }

    const infra = await makeOwnedDiagram();
    authMock.mockResolvedValue({ user: { id: infra.userId } });
    const notText = await put(infra.diagramId, { text: "erDiagram", expectedVersion: 1 });
    expect(notText.status).toBe(400);
    expect(await notText.json()).toEqual({ error: NOT_TEXT_MESSAGE });

    expect((await put(diagramId, { text: "", expectedVersion: 1 })).status).toBe(404);
    expect((await put("not-a-uuid", { text: "", expectedVersion: 1 })).status).toBe(404);
    expect(await count(diagramId)).toBe(2);
  });
});


describe("PUT 글 저장: 학습 잠금", () => {
  test("학습 중인 글 다이어그램은 409 로 거절하고, 그만두면 저장한다", async () => {
    const { userId } = await makeOwnedDiagram();
    const { diagramId } = await startGuideStage(userId, "shop", "sequence");
    authMock.mockResolvedValue({ user: { id: userId } });
    const body = { text: "sequenceDiagram\n  A->>B: hi", expectedVersion: 1 };
    const res = await put(diagramId, body);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: LEARNING_LOCKED_MESSAGE });
    expect(await count(diagramId)).toBe(1);

    await quitGuide(userId, diagramId);
    const ok = await put(diagramId, body);
    expect(ok.status).toBe(200);
    expect(await count(diagramId)).toBe(2);
  });
});
