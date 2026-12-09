import { expect, test } from "vitest";

import { offscreenHints, PEEK_PX, type OffscreenHint, type OffscreenTarget } from "@/canvas/offscreen";

const SIZE = { width: 1000, height: 600 };
const INSETS = { left: 100, right: 300, top: 60, bottom: 50 }; // 보이는 띠: x 100–700, y 60–550
const ext = (x: number, count = 2, label = "외부 서비스", id = "ext"): OffscreenTarget => ({ id, label, count, rect: { x, y: 200, width: 200, height: 100 } });
// 왼·오른 표시의 화면 y(아래쪽 표시는 y 가 없어 NaN).
const yOf = (h: OffscreenHint | undefined) => (h && h.side !== "bottom" ? h.y : NaN);
const at = (x: number, y = 0, zoom = 1) => ({ x, y, zoom });

test("a lane past the right edge of the strip shows one hint on the right, at the lane's height", () => {
  const hints = offscreenHints([ext(800)], at(0), SIZE, INSETS);
  expect(hints).toEqual([{ side: "right", text: "외부 서비스 2", y: 250, rect: { x: 800, y: 200, width: 200, height: 100 }, ids: ["ext"] }]);
});

test("a lane that peeks into the strip by more than PEEK_PX counts as visible", () => {
  expect(offscreenHints([ext(700 - PEEK_PX - 1)], at(0), SIZE, INSETS)).toEqual([]);
  expect(offscreenHints([ext(700 - PEEK_PX + 1)], at(0), SIZE, INSETS)).toHaveLength(1);
});

test("panned the other way, the lane hint moves to the left; zoom scales the test", () => {
  const left = offscreenHints([ext(800)], at(-1000), SIZE, INSETS);
  expect(left.map((h) => h.side)).toEqual(["left"]);
  // 줌 0.5 면 같은 묶음이 400–500 에 놓여 띠 안이다.
  expect(offscreenHints([ext(800)], at(0, 0, 0.5), SIZE, INSETS)).toEqual([]);
});

test("several lanes on one side merge into one hint with the summed node count; the height stays inside the strip", () => {
  const hints = offscreenHints([ext(800, 2, "결제", "a"), { ...ext(800, 3, "인증", "b"), rect: { x: 800, y: 2000, width: 200, height: 100 } }], at(0), SIZE, INSETS);
  expect(hints).toHaveLength(1);
  expect(hints[0]).toMatchObject({ text: "외부 서비스 5", ids: ["a", "b"] });
  expect(yOf(hints[0])).toBeLessThanOrEqual(550);
  expect(offscreenHints([ext(800, 1, "결제")], at(0), SIZE, INSETS)[0]!.text).toBe("결제 1");
});

test("no hint before the canvas has a size or when the strip is too narrow", () => {
  expect(offscreenHints([ext(800)], at(0), { width: 0, height: 0 }, INSETS)).toEqual([]);
  expect(offscreenHints([ext(800)], at(0), SIZE, { left: 480, right: 480 })).toEqual([]);
});

test("the hint slides along the strip edge to the nearest height that covers no node", () => {
  // 띠 오른쪽 가장자리 칸(x 552–692)에 노드가 y 220–280 에 있다. 묶음 가운데(250)는 막혀 위나 아래로 비킨다.
  const node = { x: 560, y: 220, width: 120, height: 60 };
  const [h] = offscreenHints([ext(800)], at(0), SIZE, INSETS, [node]);
  expect(yOf(h) + 16 <= 220 - 6 || yOf(h) - 16 >= 280 + 6).toBe(true);
  expect(Math.abs(yOf(h) - 250)).toBeLessThanOrEqual(60);
  // 칸 밖 노드는 상관없다.
  expect(yOf(offscreenHints([ext(800)], at(0), SIZE, INSETS, [{ x: 200, y: 220, width: 120, height: 60 }])[0])).toBe(250);
});

test("띠 아래로 나간 묶음은 아래쪽 표시 하나로 모이고 x 는 띠 안에 든다", () => {
  const below: OffscreenTarget = { id: "ext", label: "결제", count: 3, rect: { x: 300, y: 700, width: 200, height: 100 } };
  const [h] = offscreenHints([below], at(0), SIZE, INSETS);
  expect(h).toEqual({ side: "bottom", text: "결제 3", x: 400, rect: below.rect, ids: ["ext"] });
  // 가운데가 띠 밖이면 띠 안으로 맞춘다(너비가 띠보다 큰 묶음).
  const wide = { ...below, rect: { x: 100, y: 700, width: 20000, height: 100 } };
  const [w] = offscreenHints([wide], at(0), SIZE, INSETS);
  expect(w!.side === "bottom" && w!.x >= 100 && w!.x <= 700).toBe(true);
});

test("아래쪽 표시도 PEEK_PX 만큼 들어오면 보이는 것으로 친다", () => {
  const at_ = (y: number): OffscreenTarget => ({ id: "ext", label: "결제", count: 1, rect: { x: 300, y, width: 200, height: 100 } });
  expect(offscreenHints([at_(550 - PEEK_PX - 1)], at(0), SIZE, INSETS)).toEqual([]);
  expect(offscreenHints([at_(550 - PEEK_PX + 1)], at(0), SIZE, INSETS)).toHaveLength(1);
});

test("오른쪽으로도 아래로도 나간 묶음은 오른쪽이 먼저다", () => {
  const corner: OffscreenTarget = { id: "ext", label: "결제", count: 1, rect: { x: 800, y: 900, width: 200, height: 100 } };
  expect(offscreenHints([corner], at(0), SIZE, INSETS).map((h) => h.side)).toEqual(["right"]);
});
