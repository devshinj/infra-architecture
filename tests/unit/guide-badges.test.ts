import { afterEach, expect, test, vi } from "vitest";

import { getGuide } from "@/domain/guides";
import { learnBadges, type GuideRun } from "@/server/guide/runs";

// 앱 셸(layout)이 페이지마다 부르는 사이드바 학습 배지. DB 없이 읽는 함수만 바꿔 본다.
const SHOP = getGuide("shop")!;
const run = (diagramId: string, over: Partial<GuideRun> & { updatedAt?: Date } = {}) => ({
  diagramId,
  guideId: "shop",
  env: "onprem" as const,
  step: 2,
  stepVersions: [3, 4],
  envVersion: 2,
  marks: [],
  stage: "infra" as const,
  status: "active" as const,
  projectId: "p",
  diagramName: diagramId,
  kind: "infra" as const,
  updatedAt: new Date("2026-12-01"),
  ...over,
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("active runs get a step badge; finished and quit runs get none", async () => {
  const badges = await learnBadges("u", async () => [run("a"), run("b", { status: "done" }), run("c", { status: "quit" }), run("d", { env: null, step: 0, stepVersions: [] })]);
  expect(badges).toEqual(new Map([["a", `학습 3/${SHOP.variants.onprem!.steps.length}`], ["d", "학습"]]));
});

test("the shell renders without learning badges when guide runs cannot be read", async () => {
  // 마이그레이션 전(guide_runs 없음) 등으로 못 읽어도 모든 페이지가 500 이 되지 않게 배지만 뺀다.
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  const badges = await learnBadges("u", async () => {
    throw new Error('relation "guide_runs" does not exist');
  });
  expect(badges).toEqual(new Map());
  expect(err).toHaveBeenCalledTimes(1);
});

test("글 단계 view(환경 없음)의 배지는 학습 n/N", async () => {
  const { learnBadge } = await import("@/domain/guides/progress");
  expect(learnBadge({ env: null, stage: "sequence", step: 1, total: 5, status: "active" })).toBe("학습 2/5");
});

// 학습 과정 줄(courseFor): 구성도 화면이 부른다. 못 읽어도 화면을 막지 않는다.
test("courseFor builds the stage rows of one topic from that user's runs", async () => {
  const { courseFor } = await import("@/server/guide/runs");
  const rows = await courseFor("u", "shop", undefined, async () => [
    run("a", { updatedAt: new Date("2026-12-01") }),
    run("f", { stage: "flow", env: null, step: 0, stepVersions: [], status: "done", updatedAt: new Date("2026-12-02") }),
    run("x", { guideId: "messenger" }),
  ]);
  expect(rows?.map((r) => [r.stage, r.status, r.diagramId, r.href])).toEqual([
    ["flow", "done", "f", "/p/p/d/f"],
    ["infra", "active", "a", "/p/p/d/a"],
    ["sequence", "todo", null, null],
    ["state", "todo", null, null],
    ["er", "todo", null, null],
  ]);
});

// 단계가 하나뿐인 주제는 courseRows(guide-course.test)가 본다. 지금은 여덟 주제 모두 단계가 다섯이다.
test("courseFor is null for unknown topics and unreadable runs", async () => {
  const { courseFor } = await import("@/server/guide/runs");
  expect(await courseFor("u", "nope", undefined, async () => [])).toBeNull();
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(
    await courseFor("u", "shop", undefined, async () => {
      throw new Error("boom");
    }),
  ).toBeNull();
  expect(err).toHaveBeenCalledTimes(1);
});

test("courseFor 는 이 요청에서 quit 로 바뀐 구성도 줄을, 먼저 읽은 목록이 active 여도 quit 으로 본다", async () => {
  const { courseFor } = await import("@/server/guide/runs");
  const stale = async () => [run("a")];
  expect((await courseFor("u", "shop", undefined, stale))?.[1]).toMatchObject({ stage: "infra", status: "active", diagramId: "a" });
  expect((await courseFor("u", "shop", { diagramId: "a", status: "quit" }, stale))?.[1]).toMatchObject({ stage: "infra", status: "todo", diagramId: null });
});
