import type { DiagramKind } from "@/domain/diagramKinds";
import type { ShareCounts } from "@/domain/share";

/** 인프라는 "노드 N · 연결 N · 흐름 N", 글 종류는 "N줄". */
export function summaryText(kind: DiagramKind, c: ShareCounts): string {
  return kind === "infra" ? `노드 ${c.nodes} · 연결 ${c.edges} · 흐름 ${c.flows}` : `${c.lines}줄`;
}

/** "M월 D일까지 받을 수 있어요" (한국 시간 기준). */
export function expiresText(d: Date): string {
  const p = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).formatToParts(d);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${get("month")}월 ${get("day")}일까지 받을 수 있어요`;
}
