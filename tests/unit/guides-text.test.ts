import { describe, expect, test } from "vitest";

import { kindDef, type TextKind } from "@/domain/diagramKinds";
import { guideStages, stageDef } from "@/domain/guides";
import { findConflict, keywordMatch, looksLikeQuestion, normalizeUtterance } from "@/domain/guides/judge";
import { SHOP } from "@/domain/guides/shop";
import { SHOP_ER_ENTITY } from "@/domain/guides/shop-er";
import { GUIDE_LIMITS, type TextGuideStage, type TextStageId } from "@/domain/guides/types";
import { validateMermaid } from "@/server/mermaid/validate";

// 쇼핑몰 글 단계 대본(업무 흐름·주고받는 순서·상태 변화·저장할 데이터)이 학습에서 그대로 쓰일 수 있는지 본다.
const TEXT_STAGES: TextStageId[] = ["flow", "sequence", "state", "er"];
const PRODUCT_NAMES = /ALB|ELB|L4|Nginx|Kafka|RDS/i;
// validateMermaid 는 처음 부를 때 jsdom·mermaid 를 불러 느리다.
const SLOW = 30_000;

const len = (s: string): number => [...s].length;
const stageOf = (id: TextStageId): TextGuideStage => {
  const s = SHOP.textStages?.[id];
  if (!s) throw new Error(`쇼핑몰 ${id} 단계 대본이 없어요`);
  return s;
};
const lastText = (id: TextStageId): string => stageOf(id).steps.at(-1)!.text;

test("쇼핑몰 단계는 업무 흐름부터 저장할 데이터까지 다섯", () => {
  expect(guideStages(SHOP)).toEqual(["flow", "infra", "sequence", "state", "er"]);
});

describe.each(TEXT_STAGES)("쇼핑몰 글 단계 %s", (id) => {
  const kind = stageDef(id).kind as TextKind;

  test("걸음은 4~6개이고 id 가 서로 다르다", () => {
    const steps = stageOf(id).steps;
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.length).toBeLessThanOrEqual(6);
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
  });

  test(
    "모든 걸음 글이 문법 검사를 통과하고 정리해도 바뀌지 않는다",
    async () => {
      const header = kindDef(kind).header!;
      for (const s of stageOf(id).steps) {
        expect(s.text.split("\n")[0]!.startsWith(header), `${s.id} 머리말`).toBe(true);
        const check = await validateMermaid(kind, s.text);
        expect(check, `${s.id} 문법`).toMatchObject({ ok: true });
        if (check.ok) expect(check.text, `${s.id} 정리`).toBe(s.text);
      }
    },
    SLOW,
  );

  test("걸음마다 글이 앞 걸음과 다르다", () => {
    let prev = "";
    for (const s of stageOf(id).steps) {
      expect(s.text, s.id).not.toBe(prev);
      prev = s.text;
    }
  });

  test("글 길이 한도", () => {
    for (const s of stageOf(id).steps) {
      expect(len(s.goal), `${s.id} goal`).toBeLessThanOrEqual(GUIDE_LIMITS.goal);
      expect(len(s.say), `${s.id} say`).toBeLessThanOrEqual(GUIDE_LIMITS.say);
      expect(len(s.miss), `${s.id} miss`).toBeLessThanOrEqual(GUIDE_LIMITS.miss);
      expect((s.notes ?? []).length, `${s.id} notes`).toBeLessThanOrEqual(GUIDE_LIMITS.notes);
      for (const n of s.notes ?? []) expect(len(n.text), `${s.id} note`).toBeLessThanOrEqual(GUIDE_LIMITS.note);
    }
  });

  test("첫 메시지는 쇼핑몰을 말하고, 첫 단계가 아니면 앞 단계 요약이 있다", () => {
    const stage = stageOf(id);
    expect(stage.intro).toContain("쇼핑몰");
    expect(stage.outro.length).toBeGreaterThan(0);
    if (id === "flow") expect(stage.recap).toBeUndefined();
    else expect(stage.recap?.length ?? 0).toBeGreaterThan(0);
  });

  test("빈 키워드·충돌 조각이 없다", () => {
    for (const s of stageOf(id).steps) {
      expect(s.keywords.length, `${s.id} keywords`).toBeGreaterThan(0);
      for (const group of s.keywords) {
        expect(group.length, `${s.id} keyword group`).toBeGreaterThan(0);
        for (const k of group) expect(normalizeUtterance(k), `${s.id} keyword "${k}"`).not.toBe("");
      }
      for (const c of s.conflicts ?? []) {
        for (const p of c.pattern) expect(normalizeUtterance(p), `${s.id} conflict "${p}"`).not.toBe("");
      }
    }
  });

  test("예시는 자기 걸음 키워드에 맞고, 충돌에 걸리지 않고, 질문처럼 보이지 않는다", () => {
    for (const s of stageOf(id).steps) {
      expect(keywordMatch(s.example, s.keywords), s.id).toBe(true);
      expect(findConflict(s.example, s), s.id).toBeNull();
      expect(looksLikeQuestion(s.example), `${s.id} 질문처럼 보임`).toBe(false);
    }
  });

  test("예시는 같은 단계 다른 걸음의 키워드에는 맞지 않는다", () => {
    const steps = stageOf(id).steps;
    for (const s of steps) {
      for (const other of steps.filter((o) => o.id !== s.id)) {
        expect(keywordMatch(s.example, other.keywords), `${s.id} 예시가 ${other.id} 키워드에 맞음`).toBe(false);
      }
    }
  });

  test("제품 이름을 쓰지 않는다", () => {
    const stage = stageOf(id);
    const texts = [stage.intro, stage.recap ?? "", stage.outro];
    for (const s of stage.steps) texts.push(s.text, s.say, s.goal, s.example, s.miss, ...(s.notes ?? []).map((n) => n.text));
    for (const t of texts) expect(t).not.toMatch(PRODUCT_NAMES);
  });
});

describe("단계끼리 이름이 같다", () => {
  test("모든 단계의 마지막 글에 주문이 있다", () => {
    for (const id of TEXT_STAGES.filter((x) => x !== "er")) expect(lastText(id), id).toContain("주문");
    expect(lastText("er")).toContain(SHOP_ER_ENTITY.order);
  });

  test("주고받는 순서에 구성도 쇼핑몰 대본과 같은 이름이 있다", () => {
    for (const w of ["고객 브라우저", "주문·회원 DB", "재고", "PG사", "주문 대기열", "주문 처리기"]) expect(lastText("sequence")).toContain(w);
  });

  test("구성도 쇼핑몰 대본에 없는 옛 이름을 쓰지 않는다", () => {
    for (const id of TEXT_STAGES) {
      const stage = stageOf(id);
      const texts = [stage.intro, stage.recap ?? "", stage.outro];
      for (const s of stage.steps) texts.push(s.text, s.say, s.goal, s.example, s.miss, ...(s.notes ?? []).map((n) => n.text));
      for (const t of texts) expect(t, id).not.toMatch(/결제 대행사|메시지 ?큐|주문 DB/);
    }
  });

  test("상태 변화에 결제·배송·취소가 있다", () => {
    for (const w of ["결제", "배송", "취소"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 주문·결제·배송 엔티티가 있다", () => {
    const er = lastText("er");
    for (const name of [SHOP_ER_ENTITY.order, SHOP_ER_ENTITY.payment, SHOP_ER_ENTITY.delivery]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
  });
});
