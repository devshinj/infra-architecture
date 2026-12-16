import { describe, expect, test } from "vitest";

import { kindDef, type TextKind } from "@/domain/diagramKinds";
import { GUIDE_LIST, guideStages, stageDef } from "@/domain/guides";
import { findConflict, keywordMatch, looksLikeQuestion, normalizeUtterance } from "@/domain/guides/judge";
import { SHOP } from "@/domain/guides/shop";
import { SHOP_ER_ENTITY } from "@/domain/guides/shop-er";
import { GUIDE_LIMITS, type Guide, type TextGuideStage, type TextStageId } from "@/domain/guides/types";
import { validateMermaid } from "@/server/mermaid/validate";

// 글 단계 대본(업무 흐름·주고받는 순서·상태 변화·저장할 데이터)이 학습에서 그대로 쓰일 수 있는지 본다.
// 글 단계가 있는 주제마다 같은 검사를 돌리고, 쇼핑몰만의 이름 검사는 아래에 따로 둔다(다른 주제는 guides-text-<주제>.test.ts).
const TEXT_STAGES: TextStageId[] = ["flow", "sequence", "state", "er"];
// 글 단계는 환경 중립이라 제품 이름을 쓰지 않는다.
const PRODUCT_NAMES = /ALB|ELB|L4|Nginx|Kafka|RDS|S3|SQS|CloudFront|ElastiCache|DynamoDB|CloudWatch|Redis|RabbitMQ|FCM|APNs|Firehose|OpenSearch|Secrets Manager|WAF|EC2/i;
/** 첫 메시지(intro)가 어느 서비스 이야기인지 드러내는 낱말. */
const TOPIC_WORD: Record<string, string> = {
  shop: "쇼핑몰",
  cctv: "영상관제",
  delivery: "배달",
  messenger: "메신저",
  relay: "중계",
  sociallogin: "로그인",
  streaming: "동영상",
  vms: "VMS",
};
/** 구성도 대본에 같은 이름이 없는 참여자(이미 있던 것만 둔다. 새로 더하지 않는다). 쇼핑몰 구성도에는 재고 서비스 노드가 따로 없다. */
const SEQUENCE_NAME_EXCEPTIONS: Record<string, string[]> = { shop: ["재고 서비스"] };
// validateMermaid 는 처음 부를 때 jsdom·mermaid 를 불러 느리다.
const SLOW = 30_000;

const len = (s: string): number => [...s].length;
const stageOf = (g: Guide, id: TextStageId): TextGuideStage => {
  const s = g.textStages?.[id];
  if (!s) throw new Error(`${g.id} ${id} 단계 대본이 없어요`);
  return s;
};
const lastText = (id: TextStageId): string => stageOf(SHOP, id).steps.at(-1)!.text;
/** 한 단계 대본의 모든 글(제품 이름·옛 이름 검사용). */
const allTexts = (stage: TextGuideStage): string[] => [
  stage.intro,
  stage.recap ?? "",
  stage.outro,
  ...stage.steps.flatMap((s) => [s.text, s.say, s.goal, s.example, s.miss, ...(s.notes ?? []).map((n) => n.text)]),
];

const TEXT_GUIDES = GUIDE_LIST.filter((g) => g.textStages !== undefined);
const CASES = TEXT_GUIDES.flatMap((g) => TEXT_STAGES.filter((id) => g.textStages?.[id]).map((id) => [g.id, id, g] as const));

test("글 단계가 있는 주제는 업무 흐름부터 저장할 데이터까지 다섯", () => {
  expect(TEXT_GUIDES.map((g) => g.id)).toContain("shop");
  for (const g of TEXT_GUIDES) expect(guideStages(g), g.id).toEqual(["flow", "infra", "sequence", "state", "er"]);
});

test("모든 주제가 첫 메시지 낱말을 가진다", () => {
  for (const g of TEXT_GUIDES) expect(TOPIC_WORD[g.id], g.id).toBeDefined();
});

// E2E 의 가짜 Clef(tests/e2e/fake-llm.ts)는 목표 글로 걸음을 찾는다. 겹치면 다른 주제의 예시로 판정한다.
test("글 단계 걸음 목표는 모든 주제·단계(구성도 포함)에서 겹치지 않는다", () => {
  const seen = new Map<string, string>();
  for (const g of GUIDE_LIST) {
    for (const [env, v] of Object.entries(g.variants)) for (const s of v?.steps ?? []) seen.set(s.goal, `${g.id}/${env}/${s.id}`);
  }
  for (const g of TEXT_GUIDES) {
    for (const id of TEXT_STAGES) {
      for (const s of g.textStages?.[id]?.steps ?? []) {
        const where = `${g.id}/${id}/${s.id}`;
        expect(seen.get(s.goal), `${where} 목표 "${s.goal}" 가 겹침`).toBeUndefined();
        seen.set(s.goal, where);
      }
    }
  }
});

