import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { POST as askPost } from "@/app/api/diagrams/[id]/ask/route";
import { GET as explainGet, POST as explainPost } from "@/app/api/diagrams/[id]/explain/route";
import { GET as flowsGet } from "@/app/api/diagrams/[id]/flows/route";
import { POST as suggestPost } from "@/app/api/diagrams/[id]/flows/suggest/route";
import { setChatDepsForTest } from "@/server/chat/deps";
import { confirmAssumptionFor } from "@/server/assumptions";
import { saveFieldsFor } from "@/server/fields";
import { confirmFlow, deleteFlow, listFlows, removeFlowStep, renameFlow } from "@/server/flows";
import { quitGuide } from "@/server/guide/start";
import { setWarningIgnoredFor } from "@/server/ignore";
import { confirmLinkGuessFor, rejectLinkGuessFor, removeNoLinkFor } from "@/server/linkGuess";
import type { ClefClient } from "@/server/llm/clef";
import type { QwenClient } from "@/server/llm/qwen";
import {
  clearPinnedPositions,
  createDiagram,
  createProject,
  getOwnedInfraDiagram,
  INFRA_ONLY_MESSAGE,
  NotFoundError,
  savePinnedPositions,
  setLayoutDirection,
  ValidationError,
} from "@/server/projects";
import { importSample, SAMPLES } from "@/server/samples";
import { getLatestState } from "@/server/versions";
import { setZoneTypeFor } from "@/server/zoneType";

import { makeOwnedDiagram } from "./helpers";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
import { auth } from "@/auth";

const authMock = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

const qwen: QwenClient = {
  async streamCompletion() {
    throw new Error("글 다이어그램에서는 모델을 부르면 안 된다");
  },
};
const clef: ClefClient = { decide: vi.fn(async () => ({})), classifyIntent: vi.fn(async () => null) };

beforeEach(() => setChatDepsForTest({ qwen, clef }));
afterEach(() => {
  setChatDepsForTest(null);
  authMock.mockReset();
});

async function makeSequence() {
  const { userId } = await makeOwnedDiagram();
  const p = await createProject(userId, "infra-only-p");
  const d = await createDiagram(userId, p.id, "시퀀스", "sequence");
  return { userId, diagramId: d.id };
}

/** 거절된 호출이 버전을 만들지 않았다: 최신 번호 1, 상태는 빈 Mermaid 글. */
async function expectUntouched(diagramId: string) {
  expect(await getLatestState(diagramId)).toEqual({ number: 1, state: { format: "mermaid", text: "" } });
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const url = (id: string, tail: string) => `http://localhost/api/diagrams/${id}/${tail}`;
const postJson = (u: string, body: unknown) =>
  new Request(u, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

describe("구성도 전용 서버 함수는 글 다이어그램에 거절한다", () => {
  test("getOwnedInfraDiagram: 인프라는 행을, 글 종류는 ValidationError, 남의 것은 NotFoundError", async () => {
    const infra = await makeOwnedDiagram();
    expect((await getOwnedInfraDiagram(infra.userId, infra.diagramId)).kind).toBe("infra");
    const seq = await makeSequence();
    await expect(getOwnedInfraDiagram(seq.userId, seq.diagramId)).rejects.toThrow(ValidationError);
    await expect(getOwnedInfraDiagram(seq.userId, seq.diagramId)).rejects.toThrow(INFRA_ONLY_MESSAGE);
    await expect(getOwnedInfraDiagram(infra.userId, seq.diagramId)).rejects.toThrow(NotFoundError);
  });

  test("서버 함수 열두 갈래", async () => {
    const { userId, diagramId } = await makeSequence();
    const calls: Array<[string, () => Promise<unknown>]> = [
      ["샘플", () => importSample(userId, diagramId, SAMPLES[0].id)],
      ["필드", () => saveFieldsFor(userId, diagramId, { targetKind: "node", targetId: "x", values: {} } as never)],
      ["망 종류", () => setZoneTypeFor(userId, diagramId, "g", null)],
      ["가정", () => confirmAssumptionFor(userId, diagramId, "scale", "큼")],
      ["경고 무시", () => setWarningIgnoredFor(userId, diagramId, "a:b", true)],
      ["추정 맞아요", () => confirmLinkGuessFor(userId, diagramId, "n")],
      ["추정 아니에요", () => rejectLinkGuessFor(userId, diagramId, "n")],
      ["추정 기억 지우기", () => removeNoLinkFor(userId, diagramId, "k")],
      ["흐름 이름", () => renameFlow(userId, diagramId, "f", "새 이름")],
      ["흐름 지우기", () => deleteFlow(userId, diagramId, "f")],
      ["흐름 확인", () => confirmFlow(userId, diagramId, "f")],
      ["흐름 단계 지우기", () => removeFlowStep(userId, diagramId, "f", 0)],
      ["흐름 목록", () => listFlows(userId, diagramId)],
      ["위치 저장", () => savePinnedPositions(userId, diagramId, { a: { x: 1, y: 2 } })],
      ["위치 지우기", () => clearPinnedPositions(userId, diagramId)],
      ["방향 저장", () => setLayoutDirection(userId, diagramId, "right")],
      ["학습 그만두기", () => quitGuide(userId, diagramId)],
    ];
    for (const [name, call] of calls) {
      await expect(call(), name).rejects.toThrow(INFRA_ONLY_MESSAGE);
    }
    await expectUntouched(diagramId);
  });
});

describe("구성도 전용 API 는 글 다이어그램에 400 으로 거절한다", () => {
  test("explain·flows·flows/suggest·ask", async () => {
    const { userId, diagramId } = await makeSequence();
    authMock.mockResolvedValue({ user: { id: userId } });
    const expected = { error: INFRA_ONLY_MESSAGE };

    const responses = [
      await explainPost(postJson(url(diagramId, "explain"), { targetKind: "node", targetId: "a" }), ctx(diagramId)),
      await explainGet(new Request(url(diagramId, "explain")), ctx(diagramId)),
      await flowsGet(new Request(url(diagramId, "flows")), ctx(diagramId)),
      await suggestPost(postJson(url(diagramId, "flows/suggest"), {}), ctx(diagramId)),
      await askPost(postJson(url(diagramId, "ask"), { nodeId: "a", text: "이게 뭐야?" }), ctx(diagramId)),
    ];
    for (const r of responses) {
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual(expected);
    }
    await expectUntouched(diagramId);
  });
});
