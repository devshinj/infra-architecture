import { describe, expect, test } from "vitest";

import { VMS } from "@/domain/guides/vms";
import { VMS_ER_ENTITY } from "@/domain/guides/vms-er";
import type { TextStageId } from "@/domain/guides/types";

// 영상 관리시스템(VMS) 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => VMS.textStages![id]!.steps.at(-1)!.text;

describe("영상 관리시스템(VMS): 단계끼리 이름이 같다", () => {
  test("업무 흐름·주고받는 순서·상태 변화의 마지막 글에 승인과 반려가 있다", () => {
    for (const id of ["flow", "sequence", "state"] as const) {
      expect(lastText(id), id).toContain("승인");
      expect(lastText(id), id).toContain("반려");
    }
  });

  test("주고받는 순서에 구성도 VMS 대본의 내려받기 길(관리 서버 → 승인자 → 내보내기 서버 → 녹화 서버, 접속 기록)이 있다", () => {
    for (const w of ["뷰어 PC", "VMS 관리 서버", "반출 승인자", "내보내기 서버", "녹화 서버", "접속 기록 서버", "워터마크"]) {
      expect(lastText("sequence")).toContain(w);
    }
  });

  test("상태 변화에 승인 대기·받을 수 있음·받음·기한 지남이 있다", () => {
    for (const w of ["승인 대기", "받을 수 있음", "받음", "기한 지남"]) expect(lastText("state")).toContain(w);
  });

  test("업무 흐름과 상태 변화의 파일 보관 기한이 같다(7일)", () => {
    expect(lastText("flow")).toContain("7일");
    expect(lastText("state")).toContain("7일");
  });

  test("저장할 데이터에 신청·승인·파일이 있고, 승인과 파일은 없을 수 있다", () => {
    const er = lastText("er");
    for (const name of [VMS_ER_ENTITY.request, VMS_ER_ENTITY.approval, VMS_ER_ENTITY.file]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
    expect(er).toContain(`${VMS_ER_ENTITY.request} ||--o| ${VMS_ER_ENTITY.approval}`);
    expect(er).toContain(`${VMS_ER_ENTITY.request} ||--o| ${VMS_ER_ENTITY.file}`);
  });
});
