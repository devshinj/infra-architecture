import { and, desc, eq, ne } from "drizzle-orm";
import { cache } from "react";

import { db, type Tx } from "@/db/client";
import type { DiagramKind } from "@/domain/diagramKinds";
import { diagrams, guideRuns, projects, type GuideMark } from "@/db/schema";
import { courseRows, type CourseRow } from "@/domain/guides/course";
import { getGuide, textStageOf } from "@/domain/guides";
import { learnBadge } from "@/domain/guides/progress";
import type { Guide, GuideEnv, GuideStageId } from "@/domain/guides/types";
import { guideView } from "@/domain/guides/view";
import { ValidationError } from "@/server/projects";

export interface GuideRun {
  diagramId: string;
  guideId: string;
  env: GuideEnv | null;
  stage: GuideStageId;
  step: number;
  stepVersions: number[];
  envVersion: number | null;
  /** 가이드가 만든 버전의 기록(버전 번호 순). */
  marks: GuideMark[];
  status: "active" | "done" | "quit";
}

export type { GuideMark };

export const LEARNING_LOCKED_MESSAGE = "학습 중에는 바꿀 수 없어요. 학습을 그만두면 바꿀 수 있어요.";
export const GUIDE_BROKEN_MESSAGE = "가이드가 바뀌어 이어갈 수 없어요. 처음부터 다시 해 주세요.";

type Row = typeof guideRuns.$inferSelect;

function toRun(r: Row): GuideRun {
  return {
    diagramId: r.diagramId,
    guideId: r.guideId,
    env: r.env,
    stage: r.stage,
    step: r.step,
    stepVersions: r.stepVersions,
    envVersion: r.envVersion,
    marks: r.marks,
    status: r.status,
  };
}

export async function getGuideRun(diagramId: string, tx?: Tx): Promise<GuideRun | null> {
  const [row] = await (tx ?? db).select().from(guideRuns).where(eq(guideRuns.diagramId, diagramId));
  return row ? toRun(row) : null;
}

/** 새 학습을 시작한다. 이미 있는 행(그만뒀거나 끝난 것)은 처음 상태로 덮어쓴다. */
export async function createGuideRun(
  run: Pick<GuideRun, "diagramId" | "guideId" | "env"> & { stage?: GuideStageId },
  tx?: Tx,
): Promise<GuideRun> {
  const fresh = { guideId: run.guideId, env: run.env, stage: run.stage ?? "infra", step: 0, stepVersions: [], envVersion: null, marks: [], status: "active" as const };
  const [row] = await (tx ?? db)
    .insert(guideRuns)
    .values({ diagramId: run.diagramId, ...fresh })
    .onConflictDoUpdate({ target: guideRuns.diagramId, set: { ...fresh, updatedAt: new Date() } })
    .returning();
  return toRun(row);
}

export async function saveGuideRun(run: GuideRun, tx?: Tx): Promise<void> {
  await (tx ?? db)
    .update(guideRuns)
    .set({
      guideId: run.guideId,
      env: run.env,
      stage: run.stage,
      step: run.step,
      stepVersions: run.stepVersions,
      envVersion: run.envVersion,
      marks: run.marks,
      status: run.status,
      updatedAt: new Date(),
    })
    .where(eq(guideRuns.diagramId, run.diagramId));
}

function outOfRange(run: GuideRun, guides: (id: string) => Guide | undefined): boolean {
  const guide = guides(run.guideId);
  if (!guide) return true;
  if (run.stage !== "infra") {
    const text = textStageOf(guide, run.stage);
    return !text || run.step >= text.steps.length;
  }
  if (run.env === null) return run.step !== 0;
  const variant = guide.variants[run.env];
  if (!variant) return true;
  return run.step >= variant.steps.length;
}

/**
 * active 인데 대본이 없거나(getGuide) env 의 variant·글 단계 대본이 없거나 step 이 단계 수를 넘으면 quit 로 저장하고 그 상태를 돌려준다.
 * guides 는 대본 찾기로, 테스트에서만 바꾼다.
 */
export async function getLiveGuideRun(diagramId: string, tx?: Tx, guides: (id: string) => Guide | undefined = getGuide): Promise<GuideRun | null> {
  const run = await getGuideRun(diagramId, tx);
  if (!run || run.status !== "active" || !outOfRange(run, guides)) return run;
  const quit: GuideRun = { ...run, status: "quit" };
  await saveGuideRun(quit, tx);
  return quit;
}

export async function isLearning(diagramId: string): Promise<boolean> {
  return (await getLiveGuideRun(diagramId))?.status === "active";
}

