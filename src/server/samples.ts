import { and, eq, inArray } from "drizzle-orm";

import { db } from "@/db/client";
import { flows } from "@/db/schema";
import { applyCommands } from "@/domain/apply";
import { EDGE_KINDS, NODE_KINDS } from "@/domain/catalog";
import type { Command } from "@/domain/commands";
import { buildSample, SAMPLE_LIST } from "@/domain/samples";
import { emptyState } from "@/domain/types";
import type { DiagramState } from "@/domain/types";
import { BUSY_MESSAGE } from "@/server/chat/busy";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "@/server/chat/lock";
import { createVersion } from "@/server/versions";

import { getOwnedInfraDiagram, ValidationError } from "./projects";
import { assertNotLearning } from "./guide/runs";

export interface SpikeGroup { id: string; group_kind: string; label: string; parent: string | null }
export interface SpikeNode { id: string; kind: string; label: string; sub?: string | null; parent: string | null; attrs?: Record<string, string | number | null> }
export interface SpikeEdge { id: string; from: string; to: string; edge_kind: string; label?: string | null }
export interface SpikeState {
  groups: Record<string, SpikeGroup>;
  nodes: Record<string, SpikeNode>;
  edges: Record<string, SpikeEdge>;
  assumptions: Record<string, string>;
}

type AddGroup = Extract<Command, { op: "add_group" }>;
type AddNode = Extract<Command, { op: "add_node" }>;
type AddEdge = Extract<Command, { op: "add_edge" }>;

const NODE_KIND_SET = new Set<string>(NODE_KINDS.map((k) => k.kind));
const EDGE_KIND_SET = new Set<string>(EDGE_KINDS.map((k) => k.kind));
const AUX_NODE_KINDS = new Set(["monitoring", "logging", "ci_cd", "bastion"]);
const EDGE_KIND_MAP: Record<string, string> = { webhook: "async", data_sync: "replication" };

export function convertSpikeScenario(raw: SpikeState): DiagramState {
  const byId = raw.groups;

  // az 그룹은 제거: 가장 가까운 비-az 조상으로 parent 를 올리고 az 라벨을 노드 attrs 에 기록한다.
  const liftParent = (p: string | null): string | null => {
    while (p !== null && byId[p]?.group_kind === "az") p = byId[p].parent;
    return p;
  };
  const azLabelOf = (p: string | null): string | null => {
    while (p !== null) {
      if (byId[p]?.group_kind === "az") return byId[p].label;
      p = byId[p]?.parent ?? null;
    }
    return null;
  };

  // 그룹은 부모 먼저 순서로 방출한다.
  const ordered: SpikeGroup[] = [];
  const placed = new Set<string>();
  const visit = (g: SpikeGroup) => {
    if (placed.has(g.id)) return;
    const p = liftParent(g.parent);
    if (p !== null) visit(byId[p]);
    placed.add(g.id);
    ordered.push(g);
  };
  Object.values(byId).filter((g) => g.group_kind !== "az").forEach(visit);

  const cmds: Command[] = [];
  for (const g of ordered) {
    cmds.push({
      op: "add_group",
      id: g.id,
      group_kind: (g.group_kind === "redundancy_pair" ? "redundancy_group" : g.group_kind) as AddGroup["group_kind"],
      label: g.label,
      parent: liftParent(g.parent),
    });
  }
  const kindOf = new Map<string, string>();
  for (const n of Object.values(raw.nodes)) {
    const kind = NODE_KIND_SET.has(n.kind) ? n.kind : "generic";
    kindOf.set(n.id, kind);
    const az = azLabelOf(n.parent);
    cmds.push({
      op: "add_node",
      id: n.id,
      kind: kind as AddNode["kind"],
      label: n.label,
      ...(n.sub ? { sub: n.sub } : {}),
      parent: liftParent(n.parent),
      attrs: { ...(n.attrs ?? {}), ...(az !== null ? { az } : {}) },
    });
  }
  for (const e of Object.values(raw.edges)) {
    const mapped = EDGE_KIND_MAP[e.edge_kind] ?? e.edge_kind;
    const touchesAux = AUX_NODE_KINDS.has(kindOf.get(e.from) ?? "") || AUX_NODE_KINDS.has(kindOf.get(e.to) ?? "");
    const edgeKind = touchesAux ? "aux" : EDGE_KIND_SET.has(mapped) ? mapped : "request";
    cmds.push({
      op: "add_edge",
      id: e.id,
      from: e.from,
      to: e.to,
      edge_kind: edgeKind as AddEdge["edge_kind"],
      ...(e.label ? { label: e.label } : {}),
    });
  }
  for (const [key, value] of Object.entries(raw.assumptions ?? {})) {
    cmds.push({ op: "set_assumption", key, value: String(value) });
  }

  const { state, errors } = applyCommands(emptyState(), cmds);
  if (errors.length > 0) {
    throw new Error(`sample conversion failed: ${errors.map((x) => `#${x.index} ${x.error}`).join("; ")}`);
  }
  return state;
}


export const SAMPLES: { id: string; title: string }[] = SAMPLE_LIST.map((s) => ({ id: s.id, title: s.title }));

function sampleOf(sampleId: string) {
  const s = SAMPLE_LIST.find((x) => x.id === sampleId);
  if (!s) throw new Error(`알 수 없는 샘플입니다: ${sampleId}`);
  return buildSample(s);
}

export function sampleState(sampleId: string): DiagramState {
  return sampleOf(sampleId).state;
}

/**
 * 샘플을 새 버전으로 넣고 흐름도 함께 넣는다(같은 트랜잭션). 흐름은 사람이 쓴 것이라 확인한 사용자 흐름으로 둔다.
 * 같은 id 의 흐름이 남아 있으면 샘플 것으로 바꾼다.
 * 대화 차례가 돌고 있으면(잠금) 넣지 않고 BUSY_MESSAGE: 차례가 끝나며 옛 상태로 샘플을 덮지 않게 한다.
 */
export async function importSample(userId: string, diagramId: string, sampleId: string): Promise<{ number: number }> {
  await getOwnedInfraDiagram(userId, diagramId);
  await assertNotLearning(diagramId);
  const { state, flows: sampleFlows } = sampleOf(sampleId);
  const locked = await withDiagramLock(
    diagramId,
    () =>
      db.transaction(async (tx) => {
        const { number } = await createVersion(diagramId, state, { source: "import", tx });
        if (sampleFlows.length > 0) {
          await tx.delete(flows).where(and(eq(flows.diagramId, diagramId), inArray(flows.key, sampleFlows.map((f) => f.id))));
          await tx.insert(flows).values(sampleFlows.map((f) => ({ diagramId, key: f.id, data: f, source: "user" as const, reviewed: true })));
        }
        return { number };
      }),
    { waitMs: USER_TURN_LOCK_WAIT_MS },
  );
  if (!locked.ok) throw new ValidationError(BUSY_MESSAGE);
  return locked.value;
}
