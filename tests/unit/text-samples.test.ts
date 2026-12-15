import { describe, expect, test } from "vitest";

import { DIAGRAM_KINDS } from "@/domain/diagramKinds";
import { SHOP } from "@/domain/guides/shop";
import { TEXT_SAMPLES, textSamplesFor } from "@/domain/samples/text";
import { validateMermaid } from "@/server/mermaid/validate";

describe("글 다이어그램 샘플", () => {
  test("글 종류마다 샘플이 하나 이상, id 는 겹치지 않는다", () => {
    for (const k of DIAGRAM_KINDS.filter((d) => d.engine === "mermaid")) {
      expect(textSamplesFor(k.kind as never).length, k.kind).toBeGreaterThan(0);
    }
    expect(new Set(TEXT_SAMPLES.map((s) => s.id)).size).toBe(TEXT_SAMPLES.length);
  });

  test("쇼핑몰 단계 샘플은 대본 마지막 걸음 글과 같다", () => {
    for (const [id, stage] of [["shop-flow", "flow"], ["shop-sequence", "sequence"], ["shop-state", "state"], ["shop-er", "er"]] as const) {
      const steps = SHOP.textStages![stage]!.steps;
      expect(TEXT_SAMPLES.find((s) => s.id === id)!.text).toBe(steps[steps.length - 1]!.text);
    }
  });

  test.each(TEXT_SAMPLES.map((s) => [s.id, s] as const))("%s 는 검사를 통과하고 정규화해도 같다", async (_id, s) => {
    const r = await validateMermaid(s.kind, s.text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.text).toBe(s.text);
  }, 30_000);
});
