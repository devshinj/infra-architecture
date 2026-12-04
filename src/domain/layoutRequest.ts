/** 배치 방향: 위→아래("down") 또는 왼쪽→오른쪽("right"). 저장된 방향이 없으면 "down". */
export type LayoutDirection = "down" | "right";

/** 자동 정렬에서 고르는 것: 방향 하나, 또는 화면 비율에 가까운 쪽("fit"). */
export type ArrangeChoice = LayoutDirection | "fit";

/** 재정렬 요청 글을 읽은 결과. "flip" 은 지금 방향을 뒤집기, "unsupported" 는 못 하는 정렬(종류끼리 모으기 등). */
export type LayoutRequest = LayoutDirection | "flip" | "fit" | "unsupported";

export function isLayoutDirection(v: unknown): v is LayoutDirection {
  return v === "down" || v === "right";
}
