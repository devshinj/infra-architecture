/**
 * 한 주제의 학습 과정 줄(단계마다 지금 어디인지). 서버 화면이 쓴다: 단계 목록은 대본(index)에서 읽으므로
 * progress.ts 와 달리 클라이언트 컴포넌트가 import 하지 않는다.
 */
import type { DiagramKind } from "../diagramKinds";
import type { Guide, GuideStageId } from "./types";
import { guideStages, stageDef } from "./index";
import { stepCount } from "./progress";
import type { GuideView } from "./view";

export type CourseStatus = "todo" | "active" | "done";

export interface CourseRow {
  stage: GuideStageId;
  title: string;
  kind: DiagramKind;
  status: CourseStatus;
  /** "시작 전" · "n / N" · "환경 고르기 전" · "끝". */
  progress: string;
  diagramId: string | null;
  href: string | null;
}

export interface CourseRunInput {
  stage: GuideStageId;
  status: "active" | "done" | "quit";
  diagramId: string;
  href: string;
  updatedAt: Date;
  view: GuideView;
}

/** 단계가 둘 미만이면 줄이 필요 없어 null. 단계마다 quit 를 뺀 run 중 가장 늦게 바뀐 것을 쓴다. */
export function courseRows(guide: Guide, runs: CourseRunInput[]): CourseRow[] | null {
  const stages = guideStages(guide);
  if (stages.length < 2) return null;
  return stages.map((stage) => {
    const def = stageDef(stage);
    const run = runs
      .filter((r) => r.stage === stage && r.status !== "quit")
      .reduce<CourseRunInput | null>((best, r) => (best === null || r.updatedAt > best.updatedAt ? r : best), null);
    if (!run) return { stage, title: def.title, kind: def.kind, status: "todo", progress: "시작 전", diagramId: null, href: null };
    const c = stepCount(run.view);
    const progress = run.status === "done" ? "끝" : c ? `${c.n} / ${c.total}` : "환경 고르기 전";
    return { stage, title: def.title, kind: def.kind, status: run.status as CourseStatus, progress, diagramId: run.diagramId, href: run.href };
  });
}