describe.each(CASES)("%s 글 단계 %s", (gid, id, guide) => {
  const kind = stageDef(id).kind as TextKind;

  test("걸음은 4~6개이고 id 가 서로 다르다", () => {
    const steps = stageOf(guide, id).steps;
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps.length).toBeLessThanOrEqual(6);
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
  });

  test(
    "모든 걸음 글이 문법 검사를 통과하고 정리해도 바뀌지 않는다",
    async () => {
      const header = kindDef(kind).header!;
      for (const s of stageOf(guide, id).steps) {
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
    for (const s of stageOf(guide, id).steps) {
      expect(s.text, s.id).not.toBe(prev);
      prev = s.text;
    }
  });

  test("글 길이 한도", () => {
    for (const s of stageOf(guide, id).steps) {
      expect(len(s.goal), `${s.id} goal`).toBeLessThanOrEqual(GUIDE_LIMITS.goal);
      expect(len(s.say), `${s.id} say`).toBeLessThanOrEqual(GUIDE_LIMITS.say);
      expect(len(s.miss), `${s.id} miss`).toBeLessThanOrEqual(GUIDE_LIMITS.miss);
      expect((s.notes ?? []).length, `${s.id} notes`).toBeLessThanOrEqual(GUIDE_LIMITS.notes);
      for (const n of s.notes ?? []) expect(len(n.text), `${s.id} note`).toBeLessThanOrEqual(GUIDE_LIMITS.note);
    }
  });

  test("첫 메시지는 주제를 말하고, 첫 단계가 아니면 앞 단계 요약이 있다", () => {
    const stage = stageOf(guide, id);
    expect(stage.intro).toContain(TOPIC_WORD[gid]);
    expect(stage.outro.length).toBeGreaterThan(0);
    if (id === "flow") expect(stage.recap).toBeUndefined();
    else expect(stage.recap?.length ?? 0).toBeGreaterThan(0);
  });

  test("마지막 단계(저장할 데이터)의 끝맺음은 다섯 단계를 마쳤다고 말한다", () => {
    if (id === "er") expect(stageOf(guide, id).outro).toContain("다섯 단계");
  });

  test("빈 키워드·충돌 조각이 없다", () => {
    for (const s of stageOf(guide, id).steps) {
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
    for (const s of stageOf(guide, id).steps) {
      expect(keywordMatch(s.example, s.keywords), s.id).toBe(true);
      expect(findConflict(s.example, s), s.id).toBeNull();
      expect(looksLikeQuestion(s.example), `${s.id} 질문처럼 보임`).toBe(false);
    }
  });

  test("예시는 같은 단계 다른 걸음의 키워드에는 맞지 않는다", () => {
    const steps = stageOf(guide, id).steps;
    for (const s of steps) {
      for (const other of steps.filter((o) => o.id !== s.id)) {
        expect(keywordMatch(s.example, other.keywords), `${s.id} 예시가 ${other.id} 키워드에 맞음`).toBe(false);
      }
    }
  });

  test("제품 이름을 쓰지 않는다", () => {
    for (const t of allTexts(stageOf(guide, id))) expect(t).not.toMatch(PRODUCT_NAMES);
  });

  // 다섯 단계가 한 서비스로 읽히려면 주고받는 순서의 참여자가 구성도 대본의 이름이어야 한다.
  // 괄호 속 말(예: "채팅 서버(보내는 쪽)")은 같은 이름의 여러 대를 가르는 꼬리라 빼고 본다.
  test("주고받는 순서의 참여자 이름은 그 주제 구성도 대본에 나온다", () => {
    if (id !== "sequence") return;
    const infra = JSON.stringify(guide.variants);
    const names = [...stageOf(guide, id).steps.at(-1)!.text.matchAll(/^\s*participant \w+ as (.+)$/gm)].map((m) => m[1]!.trim());
    expect(names.length).toBeGreaterThan(0);
    for (const n of names.filter((x) => !SEQUENCE_NAME_EXCEPTIONS[gid]?.includes(x))) {
      expect(infra.includes(n.replace(/\(.*\)$/, "").trim()), `${n} 가 ${gid} 구성도 대본에 없음`).toBe(true);
    }
  });
});

describe("쇼핑몰: 단계끼리 이름이 같다", () => {
  test("모든 단계의 마지막 글에 주문이 있다", () => {
    for (const id of TEXT_STAGES.filter((x) => x !== "er")) expect(lastText(id), id).toContain("주문");
    expect(lastText("er")).toContain(SHOP_ER_ENTITY.order);
  });

  test("주고받는 순서에 구성도 쇼핑몰 대본과 같은 이름이 있다", () => {
    for (const w of ["고객 브라우저", "주문·회원 DB", "재고", "PG사", "주문 대기열", "주문 처리기"]) expect(lastText("sequence")).toContain(w);
  });

  test("구성도 쇼핑몰 대본에 없는 옛 이름을 쓰지 않는다", () => {
    for (const id of TEXT_STAGES) {
      for (const t of allTexts(stageOf(SHOP, id))) expect(t, id).not.toMatch(/결제 대행사|메시지 ?큐|주문 DB/);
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
