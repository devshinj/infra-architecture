import { describe, expect, test } from "vitest";

import { MESSENGER } from "@/domain/guides/messenger";
import { MESSENGER_ER_ENTITY } from "@/domain/guides/messenger-er";
import type { TextStageId } from "@/domain/guides/types";

// 메신저 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => MESSENGER.textStages![id]!.steps.at(-1)!.text;

describe("메신저: 단계끼리 이름이 같다", () => {
  test("업무 흐름과 주고받는 순서 모두 저장을 먼저 하고 푸시로 갈라진다", () => {
    for (const id of ["flow", "sequence"] as const) {
      const t = lastText(id);
      expect(t.indexOf("저장"), id).toBeGreaterThan(-1);
      expect(t.indexOf("저장"), `${id} 저장이 푸시보다 먼저`).toBeLessThan(t.indexOf("푸시"));
    }
  });

  test("주고받는 순서에 구성도 메신저 대본의 길(접속 상태 캐시 → 메시지 중계 캐시, 푸시 대기열)이 있다", () => {
    for (const w of ["메시지 저장소", "접속 상태 캐시", "메시지 중계 캐시", "푸시 대기열", "순번"]) expect(lastText("sequence")).toContain(w);
  });

  test("상태 변화에 보냄·전달됨·읽음·보내기 실패가 있다", () => {
    for (const w of ["보냄", "전달됨", "읽음", "보내기 실패"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 메시지·참여자 엔티티가 있고, 읽음은 참여자의 마지막으로 읽은 순번이다", () => {
    const er = lastText("er");
    for (const name of [MESSENGER_ER_ENTITY.message, MESSENGER_ER_ENTITY.roomMember, MESSENGER_ER_ENTITY.attachment]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
    expect(er).toContain("last_read_seq");
  });
});
