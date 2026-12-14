import type { DiagramState } from "./types";

/** 다이어그램 종류 목록. 종류는 만들 때 정하고 바꾸지 않는다. */
export const DIAGRAM_KINDS = [
  { kind: "infra", labelKo: "구성도", copula: "예요", engine: "infra", header: null, mermaidTypes: [] },
  { kind: "sequence", labelKo: "시퀀스", copula: "예요", engine: "mermaid", header: "sequenceDiagram", mermaidTypes: ["sequence"] },
  { kind: "flowchart", labelKo: "플로우", copula: "예요", engine: "mermaid", header: "flowchart", mermaidTypes: ["flowchart", "flowchart-v2"] },
  { kind: "class", labelKo: "클래스", copula: "예요", engine: "mermaid", header: "classDiagram", mermaidTypes: ["class", "classDiagram"] },
  { kind: "state", labelKo: "상태", copula: "예요", engine: "mermaid", header: "stateDiagram-v2", mermaidTypes: ["state", "stateDiagram"] },
  { kind: "er", labelKo: "ER", copula: "이에요", engine: "mermaid", header: "erDiagram", mermaidTypes: ["er"] },
] as const satisfies readonly {
  kind: string;
  labelKo: string;
  /** "~예요"/"~이에요" — 받침에 맞춘 문구용 값(영문 ER 은 josa 판정이 어림이라 직접 둔다) */
  copula: "예요" | "이에요";
  engine: "infra" | "mermaid";
  header: string | null;
  mermaidTypes: readonly string[];
}[];

export type DiagramKind = (typeof DIAGRAM_KINDS)[number]["kind"];
export type TextKind = Exclude<DiagramKind, "infra">;

export function isDiagramKind(v: unknown): v is DiagramKind {
  return DIAGRAM_KINDS.some((k) => k.kind === v);
}

export function kindDef(kind: DiagramKind): (typeof DIAGRAM_KINDS)[number] {
  return DIAGRAM_KINDS.find((k) => k.kind === kind)!;
}

export const engineOf = (kind: DiagramKind): "infra" | "mermaid" => kindDef(kind).engine;

export const defaultDiagramName = (kind: DiagramKind): string => `새 ${kindDef(kind).labelKo}`;

/**
 * 프로젝트의 이름들(taken)과 겹치지 않는 기본 이름. 비어 있으면 「새 시퀀스」, 있으면 「새 시퀀스 2」, 3, ….
 * 겹침은 서버 검사(앞뒤 공백을 지운 이름을 lower() 로 비교)와 같은 기준으로 본다.
 */
export function freeDiagramName(kind: DiagramKind, taken: readonly string[]): string {
  const used = new Set(taken.map((n) => n.trim().toLowerCase()));
  const base = defaultDiagramName(kind);
  if (!used.has(base.toLowerCase())) return base;
  for (let i = 2; ; i++) if (!used.has(`${base} ${i}`.toLowerCase())) return `${base} ${i}`;
}

export const TEXT_MAX = 20_000;

export type TextState = { format: "mermaid"; text: string };
export type VersionState = DiagramState | TextState;

export const isTextState = (s: VersionState): s is TextState => (s as { format?: unknown }).format === "mermaid";

export const emptyTextState = (): TextState => ({ format: "mermaid", text: "" });

/** 줄 묶음(multiset) 차이로 센다. "3줄 추가, 1줄 삭제" / "3줄 추가" / "1줄 삭제". 같으면 "". */
export function lineSummary(before: string, after: string): string {
  // 빈 글은 한 줄이 아니라 줄이 없는 것으로 센다.
  const linesOf = (t: string) => (t === "" ? [] : t.split("\n"));
  const pool = new Map<string, number>();
  for (const l of linesOf(before)) pool.set(l, (pool.get(l) ?? 0) + 1);
  let added = 0;
  for (const l of linesOf(after)) {
    const n = pool.get(l) ?? 0;
    if (n > 0) pool.set(l, n - 1);
    else added++;
  }
  let removed = 0;
  for (const n of pool.values()) removed += n;
  const parts: string[] = [];
  if (added) parts.push(`${added}줄 추가`);
  if (removed) parts.push(`${removed}줄 삭제`);
  return parts.join(", ");
}
