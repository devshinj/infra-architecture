import type { Command } from "./commands";
import type { DiagramState, DNode, Group } from "./types";

export type ApplyResult =
  | { ok: true; state: DiagramState }
  | { ok: false; error: string; state: DiagramState };

const fail = (state: DiagramState, error: string): ApplyResult => ({ ok: false, error, state });
const has = (o: object, k: string) => Object.hasOwn(o, k);
/** Groups, nodes and edges share one id space (selection is by id). */
const idTaken = (s: DiagramState, id: string) => has(s.groups, id) || has(s.nodes, id) || has(s.edges, id);
const parentOk = (s: DiagramState, parent: string | null) => parent === null || has(s.groups, parent);
const endpointOk = (s: DiagramState, id: string) => has(s.nodes, id) || has(s.groups, id);

/**
 * 구성도 하나에 둘 수 있는 수. 실제 구성도(큰 것이 노드 60개쯤)보다 훨씬 넉넉하다 — 명령을 되풀이해 넣어
 * 구성도를 끝없이 키우는 것을 막는 값이다(버전마다 통째로 저장되고, 배치·프롬프트도 전체를 본다).
 */
export const STATE_LIMITS = { groups: 200, nodes: 500, edges: 1500 } as const;
const full = (items: object, max: number) => Object.keys(items).length >= max;

/** add_edge 가 id 를 안 받았을 때 쓰는 규칙: e-<from>-<to>, 있으면 -2, -3… */
export function freeEdgeId(s: DiagramState, from: string, to: string): string {
  const stem = `e-${from}-${to}`;
  let id = stem;
  for (let n = 2; idTaken(s, id); n++) id = `${stem}-${n}`;
  return id;
}

export interface ApplyOptions {
  /** 지금 망 지식의 종류(key → 아무 값). 주면 여기에 없는 key(지운·숨긴 종류)의 망은 종류 없음으로 보고 AI 가 다시 붙일 수 있다. */
  netTypes?: Readonly<Record<string, unknown>>;
}

