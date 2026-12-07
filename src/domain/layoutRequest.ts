/** 배치 방향: 위→아래("down") 또는 왼쪽→오른쪽("right"). 저장된 방향이 없으면 "down". */
export type LayoutDirection = "down" | "right";

/** 자동 정렬에서 고르는 것: 방향 하나, 또는 화면 비율에 가까운 쪽("fit"). */
export type ArrangeChoice = LayoutDirection | "fit";

/** 재정렬 요청 글을 읽은 결과. "flip" 은 지금 방향을 뒤집기, "unsupported" 는 못 하는 정렬(종류끼리 모으기 등). */
export type LayoutRequest = LayoutDirection | "flip" | "fit" | "unsupported";

export function isLayoutDirection(v: unknown): v is LayoutDirection {
  return v === "down" || v === "right";
}

// 종류로 모으는 요청: 못 하는 정렬이라 가장 먼저 본다. ("들" 만으로는 잡지 않는다)
const UNSUPPORTED = /끼리|종류별|모아|모으|묶어|묶으|묶는/;
// 지금 방향을 뒤집어 달라는 말.
const FLIP = /반대|돌려|뒤집/;
// 가로(왼쪽→오른쪽)를 가리키는 말.
const RIGHT_WORD = /가로|옆으로|좌우|왼쪽에서\s*오른쪽/;
// 세로(위→아래)를 가리키는 말.
const DOWN_WORD = /세로|위아래|위에서\s*아래/;
// 한쪽으로 너무 커졌다는 불평.
const COMPLAINT = /길어|넓어|늘어져|퍼져/;

/** 재정렬 요청 글을 읽는다. AI 없이 늘 같은 글에 같은 결과. */
export function parseLayoutRequest(text: string): LayoutRequest {
  if (UNSUPPORTED.test(text)) return "unsupported";
  if (FLIP.test(text)) return "flip";

  const right = RIGHT_WORD.test(text);
  const down = DOWN_WORD.test(text);
  // 가로·세로가 같이 나오면 어느 쪽인지 알 수 없다.
  if (right === down) return "fit";

  const direction: LayoutDirection = right ? "right" : "down";
  if (COMPLAINT.test(text)) return direction === "right" ? "down" : "right";
  return direction;
}
