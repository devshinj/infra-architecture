import { expect, test } from "vitest";

import { courseRows, type CourseRunInput } from "@/domain/guides/course";
import { getGuide } from "@/domain/guides";
import { guideView } from "@/domain/guides/view";
import type { Guide, TextGuideStep } from "@/domain/guides/types";

const SHOP = getGuide("shop")!;

const step = (id: string): TextGuideStep => ({ id, goal: `목표 ${id}`, example: `예 ${id}`, keywords: [[id]], text: "flowchart TD\nA-->B", say: "ok", miss: "다시" });
const stageOf = (n: number) => ({ intro: "i", steps: Array.from({ length: n }, (_, i) => step(`s${i}`)), outro: "o" });

// 단계가 셋(업무 흐름·시스템 구성·주고받는 순서)인 가짜 주제.
const COURSE: Guide = { ...SHOP, id: "fake", textStages: { flow: stageOf(4), sequence: stageOf(5) } };
const ONE: Guide = { ...SHOP, id: "one", textStages: undefined };

const input = (stage: CourseRunInput["stage"], over: Partial<{ status: "active" | "done" | "quit"; step: number; env: "onprem" | null; updatedAt: Date; diagramId: string }> = {}): CourseRunInput => {
  const status = over.status ?? "active";
  const env = over.env === undefined ? (stage === "infra" ? "onprem" : null) : over.env;
  return {
    stage,
    status,
    diagramId: over.diagramId ?? `${stage}-d`,
    href: `/p/x/d/${over.diagramId ?? `${stage}-d`}`,
    updatedAt: over.updatedAt ?? new Date("2026-12-01"),
    view: guideView({ guideId: "fake", env, step: over.step ?? 0, status, stage }, COURSE),
  };
};

test("단계가 하나뿐인 주제는 null", () => {
  expect(courseRows(ONE, [])).toBeNull();
});

test("run 이 없으면 모든 단계가 todo 와 시작 전", () => {
  const rows = courseRows(COURSE, [])!;
  expect(rows.map((r) => r.stage)).toEqual(["flow", "infra", "sequence"]);
  expect(rows.every((r) => r.status === "todo" && r.progress === "시작 전" && r.diagramId === null && r.href === null)).toBe(true);
  expect(rows[0]).toMatchObject({ title: "업무 흐름", kind: "flowchart" });
});

test("같은 단계 run 이 둘이면 updatedAt 이 늦은 것", () => {
  const rows = courseRows(COURSE, [
    input("flow", { diagramId: "old", updatedAt: new Date("2026-12-01") }),
    input("flow", { diagramId: "new", updatedAt: new Date("2026-12-05"), step: 1 }),
  ])!;
  expect(rows[0]).toMatchObject({ diagramId: "new", status: "active", progress: "2 / 4" });
});

test("quit 은 무시", () => {
  const rows = courseRows(COURSE, [input("flow", { status: "quit" })])!;
  expect(rows[0]).toMatchObject({ status: "todo", progress: "시작 전", diagramId: null });
});

test("구성도 환경 전이면 환경 고르기 전", () => {
  const rows = courseRows(COURSE, [input("infra", { env: null })])!;
  expect(rows[1]).toMatchObject({ status: "active", progress: "환경 고르기 전" });
});

test("글 단계 step 2 는 3 / 5, 끝나면 끝", () => {
  const rows = courseRows(COURSE, [input("sequence", { step: 2 }), input("flow", { status: "done", step: 4 })])!;
  expect(rows[2]).toMatchObject({ status: "active", progress: "3 / 5", href: "/p/x/d/sequence-d" });
  expect(rows[0]).toMatchObject({ status: "done", progress: "끝" });
});

test("DB 에 모르는 단계 글자가 있어도 guideView 는 터지지 않고 글자를 그대로 제목으로 쓴다", () => {
  const view = guideView({ guideId: "fake", env: null, step: 0, status: "active", stage: "weird" as never }, COURSE);
  expect(view).toMatchObject({ stage: "weird", stageTitle: "weird", total: 0, current: null });
});
