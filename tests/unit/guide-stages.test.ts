import { describe, expect, test } from "vitest";

import { getGuide, guideStages, stageDef, textStageOf } from "@/domain/guides";
import { decideStep } from "@/domain/guides/judge";
import { SHOP } from "@/domain/guides/shop";
import { GUIDE_STAGES, type TextGuideStage } from "@/domain/guides/types";

const stub: TextGuideStage = { intro: "소개", steps: [], outro: "끝" };

describe("학습 단계 목록", () => {
  test("GUIDE_STAGES 순서·제목·종류", () => {
    expect(GUIDE_STAGES.map((s) => s.id)).toEqual(["flow", "infra", "sequence", "state", "er"]);
    expect(GUIDE_STAGES.map((s) => s.title)).toEqual(["업무 흐름", "시스템 구성", "주고받는 순서", "상태 변화", "저장할 데이터"]);
    expect(GUIDE_STAGES.map((s) => s.kind)).toEqual(["flowchart", "infra", "sequence", "state", "er"]);
  });

  test("글 단계 대본이 없는 주제는 시스템 구성만", () => {
    expect(guideStages({ ...getGuide("messenger")!, textStages: undefined })).toEqual(["infra"]);
  });

  test("글 단계 대본이 있으면 순서대로 끼워 넣는다", () => {
    const fake = { ...SHOP, textStages: { sequence: stub, er: stub } };
    expect(guideStages(fake)).toEqual(["infra", "sequence", "er"]);
    expect(guideStages({ ...fake, variants: {} })).toEqual(["sequence", "er"]);
  });

  test("textStageOf 는 infra 면 undefined", () => {
    const fake = { ...SHOP, textStages: { sequence: stub } };
    expect(textStageOf(fake, "infra")).toBeUndefined();
    expect(textStageOf(fake, "sequence")).toBe(stub);
    expect(textStageOf(fake, "er")).toBeUndefined();
  });

  test("stageDef 는 항목을 돌려준다", () => {
    expect(stageDef("state").kind).toBe("state");
  });

  test("decideStep 은 글 단계 단계(키워드·충돌만)도 받는다", () => {
    expect(decideStep("주문", { keywords: [["주문"]] }, { match: null, question: null })).toEqual({ kind: "match" });
  });
});
