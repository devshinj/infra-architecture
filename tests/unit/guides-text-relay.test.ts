import { describe, expect, test } from "vitest";

import { RELAY } from "@/domain/guides/relay";
import { RELAY_ER_ENTITY } from "@/domain/guides/relay-er";
import type { TextStageId } from "@/domain/guides/types";

// 지자체 연계 중계시스템 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => RELAY.textStages![id]!.steps.at(-1)!.text;

describe("지자체 연계 중계시스템: 단계끼리 이름이 같다", () => {
  test("업무 흐름과 주고받는 순서에 망연계·표준 형식·통합 DB 가 있다", () => {
    for (const id of ["flow", "sequence"] as const) {
      for (const w of ["망연계", "표준 형식", "통합 DB"]) expect(lastText(id), `${id} ${w}`).toContain(w);
    }
  });

  test("주고받는 순서에 구성도 중계 대본의 길(지자체 중계 → 망연계 → 중앙 중계 → 지자체별 큐 → 통합 관리 서버)과 멱등 키가 있다", () => {
    for (const w of ["지자체 중계 서버", "망연계 서버", "중앙 중계 서버", "지자체별 큐", "통합 관리 서버", "연계 로그", "멱등 키"]) {
      expect(lastText("sequence")).toContain(w);
    }
  });

  test("상태 변화의 받음·넘김은 주고받는 순서의 연계 로그 기록과 같은 말이다", () => {
    for (const w of ["받음", "넘김"]) {
      expect(lastText("state")).toContain(`"${w}"`);
      expect(lastText("sequence")).toContain(`연계 로그 ${w}`);
    }
    for (const w of ["보관", "반영", "버림", "전송 실패"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 현황·연계 로그가 있고, 원본 키와 멱등 키가 유일 키다", () => {
    const er = lastText("er");
    for (const name of [RELAY_ER_ENTITY.status, RELAY_ER_ENTITY.log]) expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    expect(er).toContain("source_key UK");
    expect(er).toContain("idempotency_key UK");
  });
});
