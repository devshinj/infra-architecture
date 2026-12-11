import { TEXT_MAX, kindDef, type TextKind } from "./diagramKinds";

export type MermaidCheckFail =
  | { ok: false; reason: "syntax"; line?: number; message: string }
  | { ok: false; reason: "kind"; found: string }
  | { ok: false; reason: "directive" }
  | { ok: false; reason: "too_long" };
export type MermaidCheck = { ok: true; text: string } | MermaidCheckFail; // text 는 정리된 글

/** CRLF·CR → LF, 앞뒤 빈 줄 제거(줄 안의 들여쓰기는 둔다). */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/^(?:[ \t]*\n)+/, "")
    .replace(/(?:\n[ \t]*)+$/, "");
}

export type ParseFn = (text: string) => Promise<{ diagramType: string }>;

/** 순서: 정리 → 빈 글이면 ok → 길이 → 지시문(/%%\{/) → parse → 종류 대조. */
export async function checkMermaidWith(parse: ParseFn, kind: TextKind, raw: string): Promise<MermaidCheck> {
  const text = normalizeText(raw);
  if (text.trim() === "") return { ok: true, text: "" };
  if (text.length > TEXT_MAX) return { ok: false, reason: "too_long" };
  if (/%%\{/.test(text)) return { ok: false, reason: "directive" };
  let diagramType: string;
  try {
    ({ diagramType } = await parse(text));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const m = /Parse error on line (\d+)/.exec(msg);
    const message = (msg.split("\n")[0] ?? "").slice(0, 200);
    return m ? { ok: false, reason: "syntax", line: Number(m[1]), message } : { ok: false, reason: "syntax", message };
  }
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
