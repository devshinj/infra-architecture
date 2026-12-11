import { LIGHT_BACKGROUND, MAX_CANVAS_AREA, MAX_CANVAS_SIDE, PNG_PIXEL_RATIO, sanitizeFileName, type ExportBackground } from "@/canvas/exportImage";

/** Mermaid 글 다이어그램 내보내기(SVG·PNG·글). 인프라 구성도의 내보내기 상수·파일 이름 규칙을 그대로 쓴다. */

export type TextExportFormat = "png" | "svg" | "mmd";

const FALLBACK_NAME = "InfraSketch-다이어그램";
const DARK_FALLBACK = "#04090C"; // tokens.css 의 --bg-canvas
const VIEWBOX = /\sviewBox\s*=\s*"\s*(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/;
const SVG_OPEN = /^\s*(?:<\?xml[^>]*>\s*)?<svg\b[^>]*>/;

type Box = { x: number; y: number; width: number; height: number };

/** 루트 <svg> 의 viewBox. 없거나 깨졌으면 null. */
function viewBoxOf(svg: string): Box | null {
  const open = SVG_OPEN.exec(svg)?.[0];
  const m = open ? VIEWBOX.exec(open) : null;
  if (!m) return null;
  const [x, y, width, height] = [m[1], m[2], m[3], m[4]].map(Number) as [number, number, number, number];
  return [x, y, width, height].every(Number.isFinite) && width > 0 && height > 0 ? { x, y, width, height } : null;
}

function darkBackground(): string {
  const v = typeof document === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue("--bg-canvas").trim();
  return /^#[0-9a-f]{3,8}$/i.test(v) ? v : DARK_FALLBACK;
}

/** 그림 전체(viewBox)를 바탕색으로 칠한 사각형을 맨 아래에 깐다. viewBox 를 못 읽으면 그대로 돌려준다. */
export function svgWithBackground(svg: string, background: ExportBackground): string {
  const box = viewBoxOf(svg);
  const open = SVG_OPEN.exec(svg)?.[0];
  if (!box || !open) return svg;
  const fill = background === "light" ? LIGHT_BACKGROUND : darkBackground();
  const rect = `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="${fill}"/>`;
  return open + rect + svg.slice(open.length);
}

/** PNG 크기: PNG_PIXEL_RATIO 배, 한 변 MAX_CANVAS_SIDE·넓이 MAX_CANVAS_AREA 를 넘으면 비율대로 줄인다. */
export function pngSize(width: number, height: number): { width: number; height: number; scale: number } {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const scale = Math.min(PNG_PIXEL_RATIO, MAX_CANVAS_SIDE / w, MAX_CANVAS_SIDE / h, Math.sqrt(MAX_CANVAS_AREA / (w * h)));
  return { width: Math.max(1, Math.floor(w * scale)), height: Math.max(1, Math.floor(h * scale)), scale };
}

/** `<프로젝트 이름>-<다이어그램 이름>.확장자`. 한쪽이 비면 다른 쪽만, 둘 다 비면 기본 이름. */
export function textExportFileName(projectName: string | undefined, diagramName: string | undefined, ext: TextExportFormat): string {
  const parts = [projectName, diagramName].map((p) => sanitizeFileName(p ?? "")).filter((p) => p.length > 0);
  const base = parts.length > 0 ? sanitizeFileName(parts.join("-")) : FALLBACK_NAME;
  return `${base || FALLBACK_NAME}.${ext}`;
}

function save(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** 래스터로 그리려면 루트에 픽셀 크기가 있어야 한다(mermaid 는 width="100%" 를 쓴다). */
function withPixelSize(svg: string, size: { width: number; height: number }): string {
  const open = SVG_OPEN.exec(svg)?.[0] ?? "";
  const stripped = open.replace(/\s(?:width|height)\s*=\s*"[^"]*"/g, "").replace(/\sstyle\s*=\s*"[^"]*"/, "");
  return stripped.replace(/^(\s*(?:<\?xml[^>]*>\s*)?<svg)\b/, `$1 width="${size.width}" height="${size.height}"`) + svg.slice(open.length);
}

async function svgToPng(svg: string): Promise<Blob> {
  const box = viewBoxOf(svg);
  if (!box) throw new Error("그림 크기를 읽지 못했습니다");
  const size = pngSize(box.width, box.height);
  const url = URL.createObjectURL(new Blob([withPixelSize(svg, size)], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("그림을 읽지 못했습니다"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("캔버스를 쓸 수 없습니다");
    ctx.drawImage(img, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob || blob.size === 0) throw new Error("빈 그림");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 내려받게 한다. 실패하면 예외를 던진다(부르는 쪽이 사용자에게 알린다). svg 는 화면에 그려진 그림. */
export async function downloadText(svg: string, text: string, format: TextExportFormat, background: ExportBackground, fileName: string): Promise<void> {
  if (format === "mmd") return save(new Blob([text], { type: "text/plain;charset=utf-8" }), fileName);
  const withBg = svgWithBackground(svg, background);
  if (format === "svg") return save(new Blob([withBg], { type: "image/svg+xml;charset=utf-8" }), fileName);
  save(await svgToPng(withBg), fileName);
}
