import { describe, expect, test } from "vitest";

import { CCTV } from "@/domain/guides/cctv";
import { CCTV_ER_ENTITY } from "@/domain/guides/cctv-er";
import type { TextStageId } from "@/domain/guides/types";

// 영상관제시스템 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => CCTV.textStages![id]!.steps.at(-1)!.text;

describe("영상관제시스템: 단계끼리 이름이 같다", () => {
  test("업무 흐름·주고받는 순서·상태 변화의 마지막 글에 경찰서와 사건 이야기가 있다", () => {
    for (const id of ["flow", "sequence"] as const) expect(lastText(id), id).toContain("경찰서 상황실");
    for (const id of ["flow", "sequence"] as const) expect(lastText(id), id).toContain("사건");
    expect(lastText("state")).toContain("경찰 대응 중");
  });

  test("주고받는 순서에 구성도 영상관제 대본의 길(관제 PC → 미디어 서버 → 녹화 서버, 일방향 전송 장비)이 있다", () => {
    for (const w of ["관제 PC", "VMS 관리 서버", "미디어 서버", "녹화 서버", "일방향 전송 장비"]) expect(lastText("sequence")).toContain(w);
  });

  test("상태 변화에 오탐·종결·영상 보존이 있다", () => {
    for (const w of ["오탐 종결", "종결", "영상 보존"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 사건·제공 기록·열람 기록 엔티티가 있다", () => {
    const er = lastText("er");
    for (const name of [CCTV_ER_ENTITY.incident, CCTV_ER_ENTITY.shareLog, CCTV_ER_ENTITY.viewLog]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
  });
});
