import type { DiagramKind } from "../diagramKinds";
import type { Guide, GuideEnv, GuideStageId } from "./types";
import { guideEnvs, guideStages, stageDef, stageTitleOf, textStageOf } from "./index";

export interface GuideView {
  guideId: string;
  title: string;
  /** 지금 하는 단계(구성도는 "infra"). */
  stage: GuideStageId;
  stageTitle: string;
  env: GuideEnv | null;
  envChoices: GuideEnv[];
  /** 끝낸 단계 수(= 지금 단계의 0 기준 번호). */
  step: number;
  total: number;
  status: "active" | "done" | "quit";
  current: { goal: string; example: string } | null;
}

export function guideView(
  run: { guideId: string; env: GuideEnv | null; step: number; status: "active" | "done" | "quit"; stage?: GuideStageId },
  guide: Guide,
): GuideView {
  const stage = run.stage ?? "infra";
  const text = textStageOf(guide, stage);
  const steps = text ? text.steps : run.env ? guide.variants[run.env]?.steps : undefined;
  const total = steps?.length ?? 0;
  const cur = steps && run.status === "active" && run.step < total ? steps[run.step] : undefined;
  return {
    guideId: run.guideId,
    title: guide.title,
    stage,
    stageTitle: stageTitleOf(stage),
    env: run.env,
    envChoices: text ? [] : guideEnvs(guide),
    step: run.step,
    total,
    status: run.status,
    current: cur ? { goal: cur.goal, example: cur.example } : null,
  };
}

/** 주제 고르기 화면의 카드 하나(대본 전체를 화면에 보내지 않는다). */
export interface GuideSummary {
  id: string;
  title: string;
  intro: string;
  learns: string[];
  /** 대본이 있는 환경과 그 단계 수(GUIDE_ENVS 순서). */
  envs: { env: GuideEnv; steps: number }[];
  /** 이 주제의 학습 단계(2개 이상이면 카드가 단계 줄을 그린다). */
  stages: { id: GuideStageId; title: string; kind: DiagramKind }[];
}

export function guideSummary(g: Guide): GuideSummary {
  return {
    id: g.id,
    title: g.title,
    intro: g.intro,
    learns: [...g.learns],
    envs: guideEnvs(g).map((env) => ({ env, steps: g.variants[env]!.steps.length })),
    stages: guideStages(g).map((id) => {
      const d = stageDef(id);
      return { id, title: d.title, kind: d.kind };
    }),
  };
}
