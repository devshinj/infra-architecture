import type { Mermaid } from "mermaid";

import { LIGHT_TOKENS, type ExportBackground } from "@/canvas/exportImage";
import { checkMermaidWith, type MermaidCheck } from "@/domain/mermaidCheck";
import type { TextKind } from "@/domain/diagramKinds";

/**
 * 브라우저에서 mermaid 를 처음 쓸 때만 import() 한다(정적 import 금지: 구성도 화면 번들에 들어가면 안 된다).
 * 서버 쪽 검사(src/server/mermaid)는 jsdom 을 쓰므로 여기서 가져오지 않는다.
 */

let loading: Promise<Mermaid> | null = null;
let initializedFor: ExportBackground | null = null;
let seq = 0;

function load(): Promise<Mermaid> {
  loading ??= import("mermaid").then((m) => m.default).catch((e: unknown) => {
    loading = null; // 다음에 다시 시도한다
    throw e;
  });
  return loading;
}

/** 색은 CSS 토큰에서 읽는다(밝은 쪽은 내보내기와 같은 LIGHT_TOKENS). */
function tokens(theme: ExportBackground): { get: (name: string) => string; font: string } {
  const css = getComputedStyle(document.documentElement);
  const get = (name: string) => (theme === "light" ? LIGHT_TOKENS[name] : css.getPropertyValue(name).trim()) ?? "";
  const font = css.getPropertyValue("--font-body").trim() || "sans-serif";
  return { get, font };
}

async function ready(theme: ExportBackground): Promise<Mermaid> {
  const mermaid = await load();
  if (initializedFor !== theme) {
    const { get, font } = tokens(theme);
    const text = get("--text-primary");
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      fontFamily: font,
      // 글자 상자 안에 HTML 을 넣지 않는다: PNG 로 바꿀 때 캔버스가 막히지 않게 한다.
      htmlLabels: false,
      themeVariables: {
        darkMode: theme === "dark",
        background: get("--bg-canvas"),
        fontFamily: font,
        primaryColor: get("--bg-node"),
        primaryTextColor: text,
        primaryBorderColor: get("--line-node"),
        secondaryColor: get("--bg-panel-raised"),
        tertiaryColor: get("--bg-panel"),
        lineColor: get("--text-secondary"),
        textColor: text,
        noteBkgColor: get("--bg-panel-raised"),
        noteTextColor: text,
        noteBorderColor: get("--line-node"),
      },
    });
    initializedFor = theme;
  }
  return mermaid;
}

/** 그리다 실패하면 mermaid 가 문서 body 에 임시 오류 요소(id, d+id)를 남긴다. 치운다. */
function removeLeftovers(id: string) {
  document.getElementById(id)?.remove();
  document.getElementById(`d${id}`)?.remove();
}

export async function renderMermaid(text: string, theme: ExportBackground): Promise<{ svg: string }> {
  const mermaid = await ready(theme);
  const id = `infrasketch-mmd-${++seq}`;
  try {
    const { svg } = await mermaid.render(id, text);
    return { svg };
  } finally {
    removeLeftovers(id);
  }
}

export async function checkMermaidClient(kind: TextKind, raw: string): Promise<MermaidCheck> {
  const mermaid = await ready("dark");
  return checkMermaidWith((t) => mermaid.parse(t), kind, raw);
}
