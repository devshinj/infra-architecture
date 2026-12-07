import { describe, expect, test } from "vitest";
import { parseLayoutRequest, type LayoutRequest } from "@/domain/layoutRequest";

const CASES: [string, LayoutRequest][] = [
  // 사용자가 실제로 보낸 세 문장
  ["정렬을 보기쉽게 다시 해줘", "fit"],
  ["가로로 정렬", "right"],
  ["서버끼리 정렬", "unsupported"],
  // 방향
  ["옆으로 펼쳐 줘", "right"],
  ["왼쪽에서 오른쪽으로 배치해 줘", "right"],
  ["좌우로 놓아 줘", "right"],
  ["세로로 정렬해 줘", "down"],
  ["위에서 아래로 다시 배치", "down"],
  ["위아래로 정렬", "down"],
  // 불평은 반대 방향
  ["가로로 너무 길어", "down"],
  ["옆으로 너무 넓어서 보기 힘들어", "down"],
  ["세로로 너무 길어져서 다시 정렬해 줘", "right"],
  ["위아래로 늘어져 있어", "right"],
  // 뒤집기
  ["반대로 정렬해 줘", "flip"],
  ["방향 돌려서 다시 배치", "flip"],
  ["뒤집어 줘", "flip"],
  // 못 하는 것이 먼저
  ["서버끼리 가로로 정렬", "unsupported"],
  ["종류별로 모아서 정렬해 줘", "unsupported"],
  ["DB 들 묶어서 배치해 줘", "unsupported"],
  // 방향 말 없음
  ["다시 정렬", "fit"],
  ["자동 정렬", "fit"],
  ["너무 길어서 보기 힘들어 다시 정렬해 줘", "fit"],
  ["보기 좋게 다시 배치해 줘", "fit"],
  // 가로 말과 세로 말이 함께 나오는 글: 말고·대신 뒤의 말이 답
  ["가로 말고 세로로 정렬", "down"],
  ["세로 대신 가로로 정렬해 줘", "right"],
  // 불평 뒤에 반대 방향을 말하면 그 방향
  ["가로로 너무 길어서 세로로 해줘", "down"],
  ["세로로 너무 길어서 가로로 바꿔줘", "right"],
  // 어느 쪽인지 정할 수 없으면 fit
  ["가로든 세로든 알아서 정렬", "fit"],
  ["가로 세로 상관없이 너무 길어서 정렬", "fit"],
];

describe("parseLayoutRequest", () => {
  test.each(CASES)("%s → %s", (text, want) => {
    expect(parseLayoutRequest(text)).toBe(want);
  });

  test("가로와 세로가 함께 나오면 어느 쪽인지 알 수 없어 fit", () => {
    expect(parseLayoutRequest("가로 세로 상관없이 정렬")).toBe("fit");
  });
});