/** 학습 중이면 ValidationError(LEARNING_LOCKED_MESSAGE). */
export async function assertNotLearning(diagramId: string): Promise<void> {
  if (await isLearning(diagramId)) throw new ValidationError(LEARNING_LOCKED_MESSAGE);
}

/** 이 사용자의 그 주제·단계 학습 중 그만두지 않은 것 가운데 가장 최근에 움직인 구성도. 없으면 null. */
export async function findStageRun(userId: string, guideId: string, stage: GuideStageId): Promise<{ diagramId: string; projectId: string } | null> {
  const [row] = await db
    .select({ diagramId: guideRuns.diagramId, projectId: projects.id })
    .from(guideRuns)
    .innerJoin(diagrams, eq(diagrams.id, guideRuns.diagramId))
    .innerJoin(projects, eq(projects.id, diagrams.projectId))
    .where(and(eq(projects.ownerId, userId), eq(guideRuns.guideId, guideId), eq(guideRuns.stage, stage), ne(guideRuns.status, "quit")))
    .orderBy(desc(guideRuns.updatedAt))
    .limit(1);
  return row ?? null;
}

/** 한 요청 안에서는 한 번만 읽는다(앱 셸 배지와 화면이 같은 목록을 쓴다). 요청 밖(시험)에서는 React cache 가 그대로 통과시킨다. */
export const listGuideRuns = cache(async (userId: string): Promise<(GuideRun & { projectId: string; diagramName: string; kind: DiagramKind; updatedAt: Date })[]> => {
  const rows = await db
    .select({ run: guideRuns, projectId: projects.id, diagramName: diagrams.name, kind: diagrams.kind })
    .from(guideRuns)
    .innerJoin(diagrams, eq(diagrams.id, guideRuns.diagramId))
    .innerJoin(projects, eq(projects.id, diagrams.projectId))
    .where(eq(projects.ownerId, userId));
  return rows.map((r) => ({ ...toRun(r.run), projectId: r.projectId, diagramName: r.diagramName, kind: r.kind, updatedAt: r.run.updatedAt }));
});

/**
 * 사이드바 학습 배지: 학습 중인 구성도 id → "학습 3/12". 앱 셸이 페이지마다 부르므로, 진행 상태를 못 읽어도
 * (마이그레이션 전 등) 셸을 막지 않는다: 오류를 남기고 배지 없이(빈 Map) 그린다. load 는 테스트에서만 바꾼다.
 */
export async function learnBadges(userId: string, load: (userId: string) => Promise<GuideRun[]> = listGuideRuns): Promise<Map<string, string>> {
  const badges = new Map<string, string>();
  let runs: GuideRun[];
  try {
    runs = await load(userId);
  } catch (err) {
    console.error("[guide] learn badges failed", err);
    return badges;
  }
  for (const r of runs) {
    const guide = r.status === "active" ? getGuide(r.guideId) : undefined;
    if (guide) badges.set(r.diagramId, learnBadge(guideView(r, guide)));
  }
  return badges;
}

type ListedRun = Awaited<ReturnType<typeof listGuideRuns>>[number];

/** 한 주제의 학습 과정 줄. 이미 읽은 run 목록에서 그 주제 것만 골라 만든다(단계가 둘 미만이거나 주제를 모르면 null). */
export function courseFromRuns(guideId: string, runs: ListedRun[]): CourseRow[] | null {
  const guide = getGuide(guideId);
  if (!guide) return null;
  return courseRows(
    guide,
    runs
      .filter((r) => r.guideId === guideId)
      .map((r) => ({ stage: r.stage, status: r.status, diagramId: r.diagramId, href: `/p/${r.projectId}/d/${r.diagramId}`, updatedAt: r.updatedAt, view: guideView(r, guide) })),
  );
}

/**
 * 구성도 화면의 학습 과정 줄. 학습 배지처럼 읽지 못해도(마이그레이션 전 등) 화면을 막지 않는다: 오류를 남기고 null(줄 없이) 로 돌려준다.
 * current: 이 요청에서 방금 getLiveGuideRun 이 읽거나 quit 로 바꾼 그 구성도의 상태. 목록이 그보다 먼저 읽혔어도(요청 안 공유) 그 구성도 줄은 이 상태를 따른다.
 * load 는 테스트에서만 바꾼다.
 */
export async function courseFor(
  userId: string,
  guideId: string,
  current?: { diagramId: string; status: GuideRun["status"] },
  load: (userId: string) => Promise<ListedRun[]> = listGuideRuns,
): Promise<CourseRow[] | null> {
  try {
    const runs = await load(userId);
    return courseFromRuns(guideId, current ? runs.map((r) => (r.diagramId === current.diagramId ? { ...r, status: current.status } : r)) : runs);
  } catch (err) {
    console.error("[guide] course failed", err);
    return null;
  }
}
