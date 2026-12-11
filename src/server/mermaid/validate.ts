import { checkMermaidWith, type MermaidCheck } from "@/domain/mermaidCheck";
import type { TextKind } from "@/domain/diagramKinds";

type Parser = (text: string) => Promise<{ diagramType: string }>;

// mermaid 는 불러올 때 window·document 가 있어야 한다. jsdom 으로 잠깐 만들고, 준비가 끝나면 전역을 지운다.
// 동시 첫 호출이 같은 준비를 기다리도록 Promise 하나를 모듈에 둔다.
let ready: Promise<Parser> | null = null;

function prepare(): Promise<Parser> {
  ready ??= (async () => {
    const { JSDOM } = await import("jsdom");
    const g = globalThis as Record<string, unknown>;
    const had = { window: "window" in g, document: "document" in g };
    const prev = { window: g.window, document: g.document };
    const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
    g.window = dom.window;
    g.document = dom.window.document;
    try {
      const { default: mermaid } = await import("mermaid");
      mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
      await mermaid.parse("flowchart TD\n A-->B"); // 데우기
      return async (t: string) => {
        const r = await mermaid.parse(t);
        return { diagramType: (r as { diagramType: string }).diagramType };
      };
    } finally {
      for (const k of ["window", "document"] as const) {
        if (had[k]) g[k] = prev[k];
        else delete g[k];
      }
    }
  })();
  ready.catch(() => {
    ready = null; // 준비에 실패하면 다음 호출이 다시 시도한다
  });
  return ready;
}

export async function validateMermaid(kind: TextKind, raw: string): Promise<MermaidCheck> {
  const parse = await prepare();
  return checkMermaidWith(parse, kind, raw);
}
