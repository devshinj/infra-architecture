import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import { getGuide, textStageOf } from "@/domain/guides";
import { GUIDE_STAGES, type GuideStageId } from "@/domain/guides/types";

// 평가 문장(tests/fixtures/guide/cases*.json)이 실제 대본의 걸음을 가리키는지 본다. 실제 Clef 는 부르지 않는다.
const DIR = join(__dirname, "..", "fixtures", "guide");
const KINDS = ["match", "miss", "question", "conflict"];
const TEXT_STAGES = GUIDE_STAGES.filter((s) => s.id !== "infra").map((s) => s.id);

interface Case {
  id: string;
  guide: string;
  env?: "onprem" | "cloud";
  stage?: GuideStageId;
  step: string;
  text: string;
  expect: string;
}

const files = readdirSync(DIR).filter((f) => /^cases(-[a-z-]+)?\.json$/.test(f)).sort();
const cases: Case[] = files.flatMap((f) => JSON.parse(readFileSync(join(DIR, f), "utf8")).cases as Case[]);

function stepOf(c: Case) {
  const guide = getGuide(c.guide);
  if (!guide) return undefined;
  const stage = c.stage ?? "infra";
  if (stage === "infra") return c.env ? guide.variants[c.env]?.steps.find((s) => s.id === c.step) : undefined;
  return textStageOf(guide, stage)?.steps.find((s) => s.id === c.step);
}

describe("평가 문장", () => {
  test("모든 사례가 대본의 걸음을 찾는다(글 단계는 env 없이 stage 로)", () => {
    for (const c of cases) {
      expect(stepOf(c), `${c.id} → ${c.guide}/${c.stage ?? c.env}/${c.step}`).toBeDefined();
      if (c.stage && c.stage !== "infra") expect(c.env, `${c.id} 글 단계는 env 가 없다`).toBeUndefined();
    }
  });

  test("expect 는 match·miss·question·conflict 중 하나", () => {
    for (const c of cases) expect(KINDS, c.id).toContain(c.expect);
  });

  test("사례 id 는 파일 전체에서 유일하다", () => {
    const ids = cases.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("문장이 비어 있지 않다", () => {
    for (const c of cases) expect(c.text.trim().length, c.id).toBeGreaterThan(0);
  });
});

describe("쇼핑몰 글 단계 평가 문장", () => {
  const shop = getGuide("shop")!;
  for (const stage of TEXT_STAGES) {
    test(`${stage}: 걸음마다 match 둘 이상, miss·question 하나 이상`, () => {
      for (const step of textStageOf(shop, stage)?.steps ?? []) {
        const of = (kind: string) => cases.filter((c) => c.guide === "shop" && c.stage === stage && c.step === step.id && c.expect === kind);
        expect(of("match").length, `${stage}/${step.id} match`).toBeGreaterThanOrEqual(2);
        expect(of("miss").length, `${stage}/${step.id} miss`).toBeGreaterThanOrEqual(1);
        expect(of("question").length, `${stage}/${step.id} question`).toBeGreaterThanOrEqual(1);
      }
    });
  }
});
