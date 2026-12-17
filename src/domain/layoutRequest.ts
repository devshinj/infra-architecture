/** 배치 방향: 위→아래("down") 또는 왼쪽→오른쪽("right"). 저장된 방향이 없으면 "down". */
export type LayoutDirection = "down" | "right";

export type PinnedPositions = Record<string, { x: number; y: number }>;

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

// 글 조각에 나온 방향 말이 한쪽뿐이면 그 방향, 둘 다이거나 없으면 null.
function onlyDirection(part: string): LayoutDirection | null {
  const r = RIGHT_WORD.test(part);
  const d = DOWN_WORD.test(part);
  return r === d ? null : r ? "right" : "down";
}

// 가로 말과 세로 말이 함께 나온 글(규칙은 parseLayoutRequest 의 주석).
function parseBoth(text: string): LayoutRequest {
  const contrast = /말고|대신/.exec(text);
  if (contrast) {
    const after = onlyDirection(text.slice(contrast.index + contrast[0].length));
    if (after) return after;
  }
  const complaint = COMPLAINT.exec(text);
  if (complaint) {
    const before = onlyDirection(text.slice(0, complaint.index));
    const after = onlyDirection(text.slice(complaint.index));
    // 불평한 쪽의 반대 방향과 뒤에 말한 방향이 같을 때만 따른다.
    if (before && after && after !== before) return after;
  }
  return "fit";
}

/** 재정렬 요청 글을 읽는다. AI 없이 늘 같은 글에 같은 결과. */
export function parseLayoutRequest(text: string): LayoutRequest {
  if (UNSUPPORTED.test(text)) return "unsupported";
  if (FLIP.test(text)) return "flip";

  const right = RIGHT_WORD.test(text);
  const down = DOWN_WORD.test(text);
  // 가로·세로가 같이 나오면 아래 규칙으로만 정하고, 정할 수 없으면 fit.
  //  (i) "말고"·"대신"이 있으면 그 뒤에 나온 방향("가로 말고 세로로" → 세로, "세로 대신 가로로" → 가로).
  //  (ii) 불평(길어·넓어…) 앞에는 한쪽 방향 말만, 뒤에는 다른 쪽 방향 말만 있으면 그 뒤의 방향
  //       (불평 쪽의 반대와 뒤에 말한 방향이 같은 답일 때: "가로로 너무 길어서 세로로 해줘" → 세로).
  //  (iii) 그 밖("가로 세로 상관없이", "가로든 세로든")은 fit.
  if (right && down) return parseBoth(text);
  if (!right && !down) return "fit";

  const direction: LayoutDirection = right ? "right" : "down";
  if (COMPLAINT.test(text)) return direction === "right" ? "down" : "right";
  return direction;
}