export function applyCommand(state: DiagramState, cmd: Command, opts: ApplyOptions = {}): ApplyResult {
  switch (cmd.op) {
    case "add_group": {
      if (full(state.groups, STATE_LIMITS.groups)) return fail(state, `group limit ${STATE_LIMITS.groups} reached`);
      if (idTaken(state, cmd.id)) return fail(state, `id ${cmd.id} already exists`);
      if (!parentOk(state, cmd.parent)) return fail(state, `parent ${cmd.parent} not found`);
      return {
        ok: true,
        state: {
          ...state,
          groups: { ...state.groups, [cmd.id]: { id: cmd.id, groupKind: cmd.group_kind, label: cmd.label, parent: cmd.parent } },
        },
      };
    }
    case "add_node": {
      if (full(state.nodes, STATE_LIMITS.nodes)) return fail(state, `node limit ${STATE_LIMITS.nodes} reached`);
      if (idTaken(state, cmd.id)) return fail(state, `id ${cmd.id} already exists`);
      if (!parentOk(state, cmd.parent)) return fail(state, `parent ${cmd.parent} not found`);
      const node = {
        id: cmd.id,
        kind: cmd.kind,
        label: cmd.label,
        ...(cmd.sub !== undefined ? { sub: cmd.sub } : {}),
        parent: cmd.parent,
        attrs: { ...(cmd.attrs ?? {}) },
        ...(cmd.guess === true && cmd.kind === "network_link" ? { guess: { replaced: [] } } : {}),
      };
      return { ok: true, state: { ...state, nodes: { ...state.nodes, [cmd.id]: node } } };
    }
    case "add_edge": {
      if (full(state.edges, STATE_LIMITS.edges)) return fail(state, `edge limit ${STATE_LIMITS.edges} reached`);
      if (!endpointOk(state, cmd.from)) return fail(state, `endpoint ${cmd.from} not found`);
      if (!endpointOk(state, cmd.to)) return fail(state, `endpoint ${cmd.to} not found`);
      let id = cmd.id;
      if (id === undefined) {
        // id 를 안 받은 연결은 같은 연결(방향·종류·이름이 모두 같은 것)을 다시 만들지 않는다. 이름 없음과 빈 이름은 같다.
        const name = cmd.label ?? "";
        const dup = Object.values(state.edges).some(
          (e) => e.from === cmd.from && e.to === cmd.to && e.edgeKind === cmd.edge_kind && (e.label ?? "") === name,
        );
        if (dup) return fail(state, "same edge exists");
        id = freeEdgeId(state, cmd.from, cmd.to);
      } else if (idTaken(state, id)) {
        return fail(state, `id ${id} already exists`);
      }
      const edge = { id, from: cmd.from, to: cmd.to, edgeKind: cmd.edge_kind, ...(cmd.label !== undefined ? { label: cmd.label } : {}), ...(cmd.payload !== undefined ? { payload: cmd.payload } : {}), ...(cmd.direction !== undefined ? { direction: cmd.direction } : {}), ...(cmd.medium !== undefined ? { medium: cmd.medium } : {}) };
      return { ok: true, state: { ...state, edges: { ...state.edges, [id]: edge } } };
    }
    case "update_node": {
      const node = has(state.nodes, cmd.id) ? state.nodes[cmd.id] : undefined;
      if (!node) return fail(state, `node ${cmd.id} not found`);
      if (cmd.parent !== undefined && !parentOk(state, cmd.parent)) return fail(state, `parent ${cmd.parent} not found`);
      const next = {
        ...node,
        ...(cmd.label !== undefined ? { label: cmd.label } : {}),
        ...(cmd.sub !== undefined ? { sub: cmd.sub } : {}),
        ...(cmd.parent !== undefined ? { parent: cmd.parent } : {}),
        attrs: cmd.attrs ? { ...node.attrs, ...cmd.attrs } : node.attrs,
      };
      return { ok: true, state: { ...state, nodes: { ...state.nodes, [cmd.id]: next } } };
    }
    case "update_edge": {
      const edge = has(state.edges, cmd.id) ? state.edges[cmd.id] : undefined;
      if (!edge) return fail(state, `edge ${cmd.id} not found`);
      const next = {
        ...edge,
        ...(cmd.label !== undefined ? { label: cmd.label } : {}),
        ...(cmd.edge_kind !== undefined ? { edgeKind: cmd.edge_kind } : {}),
        ...(cmd.payload !== undefined ? { payload: cmd.payload } : {}),
        ...(cmd.direction !== undefined ? { direction: cmd.direction } : {}),
        ...(cmd.medium !== undefined ? { medium: cmd.medium } : {}),
      };
      return { ok: true, state: { ...state, edges: { ...state.edges, [cmd.id]: next } } };
    }
    case "remove_node": {
      if (!has(state.nodes, cmd.id)) return fail(state, `node ${cmd.id} not found`);
      const nodes = { ...state.nodes };
      delete nodes[cmd.id];
      const edges = Object.fromEntries(Object.entries(state.edges).filter(([, e]) => e.from !== cmd.id && e.to !== cmd.id));
      return { ok: true, state: { ...state, nodes, edges } };
    }
    case "remove_edge": {
      if (!has(state.edges, cmd.id)) return fail(state, `edge ${cmd.id} not found`);
      const edges = { ...state.edges };
      delete edges[cmd.id];
      return { ok: true, state: { ...state, edges } };
    }
    case "remove_group": {
      if (!has(state.groups, cmd.id)) return fail(state, `group ${cmd.id} not found`);
      return { ok: true, state: removeGroups(state, new Set([cmd.id])) };
    }
    case "set_assumption": {
      const cur = has(state.assumptions, cmd.key) ? state.assumptions[cmd.key] : undefined;
      if (cur?.confirmed) return fail(state, `assumption ${cmd.key} is confirmed`);
      const next = { key: cmd.key, value: cmd.value, confirmed: false };
      return { ok: true, state: { ...state, assumptions: { ...state.assumptions, [cmd.key]: next } } };
    }
    case "set_zone_type": {
      const group = has(state.groups, cmd.id) ? state.groups[cmd.id] : undefined;
      if (!group) return fail(state, `group ${cmd.id} not found`);
      if (group.groupKind !== "network_zone") return fail(state, `group ${cmd.id} is not a network zone`);
      const known = !!group.netType && (!opts.netTypes || has(opts.netTypes, group.netType.key));
      if (group.netType?.source === "user" && known) return fail(state, `zone type ${cmd.id} is confirmed`);
      const next: Group = { ...group };
      if (cmd.type === null) delete next.netType;
      else next.netType = { key: cmd.type, source: "ai", confirmed: false };
      return { ok: true, state: { ...state, groups: { ...state.groups, [cmd.id]: next } } };
    }
    case "set_link_guess": {
      const node = has(state.nodes, cmd.id) ? state.nodes[cmd.id] : undefined;
      if (!node) return fail(state, `node ${cmd.id} not found`);
      const next: DNode = { ...node };
      if (cmd.guess === null) delete next.guess;
      else next.guess = cmd.guess;
      return { ok: true, state: { ...state, nodes: { ...state.nodes, [cmd.id]: next } } };
    }
    // 흐름 명령은 흐름 저장소에 적용한다(서버가 차례 끝에). 구성도는 그대로 둬 클라이언트 재생도 안전하다.
    case "add_flow":
    case "update_flow":
    case "remove_flow":
      return { ok: true, state };
  }
}

