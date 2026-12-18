import { isTextState } from "@/domain/diagramKinds";
import type { DiagramKind, VersionState } from "@/domain/diagramKinds";
import type { AnyExplanation, ExplainTargetKind } from "@/domain/explain";
import type { Flow } from "@/domain/flows";
import type { LayoutDirection, PinnedPositions } from "@/domain/layoutRequest";

export type SharedFlow = { key: string; data: Flow; source: "ai" | "user"; reviewed: boolean };

export type SharedExplanation = {
  targetKind: ExplainTargetKind;
  targetId: string;
  signature: string;
  data: AnyExplanation;
};

/** 인프라는 nodes/edges/flows, 글은 lines(빈 줄 제외 줄 수), 나머지는 0. */
export type ShareCounts = { nodes: number; edges: number; flows: number; lines: number };

export type ShareSnapshot = {
  v: 1;
  name: string;
  kind: DiagramKind;
  layoutDirection: LayoutDirection;
  state: VersionState;
  flows: SharedFlow[];
  pinnedPositions: PinnedPositions;
  explanations: SharedExplanation[];
  counts: ShareCounts;
};

export const SHARE_LIMITS = { ttlDays: 7, perDiagram: 10, maxBytes: 1_048_576 } as const;

export const SHARE_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export const RECEIVED_PROJECT_NAME = "받은 구성도";

export const SHARE_MESSAGES = {
  unusable: "만료됐거나 멈춘 링크예요. 보낸 사람에게 새 링크를 부탁해 주세요",
  tooBig: "구성도가 너무 커서 공유 링크를 만들 수 없어요",
  projectGone: "고른 프로젝트가 없어요. 다른 프로젝트를 골라 주세요",
  tooManyLinks: "링크는 구성도마다 10개까지 만들 수 있어요. 안 쓰는 링크를 멈춰 주세요",
} as const;

export function countsOf(kind: DiagramKind, state: VersionState, flowCount: number): ShareCounts {
  if (kind === "infra" && !isTextState(state)) {
    return { nodes: Object.keys(state.nodes).length, edges: Object.keys(state.edges).length, flows: flowCount, lines: 0 };
  }
  const lines = isTextState(state) ? state.text.split("\n").filter((l) => l.trim() !== "").length : 0;
  return { nodes: 0, edges: 0, flows: 0, lines };
}
