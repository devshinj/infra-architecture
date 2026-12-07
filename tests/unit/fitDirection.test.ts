import { afterEach, expect, test, vi } from "vitest";

import * as layoutMod from "@/canvas/layout";
import { buildDisplayGraph, defaultDisplayOptions } from "@/canvas/display";
import { chooseFitDirection, closerDirection } from "@/canvas/fitDirection";

import { fx } from "../fixtures/spike";

vi.mock("@/canvas/layout", async (orig) => {
  const m = await orig<typeof import("@/canvas/layout")>();
  return { ...m, layoutDiagram: vi.fn(m.layoutDiagram) };
});

afterEach(() => vi.mocked(layoutMod.layoutDiagram).mockClear());

test("화면 비율에 로그 차이가 더 작은 방향을 고른다", () => {
  expect(closerDirection({ down: 0.5, right: 3 }, 1.6, "down")).toBe("right");
  expect(closerDirection({ down: 1.6, right: 0.4 }, 1.6, "right")).toBe("down");
});

test("두 방향의 로그 거리가 같으면 지금 방향을 그대로 둔다", () => {
  // ln(1.6/0.8) = ln(3.2/1.6) = ln 2
  expect(closerDirection({ down: 0.8, right: 3.2 }, 1.6, "down")).toBe("down");
  expect(closerDirection({ down: 0.8, right: 3.2 }, 1.6, "right")).toBe("right");
});

test("목표 비율이나 배치 비율이 0·무한·NaN 이면 지금 방향을 그대로 둔다", () => {
  expect(closerDirection({ down: 0.5, right: 3 }, 0, "down")).toBe("down");
  expect(closerDirection({ down: 0.5, right: 3 }, Number.NaN, "down")).toBe("down");
  expect(closerDirection({ down: 0.5, right: 3 }, Number.POSITIVE_INFINITY, "right")).toBe("right");
  expect(closerDirection({ down: 0, right: 3 }, 1.6, "down")).toBe("down");
  expect(closerDirection({ down: 0.5, right: Number.NaN }, 1.6, "right")).toBe("right");
});

test("보이는 크기가 0 이면 배치하지 않고 지금 방향을 돌려준다", async () => {
  const display = buildDisplayGraph(fx("s1"), defaultDisplayOptions(fx("s1")));
  await expect(chooseFitDirection(display, { width: 0, height: 500 }, "right")).resolves.toBe("right");
  await expect(chooseFitDirection(display, { width: 800, height: 0 }, "down")).resolves.toBe("down");
  expect(layoutMod.layoutDiagram).not.toHaveBeenCalled();
});

test("두 방향을 모두 배치해 보이는 영역 비율에 가까운 쪽을 고른다", async () => {
  const display = buildDisplayGraph(fx("s1"), defaultDisplayOptions(fx("s1")));
  const [down, right] = await Promise.all([
    layoutMod.layoutDiagram(display, {}, { direction: "down" }),
    layoutMod.layoutDiagram(display, {}, { direction: "right" }),
  ]);
  vi.mocked(layoutMod.layoutDiagram).mockClear();
  const expected = closerDirection({ down: down.width / down.height, right: right.width / right.height }, 1600 / 600, "down");
  await expect(chooseFitDirection(display, { width: 1600, height: 600 }, "down")).resolves.toBe(expected);
  expect(vi.mocked(layoutMod.layoutDiagram).mock.calls.map((c) => c[2]?.direction).sort()).toEqual(["down", "right"]);
});
