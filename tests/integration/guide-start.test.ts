import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { diagrams, explanations, flows, projects } from "@/db/schema";
import { signatureOf, type ExplainTargetKind } from "@/domain/explain";
import { getGuide } from "@/domain/guides";
import type { GuideEnv } from "@/domain/guides/types";
import { listMessages } from "@/server/chat/messages";
import { runChatTurn, type ChatDeps } from "@/server/chat/pipeline";
import { getGuideRun, isLearning, saveGuideRun } from "@/server/guide/runs";
import {
  GUIDE_QUIT_MESSAGE,
  LEARNING_PROJECT_NAME,
  liveGuideView,
  quitGuide,
  restoreGuideVersion,
  restartTextStage,
  startGuide,
  startGuideStage,
  syncGuideAfterRestore,
} from "@/server/guide/start";
import type { ClefClient } from "@/server/llm/clef";
import type { QwenClient } from "@/server/llm/qwen";
import { NotFoundError, ValidationError } from "@/server/projects";
import { withDiagramLock } from "@/server/chat/lock";
import { getLatestInfraState, getLatestState, listVersions, restoreVersionWithMessage } from "@/server/versions";

import { makeOwnedDiagram } from "./helpers";

// 단계 맞추기 도중 실패를 끼워 넣는 시험용 고리. 비어 있으면 원래 함수 그대로다.
const hooks: { deleteGuideFlows: (() => Promise<void>) | null } = { deleteGuideFlows: null };
vi.mock("@/server/flows", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/server/flows")>();
  return {
    ...orig,
    deleteGuideFlows: async (...args: Parameters<typeof orig.deleteGuideFlows>) => {
      await hooks.deleteGuideFlows?.();
      return orig.deleteGuideFlows(...args);
    },
  };
});

const SHOP = getGuide("shop")!;
const ONPREM = SHOP.variants.onprem!;
const CLOUD = SHOP.variants.cloud!;

const clefDown: ClefClient = {
  async decide() {
    throw new Error("clef down");
  },
  async classifyIntent() {
    throw new Error("classifyIntent must not be called while learning");
  },
};
const neverQwen: QwenClient = {
  async streamCompletion() {
    throw new Error("qwen must not be called");
  },
};
const deps: ChatDeps = { qwen: neverQwen, clef: clefDown };

/** 사용자 하나(빈 프로젝트 "p" 하나)를 만든다. */
async function makeUser(): Promise<string> {
  return (await makeOwnedDiagram()).userId;
}

/** 대본의 예시 문장을 보내 from 단계부터 count 개를 마친다. */
async function doSteps(userId: string, diagramId: string, count: number, variant = ONPREM, from = 0): Promise<void> {
  for (const step of variant.steps.slice(from, from + count)) {
    const events: { t: string }[] = [];
    await runChatTurn({ userId, diagramId, text: step.example, signal: new AbortController().signal, emit: (e) => events.push(e) }, deps);
    expect(events.filter((e) => e.t === "error")).toEqual([]);
  }
}

const learningProjects = (userId: string) =>
  db.select({ id: projects.id }).from(projects).where(and(eq(projects.ownerId, userId), eq(projects.name, LEARNING_PROJECT_NAME)));

const flowKeys = async (diagramId: string) =>
  (await db.select({ key: flows.key }).from(flows).where(eq(flows.diagramId, diagramId))).map((f) => f.key).sort();

async function addFlowRow(diagramId: string, key: string): Promise<void> {
  await db.insert(flows).values({ diagramId, key, data: { id: key, name: key, origin: "user", steps: [] }, source: "user", reviewed: true });
}

beforeEach(() => {
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  hooks.deleteGuideFlows = null;
  vi.restoreAllMocks();
});

