import { describe, expect, test } from "vitest";

import { DELIVERY } from "@/domain/guides/delivery";
import { DELIVERY_ER_ENTITY } from "@/domain/guides/delivery-er";
import type { TextStageId } from "@/domain/guides/types";

// 배달앱 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => DELIVERY.textStages![id]!.steps.at(-1)!.text;

describe("배달앱: 단계끼리 이름이 같다", () => {
  test("업무 흐름·주고받는 순서·상태 변화의 마지막 글에 접수와 라이더가 있다", () => {
    for (const id of ["flow", "sequence", "state"] as const) {
      expect(lastText(id), id).toContain("접수");
      expect(lastText(id), id).toContain("라이더");
    }
  });

  test("주고받는 순서는 배차를 이벤트로 알리고 위치 캐시에서 라이더를 찾는다(구성도 대본과 같은 길)", () => {
    for (const w of ["주문 이벤트", "배차 서비스", "위치 캐시", "주문·가게 DB"]) expect(lastText("sequence")).toContain(w);
  });

  test("상태 변화에 가게 접수·라이더 배정·배달 중·주문 취소가 있다", () => {
    for (const w of ["가게 접수", "라이더 배정", "배달 중", "주문 취소"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 주문·주문 메뉴·라이더 엔티티가 있고, 라이더는 없을 수 있다", () => {
    const er = lastText("er");
    for (const name of [DELIVERY_ER_ENTITY.order, DELIVERY_ER_ENTITY.orderMenu, DELIVERY_ER_ENTITY.rider]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
    expect(er).toContain(`${DELIVERY_ER_ENTITY.rider} |o--o{ ${DELIVERY_ER_ENTITY.order}`);
  });
});
