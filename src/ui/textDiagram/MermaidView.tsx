"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import { Loading, SkeletonLines } from "@/ui/skeleton/Skeleton";

import { renderMermaid } from "./mermaidClient";
import styles from "./textDiagram.module.css";

export const MIN_SCALE = 0.2;
export const MAX_SCALE = 4;
const STEP = 1.25;
const FIT_PADDING = 24;

type View = { x: number; y: number; k: number };
type Size = { width: number; height: number };

const clamp = (k: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, k));

/** 그림 자체 크기(viewBox). 못 읽으면 null. */
function sizeOf(svg: string): Size | null {
  const m = /<svg\b[^>]*\sviewBox\s*=\s*"\s*-?[\d.]+[\s,]+-?[\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(svg);
  const width = Number(m?.[1]);
  const height = Number(m?.[2]);
  return width > 0 && height > 0 ? { width, height } : null;
}

/**
 * Mermaid 그림 보기: 끌어서 이동, 휠·단추로 확대·축소(0.2~4배), 맞춤.
 * 그림 글(SVG)을 문서에 붙이는 곳은 아래 한 곳(그림 칸의 dangerouslySetInnerHTML)뿐이다. 그 글은 securityLevel "strict" 로
 * mermaid 가 만든 것이고, 사용자 글이나 오류 문구를 이 자리에 직접 넣지 않는다.
 */
export function MermaidView(props: {
  text: string;
  loading?: boolean;
  children?: ReactNode;
  onSvg?(svg: string | null): void;
  theme?: "dark" | "light";
  /** 바뀌면 그다음 그려지는 글을 다시 맞춘다(AI 차례가 그림을 바꿀 때). 사용자가 끌거나 확대·축소한 뒤에는 `맞춤`을 누를 때까지 보던 자리를 둔다. */
  fitKey?: number;
}) {
  const { text, loading, children, onSvg, theme = "dark", fitKey } = props;
  const [svg, setSvg] = useState<string | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const boxRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const onSvgRef = useRef(onSvg);
  onSvgRef.current = onSvg;
  const run = useRef(0);
  const fitNext = useRef(true);
  /** fitKey 가 바뀔 때의 글: 이 글이 그려지면 맞춘다. */
  const fitText = useRef<string | null>(null);
  /** 마지막 맞춤 뒤 사용자가 끌거나 확대·축소했다. */
  const touched = useRef(false);
  const drag = useRef<{ id: number; px: number; py: number; x: number; y: number } | null>(null);
  const empty = text.trim() === "";
  const size = svg ? sizeOf(svg) : null;

  // 글·테마가 바뀔 때마다 다시 그린다. 늦게 끝난 옛 그리기는 번호가 달라 버린다. 실패하면 앞 그림을 둔다.
  useEffect(() => {
    const mine = ++run.current;
    if (empty) {
      setSvg(null);
      fitNext.current = true;
      onSvgRef.current?.(null);
      return;
    }
    renderMermaid(text, theme).then(
      (r) => {
        if (run.current !== mine) return;
        if (fitText.current !== null) {
          if (fitText.current === text && !touched.current) fitNext.current = true;
          fitText.current = null;
        }
        setSvg(r.svg);
        onSvgRef.current?.(r.svg);
      },
      () => {},
    );
    const counter = run;
    return () => {
      counter.current++;
    };
  }, [text, theme, empty]);

  // 처음 값은 건너뛴다(처음 그림은 늘 맞춘다). 이 효과는 위 그리기 효과 뒤에 돌아 같은 커밋의 새 글을 잡는다.
  const lastFitKey = useRef(fitKey);
  useEffect(() => {
    if (lastFitKey.current === fitKey) return;
    lastFitKey.current = fitKey;
    fitText.current = text;
  }, [fitKey, text]);

  const fit = useCallback(() => {
    const box = boxRef.current;
    touched.current = false;
    if (!box || !size) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (w <= 0 || h <= 0) return setView({ x: 0, y: 0, k: 1 });
    const k = clamp(Math.min((w - FIT_PADDING * 2) / size.width, (h - FIT_PADDING * 2) / size.height, 1));
    setView({ x: (w - size.width * k) / 2, y: (h - size.height * k) / 2, k });
  }, [size]);

  // 처음 그려진 그림은 맞춰 보인다. 이후 글이 바뀌어도 보던 자리와 배율을 둔다.
  useLayoutEffect(() => {
    if (svg && fitNext.current) {
      fitNext.current = false;
      fit();
    }
  }, [svg, fit]);

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const box = boxRef.current;
    const v = viewRef.current;
    const k = clamp(v.k * factor);
    const px = cx ?? (box ? box.clientWidth / 2 : 0);
    const py = cy ?? (box ? box.clientHeight / 2 : 0);
    const r = k / v.k;
    touched.current = true;
    setView({ x: px - (px - v.x) * r, y: py - (py - v.y) * r, k });
  }, []);

  // 휠 확대: 페이지가 같이 스크롤되지 않게 passive 가 아닌 리스너로 건다.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = box.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, [zoomAt, svg]);

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { id: e.pointerId, px: e.clientX, py: e.clientY, x: view.x, y: view.y };
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (e.clientX !== d.px || e.clientY !== d.py) touched.current = true;
    setView((v) => ({ ...v, x: d.x + e.clientX - d.px, y: d.y + e.clientY - d.py }));
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  if (empty && !svg) {
    return loading ? (
      <Loading label="불러오는 중" className={styles.view}>
        <SkeletonLines />
      </Loading>
    ) : (
      <div className={styles.view}>{children}</div>
    );
  }

  return (
    <div className={styles.view}>
      {loading && (
        <Loading label="불러오는 중" className={styles.loading}>
          <SkeletonLines widths={["60%", "40%"]} />
        </Loading>
      )}
      <div
        ref={boxRef}
        className={styles.pan}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="img"
        aria-label="다이어그램 그림"
      >
        {svg && (
          <div
            data-testid="mermaid-stage"
            data-scale={view.k}
            className={styles.stage}
            style={{
              width: size?.width,
              height: size?.height,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
            }}
            // 붙이는 자리는 여기 하나뿐: mermaid(strict)가 만든 SVG 만 들어온다.
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>
      <div className={styles.tools} role="group" aria-label="그림 보기">
        <button type="button" className={styles.tool} aria-label="축소" onClick={() => zoomAt(1 / STEP)}>
          －
        </button>
        <button type="button" className={styles.tool} aria-label="확대" onClick={() => zoomAt(STEP)}>
          ＋
        </button>
        <button type="button" className={styles.tool} aria-label="맞춤" onClick={fit}>
          맞춤
        </button>
      </div>
    </div>
  );
}
