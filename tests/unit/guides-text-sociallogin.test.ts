import { describe, expect, test } from "vitest";

import { SOCIAL_LOGIN } from "@/domain/guides/sociallogin";
import { SOCIAL_LOGIN_ER_ENTITY } from "@/domain/guides/sociallogin-er";
import type { TextStageId } from "@/domain/guides/types";

// SNS 로그인 연동 앱 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => SOCIAL_LOGIN.textStages![id]!.steps.at(-1)!.text;

describe("SNS 로그인 연동 앱: 단계끼리 이름이 같다", () => {
  test("업무 흐름과 주고받는 순서에 카카오·인가 코드·계정 연결이 있다", () => {
    for (const id of ["flow", "sequence"] as const) {
      for (const w of ["카카오", "인가 코드", "계정 연결"]) expect(lastText(id), `${id} ${w}`).toContain(w);
    }
  });

  test("주고받는 순서는 토큰 교환을 서버에서 하고, 리프레시 토큰을 토큰 저장소에 두고, 서비스 API 가 공개 키로 검증한다", () => {
    for (const w of ["클라이언트 시크릿", "토큰 저장소", "리프레시 토큰", "공개 키", "서비스 API"]) expect(lastText("sequence")).toContain(w);
  });

  test("상태 변화에 사용 중·교체됨·만료·폐기와 옛 토큰 재사용이 있다", () => {
    for (const w of ["사용 중", "교체됨", "만료", "폐기", "재사용"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 회원·소셜 계정이 있고, 제공자 회원번호가 유일 키이며 토큰은 없다", () => {
    const er = lastText("er");
    for (const name of [SOCIAL_LOGIN_ER_ENTITY.member, SOCIAL_LOGIN_ER_ENTITY.socialAccount]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
    expect(er).toContain("provider_user_id UK");
    expect(er).not.toMatch(/token/i);
  });
});
