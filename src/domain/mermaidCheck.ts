import { TEXT_MAX, kindDef, type TextKind } from "./diagramKinds";

export type MermaidCheckFail =
  | { ok: false; reason: "syntax"; line?: number; message: string }
  | { ok: false; reason: "kind"; found: string }
  | { ok: false; reason: "directive" }
  | { ok: false; reason: "too_long" };
export type MermaidCheck = { ok: true; text: string } | MermaidCheckFail; // text 는 정리된 글

const blank = (s: string, from: number, to: number) => {
  for (let i = from; i < to; i++) if (s[i] !== " " && s[i] !== "\t") return false;
  return true;
};

/** CRLF·CR → LF, 앞뒤 빈 줄 제거(줄 안의 들여쓰기는 둔다). 정규식 역추적 없이 한 번씩만 훑는다. */
export function normalizeText(raw: string): string {
  const s = raw.replace(/\r\n?/g, "\n");
  let start = 0;
  for (;;) {
    const nl = s.indexOf("\n", start);
    if (nl < 0 || !blank(s, start, nl)) break;
    start = nl + 1;
  }
  let end = s.length;
  for (;;) {
    const nl = s.lastIndexOf("\n", end - 1);
    if (nl < start || !blank(s, nl + 1, end)) break;
    end = nl;
  }
  return s.slice(start, end);
}

/** config 는 parse 가 읽은 지시문·frontmatter 설정. 비어 있지 않으면 거절한다. */
export type ParseFn = (text: string) => Promise<{ diagramType: string; config?: object }>;

/**
 * 순서: 정리 → 빈 글이면 ok → 길이 → 지시문(/%%\{/)·frontmatter(맨 앞 `---`) → parse → 설정 → 종류 대조.
 * frontmatter 는 title 만 있어도 통째로 거절한다(첫 줄은 머리말이어야 한다). 앞 공백·BOM 은 건너뛰고 본다.
 */
export async function checkMermaidWith(parse: ParseFn, kind: TextKind, raw: string): Promise<MermaidCheck> {
  // 정리 전 상한: CRLF 가 LF 로 줄어드는 몫(최대 2배)을 감안한다. 큰 글은 정리하지 않고 거절한다.
  if (raw.length > TEXT_MAX * 2) return { ok: false, reason: "too_long" };
  const text = normalizeText(raw);
  if (text.trim() === "") return { ok: true, text: "" };
  if (text.length > TEXT_MAX) return { ok: false, reason: "too_long" };
  if (/%%\{/.test(text) || text.trimStart().startsWith("---")) return { ok: false, reason: "directive" };
  let diagramType: string;
  let config: object | undefined;
  try {
    ({ diagramType, config } = await parse(text));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const m = /Parse error on line (\d+)/.exec(msg);
    const message = (msg.split("\n")[0] ?? "").slice(0, 200);
    return m ? { ok: false, reason: "syntax", line: Number(m[1]), message } : { ok: false, reason: "syntax", message };
  }
  if (config && Object.keys(config).length > 0) return { ok: false, reason: "directive" };
  if (!kindDef(kind).mermaidTypes.some((t) => t === diagramType)) return { ok: false, reason: "kind", found: diagramType };
  return { ok: true, text };
}

export function checkMessage(fail: MermaidCheckFail, kind: TextKind): string {
  switch (fail.reason) {
    case "syntax":
      return fail.line ? `${fail.line}번째 줄에서 문법이 맞지 않아요.` : "문법이 맞지 않아요.";
    case "kind": {
      const def = kindDef(kind);
      return `이 다이어그램은 ${def.labelKo}${def.copula}. 다른 종류는 새로 만들어 주세요.`;
    }
    case "directive":
      return "설정 지시문(%%{ }%%)은 쓸 수 없어요.";
    case "too_long":
      return "글이 너무 길어요(최대 20,000자).";
  }
}
