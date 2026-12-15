import { CCTV } from "./cctv";
import { DELIVERY } from "./delivery";
import { MESSENGER } from "./messenger";
import { RELAY } from "./relay";
import { SHOP } from "./shop";
import { SOCIAL_LOGIN } from "./sociallogin";
import { STREAMING } from "./streaming";
import { VMS } from "./vms";
import { GUIDE_ENVS, GUIDE_STAGES, type Guide, type GuideEnv, type GuideStageId, type TextGuideStage } from "./types";

export const GUIDE_LIST: readonly Guide[] = [SHOP, MESSENGER, DELIVERY, STREAMING, CCTV, VMS, SOCIAL_LOGIN, RELAY];

export function getGuide(id: string): Guide | undefined {
  return GUIDE_LIST.find((g) => g.id === id);
}

/** 대본이 있는 환경, GUIDE_ENVS 순서. */
export function guideEnvs(g: Guide): GuideEnv[] {
  return GUIDE_ENVS.filter((e) => g.variants[e] !== undefined);
}

/** 이 주제가 가진 단계, GUIDE_STAGES 순서. infra 는 환경 대본이 있을 때. */
export function guideStages(g: Guide): GuideStageId[] {
  return GUIDE_STAGES.filter((s) => (s.id === "infra" ? guideEnvs(g).length > 0 : g.textStages?.[s.id] !== undefined)).map(
    (s) => s.id,
  );
}

/** 글 단계의 대본. infra 면 undefined. */
export function textStageOf(g: Guide, stage: GuideStageId): TextGuideStage | undefined {
  return stage === "infra" ? undefined : g.textStages?.[stage];
}

export function stageDef(stage: GuideStageId): (typeof GUIDE_STAGES)[number] {
  return GUIDE_STAGES.find((s) => s.id === stage)!;
}

/** DB 의 단계 글자가 모르는 값이어도 터지지 않게, 이름을 못 찾으면 글자 그대로 돌려준다. */
export function stageTitleOf(stage: string): string {
  return GUIDE_STAGES.find((s) => s.id === stage)?.title ?? stage;
}
