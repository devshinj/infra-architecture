import { expect, test } from "vitest";

import { MAX_CANVAS_AREA, MAX_CANVAS_SIDE } from "@/canvas/exportImage";
import { pngSize, svgWithBackground, textExportFileName } from "@/ui/textDiagram/exportText";

test("pngSize: 한도 안이면 2배, 큰 그림은 한 변·넓이 한도로 줄인다", () => {
  expect(pngSize(1000, 500)).toEqual({ width: 2000, height: 1000, scale: 2 });
  const big = pngSize(10_000, 1000);
  expect(big.width).toBeLessThanOrEqual(MAX_CANVAS_SIDE);
  expect(big.width * big.height).toBeLessThanOrEqual(MAX_CANVAS_AREA);
  expect(big.scale).toBeLessThan(2);
  const wide = pngSize(6000, 6000);
  expect(wide.width * wide.height).toBeLessThanOrEqual(MAX_CANVAS_AREA);
  expect(pngSize(0, 0).width).toBeGreaterThanOrEqual(1);
});

test("textExportFileName: 프로젝트-다이어그램 이름, 금지 글자는 _, 비면 기본 이름", () => {
  expect(textExportFileName("쇼핑몰", "주문: 흐름", "mmd")).toBe("쇼핑몰-주문_ 흐름.mmd");
  expect(textExportFileName(undefined, undefined, "svg")).toBe("InfraSketch-다이어그램.svg");
  expect(textExportFileName("", "  ", "png")).toBe("InfraSketch-다이어그램.png");
});

test("svgWithBackground: 흰 바탕은 #FFFFFF, 어두운 바탕은 캔버스 색으로 viewBox 전체를 칠한다", () => {
  const light = svgWithBackground('<svg viewBox="0 0 10 10"></svg>', "light");
  expect(light).toContain("#FFFFFF");
  expect(light).toMatch(/^<svg [^>]*><rect [^>]*width="10"[^>]*height="10"/);
  const dark = svgWithBackground('<svg viewBox="-5 -5 20 30" id="a"><g/></svg>', "dark");
  expect(dark).toContain('x="-5"');
  expect(dark).toContain('height="30"');
  expect(dark).not.toContain("#FFFFFF");
  expect(dark.endsWith("<g/></svg>")).toBe(true);
});

test("svgWithBackground: viewBox 가 없으면 그대로 둔다", () => {
  expect(svgWithBackground("<svg></svg>", "light")).toBe("<svg></svg>");
});
