import { describe, expect, test } from "vitest";

import { STREAMING } from "@/domain/guides/streaming";
import { STREAMING_ER_ENTITY } from "@/domain/guides/streaming-er";
import type { TextStageId } from "@/domain/guides/types";

// 동영상 스트리밍 글 단계가 구성도 대본과 한 서비스로 읽히는지 본다(공통 검사는 guides-text.test.ts).
const lastText = (id: TextStageId): string => STREAMING.textStages![id]!.steps.at(-1)!.text;

describe("동영상 스트리밍: 단계끼리 이름이 같다", () => {
  test("업무 흐름·주고받는 순서·상태 변화의 마지막 글에 공개가 있다", () => {
    for (const id of ["flow", "sequence", "state"] as const) expect(lastText(id), id).toContain("공개");
  });

  test("주고받는 순서는 큰 파일을 원본 버킷에 바로 올리고, 변환은 대기열에 맡긴다(구성도 대본과 같은 길)", () => {
    for (const w of ["서명 URL", "원본 버킷", "변환 대기열", "변환 워커", "변환본 버킷", "메타데이터 DB"]) expect(lastText("sequence")).toContain(w);
  });

  test("상태 변화에 업로드 중·변환 대기·변환 중·변환 실패·비공개가 있다", () => {
    for (const w of ["업로드 중", "변환 대기", "변환 중", "변환 실패", "비공개"]) expect(lastText("state")).toContain(w);
  });

  test("저장할 데이터에 영상·변환본·변환 작업이 있고, 파일은 위치만 남긴다", () => {
    const er = lastText("er");
    for (const name of [STREAMING_ER_ENTITY.video, STREAMING_ER_ENTITY.rendition, STREAMING_ER_ENTITY.job]) {
      expect(er, name).toMatch(new RegExp(`^\\s*${name} \\{`, "m"));
    }
    expect(er).toContain("raw_key");
    expect(er).toContain("playlist_key");
  });
});