describe("startGuide", () => {
  test("startGuide creates the learning project once and a diagram per start", async () => {
    const userId = await makeUser();
    const a = await startGuide(userId, "shop", null);
    const b = await startGuide(userId, "shop", null);
    const c = await startGuide(userId, "shop", "onprem");
    expect(b.projectId).toBe(a.projectId);
    expect(c.projectId).toBe(a.projectId);
    expect(new Set([a.diagramId, b.diagramId, c.diagramId]).size).toBe(3);
    expect(await learningProjects(userId)).toHaveLength(1);

    const runs = await Promise.all([a, b, c].map((x) => getGuideRun(x.diagramId)));
    expect(runs.map((r) => r?.status)).toEqual(["active", "active", "active"]);
    const names = await db.select({ id: diagrams.id, name: diagrams.name }).from(diagrams).where(eq(diagrams.projectId, a.projectId));
    const nameOf = (id: string) => names.find((n) => n.id === id)?.name;
    expect(nameOf(a.diagramId)).toBe(SHOP.title);
    expect(nameOf(b.diagramId)).toBe(`${SHOP.title} 사본`);
    expect(nameOf(c.diagramId)).toBe(`${SHOP.title} (온프레미스)`);
  });

  test("startGuide reuses an existing learning project", async () => {
    const userId = await makeUser();
    const [p] = await db.insert(projects).values({ ownerId: userId, name: LEARNING_PROJECT_NAME }).returning({ id: projects.id });
    const r = await startGuide(userId, "shop", "cloud");
    expect(r.projectId).toBe(p.id);
  });

  test("startGuide with env confirms it and posts the first step", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    expect(await getGuideRun(diagramId)).toEqual({
      diagramId,
      guideId: "shop",
      env: "onprem",
      stage: "infra",
      envVersion: 2,
      step: 0,
      stepVersions: [],
      marks: [{ version: 2, env: "onprem", envVersion: 2, stepVersions: [] }],
      status: "active",
    });
    const versions = await listVersions(diagramId);
    expect(versions.map((v) => [v.number, v.source, v.summary])).toEqual([
      [2, "ai", "학습: 환경 온프레미스"],
      [1, "import", null],
    ]);
    const state = (await getLatestInfraState(diagramId))!.state;
    expect(state.assumptions.environment).toMatchObject({ value: ONPREM.environment, confirmed: true });

    // 메시지는 확정 안내 하나뿐이다(R3). 첫 대화라 가상 값 안내가 붙는다. 첫 단계는 카드(GuideView)가 보인다.
    const msgs = await listMessages(diagramId);
    expect(msgs).toHaveLength(1);
    expect(msgs[0]).toMatchObject({ role: "assistant", content: "온프레미스로 진행합니다. 위 카드의 이번 단계를 말로 요청해 보세요.\n값은 예시입니다." });
    expect(await liveGuideView(diagramId)).toMatchObject({
      env: "onprem",
      step: 0,
      total: ONPREM.steps.length,
      status: "active",
      current: { goal: ONPREM.steps[0]!.goal, example: ONPREM.steps[0]!.example },
    });
  });

  test("startGuide without env posts the env question", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", null);
    expect(await getGuideRun(diagramId)).toMatchObject({ env: null, envVersion: null, step: 0, stepVersions: [], status: "active" });
    expect((await listVersions(diagramId)).map((v) => v.number)).toEqual([1]);
    const msgs = await listMessages(diagramId);
    expect(msgs).toHaveLength(1);
    const content = `${SHOP.envIntro}\n값은 예시입니다.`;
    expect(msgs[0]).toMatchObject({ role: "assistant", content, meta: { guide: { kind: "env", envChoices: ["onprem", "cloud"] }, says: [content], changed: 0, version: null } });
    expect(await liveGuideView(diagramId)).toMatchObject({ env: null, envChoices: ["onprem", "cloud"], current: null });
  });

  test("startGuide rejects an unknown guide or env", async () => {
    const userId = await makeUser();
    await expect(startGuide(userId, "nope", null)).rejects.toBeInstanceOf(ValidationError);
    await expect(startGuide(userId, "shop", "mars" as GuideEnv)).rejects.toBeInstanceOf(ValidationError);
    await expect(startGuide(userId, "shop", "toString" as GuideEnv)).rejects.toBeInstanceOf(ValidationError);
    // 검사에 걸리면 아무것도 만들지 않는다.
    expect(await learningProjects(userId)).toEqual([]);
  });
});

