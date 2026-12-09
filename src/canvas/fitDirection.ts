import type { LayoutDirection } from "@/domain/layoutRequest";

import type { DisplayGraph } from "./display";
import { layoutDiagram } from "./layout";

const usable = (v: number) => Number.isFinite(v) && v > 0;

/**
 * 배치 결과의 가로세로 비율(aspects)이 목표 비율(target)에 더 가까운 방향. 비율이라 로그 차이로 잰다(2배 넓음과 2배 좁음이 같은 거리).
 * 거리가 같거나 값 하나라도 0·무한·NaN 이면 지금 방향(current)을 그대로 둔다.
 */
export function closerDirection(aspects: Record<LayoutDirection, number>, target: number, current: LayoutDirection): LayoutDirection {
  if (!usable(target) || !usable(aspects.down) || !usable(aspects.right)) return current;
  const t = Math.log(target);
  const down = Math.abs(Math.log(aspects.down) - t);
  const right = Math.abs(Math.log(aspects.right) - t);
  if (down === right) return current;
  return down < right ? "down" : "right";
}

/**
 * 「화면에 맞게」: 두 방향으로 배치해 보고, 캔버스에서 실제로 보이는 영역(visible) 비율에 가까운 쪽을 고른다.
 * 보이는 크기가 0 이면(그려지기 전·숨은 캔버스) 배치하지 않고 지금 방향을 돌려준다. 고정 위치는 비울 것이므로 넣지 않는다.
 */
export async function chooseFitDirection(display: DisplayGraph, visible: { width: number; height: number }, current: LayoutDirection): Promise<LayoutDirection> {
  if (!usable(visible.width) || !usable(visible.height)) return current;
  const [down, right] = await Promise.all([layoutDiagram(display, {}, { direction: "down" }), layoutDiagram(display, {}, { direction: "right" })]);
  return closerDirection({ down: down.width / down.height, right: right.width / right.height }, visible.width / visible.height, current);
}