/** Removes the given groups with every descendant group and node, and every edge touching them. */
function removeGroups(state: DiagramState, ids: ReadonlySet<string>): DiagramState {
  const gone = new Set(ids);
  // Collect descendant groups until no new one appears.
  for (let grew = true; grew; ) {
    grew = false;
    for (const g of Object.values(state.groups)) {
      if (!gone.has(g.id) && g.parent !== null && gone.has(g.parent)) {
        gone.add(g.id);
        grew = true;
      }
    }
  }
  for (const n of Object.values(state.nodes)) if (n.parent !== null && gone.has(n.parent)) gone.add(n.id);
  // Groups, nodes and edges share one id space, so `gone` holds both group and node ids.
  const groups = Object.fromEntries(Object.entries(state.groups).filter(([id]) => !gone.has(id)));
  const nodes = Object.fromEntries(Object.entries(state.nodes).filter(([id]) => !gone.has(id)));
  const edges = Object.fromEntries(Object.entries(state.edges).filter(([, e]) => !gone.has(e.from) && !gone.has(e.to)));
  return { ...state, groups, nodes, edges };
}

const isEmptyGroup = (s: DiagramState, id: string) =>
  !Object.values(s.nodes).some((n) => n.parent === id) && !Object.values(s.groups).some((g) => g.parent === id);

/**
 * Removes groups in `after` that have no node and no child group, but only those that were
 * not empty in `before` (a group that was already empty, or is new, stays). Repeats inside-out,
 * so a parent emptied by pruning its children goes too. Edges touching pruned groups go with them.
 */
export function pruneEmptyGroups(before: DiagramState, after: DiagramState): DiagramState {
  let cur = after;
  for (;;) {
    const doomed = Object.keys(cur.groups).filter(
      (id) => isEmptyGroup(cur, id) && has(before.groups, id) && !isEmptyGroup(before, id),
    );
    if (doomed.length === 0) return cur;
    cur = removeGroups(cur, new Set(doomed));
  }
}

export function applyCommands(
  state: DiagramState,
  cmds: Command[],
): { state: DiagramState; errors: { index: number; error: string }[] } {
  const errors: { index: number; error: string }[] = [];
  let cur = state;
  cmds.forEach((cmd, index) => {
    const r = applyCommand(cur, cmd);
    if (r.ok) cur = r.state;
    else errors.push({ index, error: r.error });
  });
  return { state: cur, errors };
}