describe("quitGuide", () => {
  test("quitGuide stops the run and unlocks edits", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    expect(await isLearning(diagramId)).toBe(true);
    await quitGuide(userId, diagramId);
    expect(await getGuideRun(diagramId)).toMatchObject({ status: "quit", env: "onprem" });
    expect(await isLearning(diagramId)).toBe(false);
    const msgs = await listMessages(diagramId);
    expect(msgs.at(-1)).toMatchObject({ role: "system", content: GUIDE_QUIT_MESSAGE });
    expect(GUIDE_QUIT_MESSAGE).toBe("학습을 그만뒀어요. 이제 자유롭게 고칠 수 있어요.");

    // 두 번 눌러도 메시지가 또 남지 않는다.
    await quitGuide(userId, diagramId);
    expect(await listMessages(diagramId)).toHaveLength(msgs.length);
    // 남의 구성도는 없는 것으로 본다.
    await expect(quitGuide(await makeUser(), diagramId)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("syncGuideAfterRestore", () => {
  test("restoring to an earlier step moves the step back and drops later flows", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 3);
    const run = (await getGuideRun(diagramId))!;
    expect(run).toMatchObject({ step: 3, stepVersions: [3, 4, 5] });
    // 대본 흐름(마지막 단계가 넣는다)이 이미 있다고 치고, 사용자 흐름과 섞어 둔다.
    for (const key of ["product-view", "checkout", "mine"]) await addFlowRow(diagramId, key);

    await restoreVersionWithMessage(diagramId, 4);
    const view = await syncGuideAfterRestore(diagramId, 4);
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "onprem", envVersion: 2, step: 2, stepVersions: [3, 4], status: "active" });
    expect(view).toMatchObject({ step: 2, status: "active", current: { goal: ONPREM.steps[2]!.goal } });
    expect(await flowKeys(diagramId)).toEqual(["mine"]);

    // 환경 확정 버전 자체로 되돌리면 환경은 두고 첫 단계로 간다.
    await restoreVersionWithMessage(diagramId, 2);
    expect(await syncGuideAfterRestore(diagramId, 2)).toMatchObject({ env: "onprem", step: 0, status: "active" });
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "onprem", envVersion: 2, step: 0, stepVersions: [] });
  });

  test("restoring before the env version asks the env again", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 1);
    for (const key of ["product-view", "mine"]) await addFlowRow(diagramId, key);

    await restoreVersionWithMessage(diagramId, 1);
    const view = await syncGuideAfterRestore(diagramId, 1);
    expect(await getGuideRun(diagramId)).toMatchObject({ env: null, envVersion: null, step: 0, stepVersions: [], status: "active" });
    expect(view).toMatchObject({ env: null, envChoices: ["onprem", "cloud"], step: 0, status: "active", current: null });
    expect(await flowKeys(diagramId)).toEqual(["mine"]);

    // 다시 환경을 고르면 이어서 할 수 있다.
    await runChatTurn({ userId, diagramId, text: "클라우드로 할게요", signal: new AbortController().signal, emit: () => {} }, deps);
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "cloud", step: 0, status: "active" });
  });

  test("an out-of-range step quits the run on open", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    const run = (await getGuideRun(diagramId))!;
    await saveGuideRun({ ...run, step: 99 });
    // 구성도 화면이 여는 길(getLiveGuideRun)에서 quit 로 바뀐다.
    expect(await liveGuideView(diagramId)).toMatchObject({ status: "quit", current: null });
    expect(await getGuideRun(diagramId)).toMatchObject({ status: "quit" });
    expect(await isLearning(diagramId)).toBe(false);
    // 그만둔 학습은 되돌려도 맞추지 않는다.
    expect(await syncGuideAfterRestore(diagramId, 1)).toBeNull();
    expect(await getGuideRun(diagramId)).toMatchObject({ status: "quit", step: 99 });
  });

  test("explanations are re-saved for the restored state", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 3);

    await restoreVersionWithMessage(diagramId, 3);
    const restored = (await getLatestInfraState(diagramId))!.state;
    const targets = Object.keys(ONPREM.steps[0]!.explains).map((key) => {
      const at = key.indexOf(":");
      return { kind: key.slice(0, at) as ExplainTargetKind, id: key.slice(at + 1) };
    });
    const rows = async () =>
      db
        .select({ kind: explanations.targetKind, id: explanations.targetId, signature: explanations.signature })
        .from(explanations)
        .where(eq(explanations.diagramId, diagramId));
    const stale = (list: Awaited<ReturnType<typeof rows>>) =>
      targets.filter((t) => list.find((r) => r.kind === t.kind && r.id === t.id)?.signature !== signatureOf(restored, t.kind, t.id));
    // 뒤 단계가 이웃을 붙여 서명이 바뀐 대상이 있다(되돌린 상태와 안 맞는다).
    expect(stale(await rows()).length).toBeGreaterThan(0);

    await syncGuideAfterRestore(diagramId, 3);
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 1, stepVersions: [3] });
    expect(stale(await rows())).toEqual([]);
  });

  test("redo to a later step version restores that step", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 3); // v3 v4 v5
    await restoreVersionWithMessage(diagramId, 3); // v6
    expect(await syncGuideAfterRestore(diagramId, 3)).toMatchObject({ step: 1 });
    // 다시 하기: 지운 단계 기록이 아니라 그 버전이 끝낸 단계로 맞춘다.
    await restoreVersionWithMessage(diagramId, 5); // v7
    expect(await syncGuideAfterRestore(diagramId, 5)).toMatchObject({ step: 3, current: { goal: ONPREM.steps[3]!.goal } });
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "onprem", envVersion: 2, step: 3, stepVersions: [3, 4, 5], status: "active" });
    // 다음 차례는 4단계를 그리고 학습을 이어간다.
    await doSteps(userId, diagramId, 1, ONPREM, 3);
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 4, stepVersions: [3, 4, 5, 8], status: "active" });
  });

  test("restoring a restore-created version follows its origin", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 3); // v3 v4 v5
    await restoreVersionWithMessage(diagramId, 4); // v6 (v4 의 되돌림)
    await syncGuideAfterRestore(diagramId, 4);
    await restoreVersionWithMessage(diagramId, 5); // v7 (v5 의 되돌림)
    await syncGuideAfterRestore(diagramId, 5);
    await restoreVersionWithMessage(diagramId, 6); // v8 → v6 → v4
    expect(await syncGuideAfterRestore(diagramId, 6)).toMatchObject({ step: 2 });
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 2, stepVersions: [3, 4] });
    // 되돌림의 되돌림도 원본까지 따라간다(v9 → v8 → v6 → v4 는 아니고 v7 → v5).
    await restoreVersionWithMessage(diagramId, 7); // v9
    expect(await syncGuideAfterRestore(diagramId, 7)).toMatchObject({ step: 3 });
    await doSteps(userId, diagramId, 1, ONPREM, 3);
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 4, status: "active" });
  });

  test("restoring a version from the earlier env branch brings that env back", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem"); // v2
    await doSteps(userId, diagramId, 2); // v3 v4
    await restoreVersionWithMessage(diagramId, 1); // v5
    await syncGuideAfterRestore(diagramId, 1);
    await runChatTurn({ userId, diagramId, text: "클라우드로 할게요", signal: new AbortController().signal, emit: () => {} }, deps); // v6
    await doSteps(userId, diagramId, 1, CLOUD); // v7
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "cloud", envVersion: 6, stepVersions: [7] });
    for (const key of ["product-view", "checkout", "mine"]) await addFlowRow(diagramId, key);

    await restoreVersionWithMessage(diagramId, 3); // v8
    const view = await syncGuideAfterRestore(diagramId, 3);
    expect(view).toMatchObject({ env: "onprem", step: 1, total: ONPREM.steps.length, current: { goal: ONPREM.steps[1]!.goal } });
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "onprem", envVersion: 2, step: 1, stepVersions: [3], status: "active" });
    // 어느 환경 대본의 흐름이든 아직 안 한 단계 것은 남지 않는다.
    expect(await flowKeys(diagramId)).toEqual(["mine"]);
    await doSteps(userId, diagramId, 1, ONPREM, 1);
    expect(await getGuideRun(diagramId)).toMatchObject({ env: "onprem", step: 2, stepVersions: [3, 9], status: "active" });
  });

  test("restore is refused before restoring while a guide turn holds the lock", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 2); // v3 v4
    const before = await listVersions(diagramId);
    const held = await withDiagramLock(diagramId, () => restoreGuideVersion(diagramId, 3));
    expect(held).toEqual({ ok: true, value: { ok: false } });
    expect(await listVersions(diagramId)).toEqual(before);
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 2, stepVersions: [3, 4] });

    // 잠금이 풀리면 한 번에 되돌리고 맞춘다.
    const r = await restoreGuideVersion(diagramId, 3);
    expect(r).toMatchObject({ ok: true, number: 5, guide: { step: 1 } });
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 1, stepVersions: [3] });
    expect((await listMessages(diagramId)).at(-1)).toMatchObject({ role: "system" });
  });

  test("a sync failure after restore does not leave the run ahead of the diagram", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuide(userId, "shop", "onprem");
    await doSteps(userId, diagramId, 2); // v3 v4
    const versions = await listVersions(diagramId);
    const messages = await listMessages(diagramId);
    const run = await getGuideRun(diagramId);

    // 되돌린 뒤 단계 맞추기가 실패한다.
    hooks.deleteGuideFlows = async () => {
      throw new Error("db down");
    };
    await expect(restoreGuideVersion(diagramId, 3)).rejects.toThrow("db down");
    hooks.deleteGuideFlows = null;

    // 되돌리기도 함께 취소된다: 버전·안내 글·진행 상태가 그대로라 구성도와 진행 상태가 어긋나지 않는다.
    expect(await listVersions(diagramId)).toEqual(versions);
    expect(await listMessages(diagramId)).toEqual(messages);
    expect(await getGuideRun(diagramId)).toEqual(run);
    // 다음 차례는 거절 없이 3단계를 그린다.
    await doSteps(userId, diagramId, 1, ONPREM, 2);
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 3, stepVersions: [3, 4, 5], status: "active" });
  });
});

describe("startGuideStage·restartTextStage", () => {
  const SEQ_NAME = "대형 쇼핑몰 · 주고받는 순서";

  test("글 단계를 시작하면 학습 프로젝트에 그 종류의 구성도와 첫 메시지가 생긴다", async () => {
    const userId = await makeUser();
    const r = await startGuideStage(userId, "shop", "sequence");
    expect(r.created).toBe(true);
    const [d] = await db.select().from(diagrams).where(eq(diagrams.id, r.diagramId));
    expect(d).toMatchObject({ kind: "sequence", name: SEQ_NAME, projectId: r.projectId });
    expect(await getGuideRun(r.diagramId)).toMatchObject({ stage: "sequence", env: null, step: 0, status: "active" });
    const text = SHOP.textStages!.sequence!;
    const first = (await listMessages(r.diagramId))[0];
    expect(first.role).toBe("assistant");
    expect(first.content).toContain(text.intro);
    if (text.recap) expect(first.content).toContain(text.recap);
    expect(first.content).toContain("값은 예시입니다.");
    expect(first.meta).toMatchObject({ guide: { kind: "stage" } });
  });

  test("같은 단계를 다시 시작하면 있던 것을 돌려주고, 그만둔 뒤엔 새로 만든다", async () => {
    const userId = await makeUser();
    const a = await startGuideStage(userId, "shop", "sequence");
    const b = await startGuideStage(userId, "shop", "sequence");
    expect(b).toEqual({ projectId: a.projectId, diagramId: a.diagramId, created: false });
    await quitGuide(userId, a.diagramId);
    const c = await startGuideStage(userId, "shop", "sequence");
    expect(c.created).toBe(true);
    expect(c.diagramId).not.toBe(a.diagramId);
    const [d] = await db.select({ name: diagrams.name }).from(diagrams).where(eq(diagrams.id, c.diagramId));
    expect(d.name).toBe(`${SEQ_NAME} 사본`);
  });

  test("시스템 구성 단계는 있던 것을 돌려주고, 없으면 startGuide 처럼 환경을 묻는다", async () => {
    const userId = await makeUser();
    const a = await startGuideStage(userId, "shop", "infra");
    expect(a.created).toBe(true);
    expect((await listMessages(a.diagramId))[0].meta).toMatchObject({ guide: { kind: "env" } });
    expect(await getGuideRun(a.diagramId)).toMatchObject({ stage: "infra", env: null });
    const b = await startGuideStage(userId, "shop", "infra");
    expect(b).toEqual({ projectId: a.projectId, diagramId: a.diagramId, created: false });
  });

  test("없는 주제나 그 주제에 없는 단계는 거절한다", async () => {
    const userId = await makeUser();
    await expect(startGuideStage(userId, "nope", "flow")).rejects.toThrow("없는 학습 주제예요.");
    await expect(startGuideStage(userId, "messenger", "sequence")).rejects.toThrow("이 주제에는 그 단계가 없어요.");
    expect(await learningProjects(userId)).toHaveLength(0);
  });

  test("처음부터 다시: 빈 글·첫 걸음·학습 중으로 돌아가고 메시지가 더해진다", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuideStage(userId, "shop", "sequence");
    const run = (await getGuideRun(diagramId))!;
    await saveGuideRun({ ...run, step: 2, stepVersions: [2, 3], marks: [{ version: 2, env: null, envVersion: null, stepVersions: [2] }], status: "done" });
    const before = (await listMessages(diagramId)).length;
    await restartTextStage(userId, diagramId);
    expect(await getGuideRun(diagramId)).toMatchObject({ stage: "sequence", step: 0, stepVersions: [], marks: [], status: "active" });
    expect((await getLatestState(diagramId))?.state).toEqual({ format: "mermaid", text: "" });
    const msgs = await listMessages(diagramId);
    expect(msgs).toHaveLength(before + 1);
    expect(msgs.at(-1)!.content).toContain(SHOP.textStages!.sequence!.intro);
    expect((await listVersions(diagramId))[0]).toMatchObject({ source: "ai", summary: "학습: 처음부터 다시" });
  });

  test("끝나지 않은 글 학습은 처음부터 다시로 지우지 않는다", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuideStage(userId, "shop", "sequence");
    const run = (await getGuideRun(diagramId))!;
    await saveGuideRun({ ...run, step: 1, stepVersions: [2], status: "active" });
    const versions = (await listVersions(diagramId)).length;
    const msgs = (await listMessages(diagramId)).length;
    await expect(restartTextStage(userId, diagramId)).rejects.toThrow("학습을 마친 뒤에 처음부터 다시 할 수 있어요.");
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 1, stepVersions: [2], status: "active" });
    expect(await listVersions(diagramId)).toHaveLength(versions);
    expect(await listMessages(diagramId)).toHaveLength(msgs);
  });

  test("끝나지 않은 글 학습은 처음부터 다시로 지우지 않는다", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuideStage(userId, "shop", "sequence");
    const run = (await getGuideRun(diagramId))!;
    await saveGuideRun({ ...run, step: 1, stepVersions: [2], status: "active" });
    const versions = (await listVersions(diagramId)).length;
    const msgs = (await listMessages(diagramId)).length;
    await expect(restartTextStage(userId, diagramId)).rejects.toThrow("학습을 마친 뒤에 처음부터 다시 할 수 있어요.");
    expect(await getGuideRun(diagramId)).toMatchObject({ step: 1, stepVersions: [2], status: "active" });
    expect(await listVersions(diagramId)).toHaveLength(versions);
    expect(await listMessages(diagramId)).toHaveLength(msgs);
  });

  test("처음부터 다시는 구성도 학습 다이어그램과 남의 구성도를 거절한다", async () => {
    const userId = await makeUser();
    const infra = await startGuide(userId, "shop", "onprem");
    await expect(restartTextStage(userId, infra.diagramId)).rejects.toBeInstanceOf(ValidationError);
    const { diagramId } = await startGuideStage(userId, "shop", "flow");
    await expect(restartTextStage(await makeUser(), diagramId)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("그만둔 글 학습은 처음부터 다시로 되살리지 않는다", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuideStage(userId, "shop", "sequence");
    await quitGuide(userId, diagramId);
    const versions = (await listVersions(diagramId)).length;
    const msgs = (await listMessages(diagramId)).length;
    await expect(restartTextStage(userId, diagramId)).rejects.toThrow("이미 그만둔 학습이에요.");
    expect(await getGuideRun(diagramId)).toMatchObject({ status: "quit" });
    expect(await listVersions(diagramId)).toHaveLength(versions);
    expect(await listMessages(diagramId)).toHaveLength(msgs);
  });

  test("quitGuide 는 글 단계도 그만두게 한다", async () => {
    const userId = await makeUser();
    const { diagramId } = await startGuideStage(userId, "shop", "state");
    await quitGuide(userId, diagramId);
    expect(await getGuideRun(diagramId)).toMatchObject({ status: "quit" });
    expect((await listMessages(diagramId)).at(-1)).toMatchObject({ role: "system", content: GUIDE_QUIT_MESSAGE });
  });
});
