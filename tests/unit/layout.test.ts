import { expect, test } from "vitest";

import { buildDisplayGraph, defaultDisplayOptions } from "@/canvas/display";
import { elbowRoute } from "@/canvas/elbow";
import { COLLAPSED_MAX_WIDTH, CONTENT_WIDTH, GROUP_PAD, collapsedGroupWidth, SUB_PX, azChipWidth, layoutDiagram, RIGHT_GAP_MAX, type Layout, type Rect } from "@/canvas/layout";
import { measureLayout } from "@/canvas/layoutMetrics";
import { labelViolates } from "@/canvas/restingLabels";
import { findOverlaps, PAIR_BADGE_OFFSET } from "@/canvas/overlap";
import { textWidth, truncate } from "@/canvas/text";
import { applyCommand, applyCommands } from "@/domain/apply";
import type { Command } from "@/domain/commands";
import type { DiagramState } from "@/domain/types";
import { emptyState } from "@/domain/types";
import { fx, isInExternal } from "../fixtures/spike";

const lay = (st: DiagramState, pinned: Record<string, { x: number; y: number }> = {}): Promise<Layout> =>
  layoutDiagram(buildDisplayGraph(st, defaultDisplayOptions(st)), pinned);

const rectOf = (l: Layout, id: string): Rect => l.nodes[id] ?? l.groups[id];

function onBorder(p: { x: number; y: number }, r: Rect, tol = 1): boolean {
  const insideX = p.x >= r.x - tol && p.x <= r.x + r.width + tol;
  const insideY = p.y >= r.y - tol && p.y <= r.y + r.height + tol;
  const nearV = Math.abs(p.x - r.x) <= tol || Math.abs(p.x - (r.x + r.width)) <= tol;
  const nearH = Math.abs(p.y - r.y) <= tol || Math.abs(p.y - (r.y + r.height)) <= tol;
  return (insideY && nearV) || (insideX && nearH);
}

test.each(["s1", "s2", "s3", "s4", "s5"])("spike %s lays out with zero overlaps", async (id) => {
  const l = await lay(fx(id));
  expect(findOverlaps(l)).toEqual([]);
});

test("external service groups sit right of the main flow", async () => {
  const st = fx("s1");
  const l = await lay(st);
  const ext = Object.values(st.groups)
    .filter((g) => g.groupKind === "external_service")
    .map((g) => l.groups[g.id]);
  expect(ext.length).toBeGreaterThan(0);
  const mainRight = Math.max(
    ...Object.values(st.nodes)
      .filter((n) => !isInExternal(st, n.id))
      .map((n) => l.nodes[n.id].x + l.nodes[n.id].width),
  );
  expect(ext.every((g) => g.x >= mainRight)).toBe(true);
});

test("flow goes top→down: client above fw above web above was above db (s2)", async () => {
  const l = await lay(fx("s2"));
  const y = (id: string) => l.nodes[id].y;
  expect(y("client-web")).toBeLessThan(y("fw-external"));
  expect(y("fw-external")).toBeLessThan(y("web-1"));
  expect(y("web-1")).toBeLessThan(y("was-1"));
  expect(y("was-1")).toBeLessThan(y("db-primary"));
});

test("redundancy group children sit side by side", async () => {
  const l = await lay(fx("s2"));
  expect(l.nodes["was-1"].y).toBe(l.nodes["was-2"].y);
  expect(l.nodes["was-1"].x).not.toBe(l.nodes["was-2"].x);
});

test.each(["s1", "s2", "s3", "s4", "s5"])("edge points are absolute: every edge starts on its source rect border (%s)", async (id) => {
  const st = fx(id);
  const g = buildDisplayGraph(st, defaultDisplayOptions(st));
  const l = await layoutDiagram(g, {});
  expect(l.edges.length).toBe(g.edges.length);
  const byId = new Map(g.edges.map((e) => [e.id, e]));
  for (const e of l.edges) {
    const de = byId.get(e.id)!;
    expect(e.points.length).toBeGreaterThanOrEqual(2);
    const first = e.points[0];
    const last = e.points[e.points.length - 1];
    expect(onBorder(first, rectOf(l, de.from)), `${e.id} start ${JSON.stringify(first)}`).toBe(true);
    expect(onBorder(last, rectOf(l, de.to)), `${e.id} end ${JSON.stringify(last)}`).toBe(true);
    for (let i = 1; i < e.points.length; i++) {
      const [p, q] = [e.points[i - 1], e.points[i]];
      expect(Math.abs(p.x - q.x) < 0.5 || Math.abs(p.y - q.y) < 0.5, `${e.id} segment ${i} not orthogonal`).toBe(true);
    }
  }
});

test("main flow stays top→down when an external lane is present (s1)", async () => {
  const l = await lay(fx("s1"));
  const y = (id: string) => l.nodes[id].y;
  expect(y("client-web")).toBeLessThan(y("cdn"));
  expect(y("cdn")).toBeLessThan(y("lb-l7"));
  expect(y("lb-l7")).toBeLessThan(y("k8s-ingress"));
  expect(y("k8s-ingress")).toBeLessThan(y("was-1"));
});

test.each(["s1", "s2", "s3", "s4", "s5"])("no edge runs horizontally through a group name band (%s)", async (id) => {
  const l = await lay(fx(id));
  const bad: string[] = [];
  for (const e of l.edges) {
    for (let i = 1; i < e.points.length; i++) {
      const [p, q] = [e.points[i - 1], e.points[i]];
      if (Math.abs(p.y - q.y) > 0.5) continue;
      const [x1, x2] = [Math.min(p.x, q.x), Math.max(p.x, q.x)];
      for (const g of Object.values(l.groups)) {
        if (p.y > g.y + 0.5 && p.y < g.y + 30 - 0.5 && x1 < g.x + g.width && x2 > g.x) bad.push(`${e.id}×${g.id}@${p.y}`);
      }
    }
  }
  expect(bad).toEqual([]);
});

test("redundancy members connected by an edge still sit in one row (s2 db-pair)", async () => {
  const st = fx("s2");
  const l = await lay(st);
  const p = l.nodes["db-primary"];
  const s = l.nodes["db-standby"];
  expect(p.y).toBe(s.y);
  const e = Object.values(st.edges).find(
    (x) => (x.from === "db-primary" && x.to === "db-standby") || (x.from === "db-standby" && x.to === "db-primary"),
  )!;
  const pts = l.edges.find((x) => x.id === e.id)!.points;
  expect(pts).toHaveLength(2);
  const from = l.nodes[e.from];
  const to = l.nodes[e.to];
  const cy = p.y + p.height / 2;
  const fromSide = from.x < to.x ? from.x + from.width : from.x;
  const toSide = from.x < to.x ? to.x : to.x + to.width;
  expect(pts).toEqual([{ x: fromSide, y: cy }, { x: toSide, y: cy }]);
});

test("redundancy members sit in one row (s4 aurora-cluster)", async () => {
  const l = await lay(fx("s4"));
  const ys = ["aurora-writer", "aurora-reader-1", "aurora-reader-2"].map((id) => l.nodes[id].y);
  expect(new Set(ys).size).toBe(1);
});

test("many cross edges into crowded lane nodes never throw", async () => {
  const cmds: Command[] = [
    { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null },
    { op: "add_group", id: "sub", group_kind: "subnet_private", label: "내부", parent: "vpc" },
    { op: "add_group", id: "ext", group_kind: "external_service", label: "외부", parent: null },
    { op: "add_group", id: "ext-inner", group_kind: "subnet_private", label: "외부 안쪽", parent: "ext" },
    { op: "add_node", id: "x-left", kind: "external_api", label: "왼쪽 API", parent: "ext-inner" },
    { op: "add_node", id: "x-in", kind: "external_api", label: "안쪽 API", parent: "ext-inner" },
  ];
  for (let i = 0; i < 10; i++) {
    cmds.push({ op: "add_node", id: `m${i}`, kind: "app_server", label: `APP-${i}`, parent: i % 2 ? "sub" : "vpc" });
    cmds.push({ op: "add_edge", from: `m${i}`, to: "x-in", edge_kind: "request" });
    if (i < 4) cmds.push({ op: "add_edge", from: `m${i}`, to: "x-left", edge_kind: "request" });
    if (i > 0) cmds.push({ op: "add_edge", from: `m${i - 1}`, to: `m${i}`, edge_kind: "request" });
  }
  const { state, errors } = applyCommands(emptyState(), cmds);
  expect(errors).toEqual([]);
  const g = buildDisplayGraph(state, defaultDisplayOptions(state));
  const l = await layoutDiagram(g, {});
  expect(l.edges).toHaveLength(g.edges.length);
  for (const e of l.edges) expect(e.points.length).toBeGreaterThanOrEqual(2);
  // The gap above the lane group runs out, so some edges fall back to a flagged elbow.
  expect(l.edges.some((e) => e.degraded)).toBe(true);
  // 16px 간격 때문에 꺾은선·노드 관통이 늘면 안 된다(455fd67 값: degraded 7, throughNode 10).
  expect(l.edges.filter((e) => e.degraded).length).toBeLessThanOrEqual(7);
  expect(measureLayout(l, Object.fromEntries(g.edges.map((e) => [e.id, [e.from, e.to] as [string, string]])), 16).throughNode).toBeLessThanOrEqual(10);
  expect(findOverlaps(l)).toEqual([]);
});

test("redundancy connector stays on both borders when the members land in different rows", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null },
    { op: "add_node", id: "front", kind: "app_server", label: "FRONT", parent: "vpc" },
    { op: "add_group", id: "pair", group_kind: "redundancy_group", label: "이중화", parent: "vpc" },
    { op: "add_node", id: "a", kind: "db_rdb", label: "A", parent: "pair" },
    { op: "add_node", id: "b", kind: "db_rdb", label: "B", parent: "pair" },
    { op: "add_group", id: "inner", group_kind: "subnet_private", label: "안쪽", parent: "pair" },
    { op: "add_node", id: "c", kind: "app_server", label: "C", parent: "inner" },
    { op: "add_edge", from: "front", to: "a", edge_kind: "request" },
    { op: "add_edge", from: "a", to: "c", edge_kind: "request" },
    { op: "add_edge", from: "c", to: "b", edge_kind: "request" },
    { op: "add_edge", from: "a", to: "b", edge_kind: "replication" },
  ]);
  expect(errors).toEqual([]);
  const l = await lay(state);
  // a → c → b through a nested group (not a direct member, so ELK keeps those edges) splits the row.
  expect(l.nodes.a.y).toBeLessThan(l.nodes.b.y);
  const e = l.edges.find((x) => x.id === Object.values(state.edges).find((d) => d.from === "a" && d.to === "b")!.id)!;
  expect(onBorder(e.points[0], l.nodes.a)).toBe(true);
  expect(onBorder(e.points[e.points.length - 1], l.nodes.b)).toBe(true);
  for (let i = 1; i < e.points.length; i++) {
    const [p, q] = [e.points[i - 1], e.points[i]];
    expect(Math.abs(p.x - q.x) < 0.5 || Math.abs(p.y - q.y) < 0.5).toBe(true);
  }
  expect(findOverlaps(l)).toEqual([]);
});

test("long labels truncate without overlap", async () => {
  const st = applyCommands(fx("s2"), [
    { op: "update_node", id: "was-1", label: "주문결제통합처리애플리케이션서버첫번째인스턴스입니다" },
  ]).state;
  const l = await lay(st);
  expect(l.nodes["was-1"].width).toBe(240);
  expect(l.nodes["was-1"].displayLabel.endsWith("…")).toBe(true);
  expect(findOverlaps(l)).toEqual([]);
});

test("node height is 52 and width is capped at 240", async () => {
  const st = applyCommands(fx("s2"), [
    { op: "update_node", id: "was-1", label: "주문결제통합처리애플리케이션서버첫번째인스턴스입니다" },
  ]).state;
  const l = await lay(st);
  expect(l.nodes["was-1"].width).toBe(240);
  expect(l.nodes["was-1"].height).toBe(52);
});

test("empty state and empty group", async () => {
  expect((await lay(emptyState())).edges).toEqual([]);
  const g = applyCommand(emptyState(), { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null }).state;
  const l = await lay(g);
  expect(l.groups.vpc).toMatchObject({ width: 160, height: 56 });
});

test("collapsed group renders as a 56-high box sized to its name", async () => {
  const st = fx("s2");
  const opts = { ...defaultDisplayOptions(st), collapsed: new Set(["was-pair"]) };
  const l = await layoutDiagram(buildDisplayGraph(st, opts), {});
  expect(l.groups["was-pair"]).toMatchObject({ height: 56 });
  expect(l.groups["was-pair"].width).toBeGreaterThanOrEqual(160);
  expect(l.nodes["was-1"]).toBeUndefined();
  expect(findOverlaps(l)).toEqual([]);
});

async function collapsedWith(label: string) {
  const st = fx("s2");
  const opts = { ...defaultDisplayOptions(st), collapsed: new Set(["was-pair"]) };
  const g = buildDisplayGraph(st, opts);
  g.groups["was-pair"] = { ...g.groups["was-pair"], label };
  return { l: await layoutDiagram(g, {}), n: g.groups["was-pair"].hiddenCount };
}

test("collapsed group widens to fit its name", async () => {
  const label = "운영 웹 애플리케이션 서버 영역";
  const { l, n } = await collapsedWith(label);
  expect(l.groups["was-pair"].width).toBe(collapsedGroupWidth(label, n));
  expect(l.groups["was-pair"].width).toBeGreaterThan(160);
  expect(findOverlaps(l)).toEqual([]);
});

test("collapsed group width is capped", async () => {
  const { l } = await collapsedWith("아주 긴 영역 이름 ".repeat(20));
  expect(l.groups["was-pair"].width).toBe(COLLAPSED_MAX_WIDTH);
  expect(COLLAPSED_MAX_WIDTH).toBe(320);
});

test("pinned node keeps its position and gets an elbow edge", async () => {
  const l = await lay(fx("s2"), { "was-1": { x: 900, y: 900 } });
  const was = l.nodes["was-1"];
  expect({ x: was.x, y: was.y }).toEqual({ x: 900, y: 900 });
  const st = fx("s2");
  const g = buildDisplayGraph(st, defaultDisplayOptions(st));
  const touching = g.edges.filter((e) => e.from === "was-1" || e.to === "was-1");
  expect(touching.length).toBeGreaterThan(0);
  for (const de of touching) {
    const e = l.edges.find((x) => x.id === de.id)!;
    expect(e.points).toEqual(elbowRoute(rectOf(l, de.from), rectOf(l, de.to)));
  }
  expect(l.width).toBeGreaterThanOrEqual(900 + was.width);
  expect(l.height).toBeGreaterThanOrEqual(900 + was.height);
});

/** 영역 상자가 직계 자식(노드·하위 영역)의 경계 상자 + GROUP_PAD 와 같은지. */
function expectWraps(l: Layout, groupId: string) {
  const kids = [...Object.values(l.nodes), ...Object.values(l.groups)].filter((r) => r.parent === groupId);
  const x1 = Math.min(...kids.map((r) => r.x));
  const y1 = Math.min(...kids.map((r) => r.y));
  const x2 = Math.max(...kids.map((r) => r.x + r.width));
  const y2 = Math.max(...kids.map((r) => r.y + r.height));
  const g = l.groups[groupId];
  expect({ x: g.x, y: g.y, width: g.width, height: g.height }, groupId).toEqual({
    x: x1 - GROUP_PAD.side,
    y: y1 - GROUP_PAD.top,
    width: x2 - x1 + 2 * GROUP_PAD.side,
    height: y2 - y1 + GROUP_PAD.top + GROUP_PAD.bottom,
  });
}

test("pinned node outside its group grows the group and ancestors", async () => {
  const free = await lay(fx("s2"));
  const l = await lay(fx("s2"), { "was-1": { x: 2000, y: 1500 } });
  // was-1 ⊂ was-pair ⊂ private-zone ⊂ idc-main
  for (const id of ["was-pair", "private-zone", "idc-main"]) {
    expectWraps(l, id);
    expect(l.groups[id].x + l.groups[id].width).toBeGreaterThan(free.groups[id].x + free.groups[id].width);
    expect(l.groups[id].y + l.groups[id].height).toBeGreaterThan(free.groups[id].y + free.groups[id].height);
  }
  // 고정되지 않은 형제(was-2)는 제자리, 소속도 그대로다.
  expect(l.nodes["was-2"]).toEqual(free.nodes["was-2"]);
  expect(l.nodes["was-1"].parent).toBe("was-pair");
});

test("pinned node moved inward shrinks the group", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null },
    { op: "add_node", id: "a", kind: "app_server", label: "A", parent: "vpc" },
    { op: "add_node", id: "b", kind: "app_server", label: "B", parent: "vpc" },
    { op: "add_node", id: "c", kind: "app_server", label: "C", parent: "vpc" },
    { op: "add_edge", from: "a", to: "b", edge_kind: "request" },
    { op: "add_edge", from: "b", to: "c", edge_kind: "request" },
  ]);
  expect(errors).toEqual([]);
  const free = await lay(state);
  // 맨 아래 c 를 b 오른쪽 옆으로 끌어올린다: 영역 높이가 줄어든다.
  const b = free.nodes.b;
  const l = await lay(state, { c: { x: b.x + b.width + 40, y: b.y } });
  expectWraps(l, "vpc");
  expect(l.groups.vpc.height).toBeLessThan(free.groups.vpc.height);
  expect(l.nodes.a).toEqual(free.nodes.a);
  expect(l.nodes.b).toEqual(free.nodes.b);
});

test("unpinned layout unchanged", async () => {
  const st = fx("s2");
  const free = await lay(st);
  expect(await lay(st, {})).toEqual(free);
  expect(findOverlaps(free)).toEqual([]);
  // 고정 노드가 없는 영역(web-pair, dmz-zone 등)과 다른 노드는 그대로다.
  const l = await lay(st, { "was-1": { x: 2000, y: 1500 } });
  for (const id of ["dmz-zone", "web-pair", "db-pair"]) expect(l.groups[id]).toEqual(free.groups[id]);
  for (const id of Object.keys(free.nodes).filter((x) => x !== "was-1")) expect(l.nodes[id]).toEqual(free.nodes[id]);
});

test("elbow route: below, above, side", () => {
  const a = { x: 0, y: 0, width: 100, height: 40 };
  expect(elbowRoute(a, { x: 200, y: 100, width: 100, height: 40 })).toEqual([
    { x: 50, y: 40 }, { x: 50, y: 70 }, { x: 250, y: 70 }, { x: 250, y: 100 },
  ]);
  expect(elbowRoute(a, { x: 200, y: -100, width: 100, height: 40 })).toEqual([
    { x: 50, y: 0 }, { x: 50, y: -30 }, { x: 250, y: -30 }, { x: 250, y: -60 },
  ]);
  expect(elbowRoute(a, { x: 200, y: 10, width: 100, height: 40 })).toEqual([
    { x: 100, y: 20 }, { x: 150, y: 20 }, { x: 150, y: 30 }, { x: 200, y: 30 },
  ]);
  expect(elbowRoute(a, { x: -300, y: 10, width: 100, height: 40 })).toEqual([
    { x: 0, y: 20 }, { x: -100, y: 20 }, { x: -100, y: 30 }, { x: -200, y: 30 },
  ]);
});

test("findOverlaps detects each kind of collision", () => {
  const base = (): Layout => ({
    nodes: {
      a: { id: "a", parent: "g", x: 20, y: 40, width: 132, height: 44, displayLabel: "a" },
    },
    groups: { g: { id: "g", parent: null, x: 0, y: 0, width: 300, height: 200 } },
    edges: [],
    width: 300,
    height: 200,
    labels: [],
    labelBlocked: [],
  });
  expect(findOverlaps(base())).toEqual([]);

  const nodes = base();
  nodes.nodes.b = { id: "b", parent: "g", x: 155, y: 40, width: 132, height: 44, displayLabel: "b" };
  expect(findOverlaps(nodes)).toContain("a×b");

  const header = base();
  header.nodes.a.y = 20;
  expect(findOverlaps(header)).toContain("a×g");

  const border = base();
  border.groups.h = { id: "h", parent: null, x: 100, y: 300, width: 200, height: 100 };
  border.nodes.a.y = 280;
  border.groups.g.height = 400;
  expect(findOverlaps(border)).toContain("a×h");

  const badge = base();
  // d sits 6px right of a: rings off isolates the badge circle at a's top-right corner.
  badge.nodes.d = { id: "d", parent: "g", x: 158, y: 40, width: 60, height: 44, displayLabel: "d" };
  expect(findOverlaps(badge, { ring: 0, badge: 8 })).toContain("a×d");
  expect(findOverlaps(badge, { ring: 0, badge: 0 })).not.toContain("a×d");
});

test("text helpers", () => {
  expect(textWidth("가나", 12)).toBe(24);
  expect(textWidth("ab", 10)).toBeCloseTo(11.6);
  expect(truncate("가나다라마", 40, 12)).toBe("가나…");
  expect(truncate("가나", 40, 12)).toBe("가나");
});

test("uppercase and wide Latin glyphs are estimated wide, never under the 0.58em base", () => {
  // 대문자·m·w 는 0.58em 보다 넓게 그려진다: 적게 재면 CSS 가 말풍선 없이 자른다.
  expect(textWidth("ABC", 10)).toBeGreaterThanOrEqual(3 * 7);
  expect(textWidth("MW", 10)).toBeGreaterThanOrEqual(2 * 9);
  expect(textWidth("mw", 10)).toBeGreaterThanOrEqual(2 * 9);
  expect(textWidth("ABC", 10)).toBeGreaterThan(textWidth("abc", 10));
});

test("a sub sharing its row with the AZ chip truncates earlier, so the node is marked truncated", async () => {
  // 칩이 없으면 들어가는 길이, 칩만큼 빼면 넘치는 길이의 보조 글자.
  const sub = "m5.xlarge-dedicated-hst";
  const chip = azChipWidth("2a");
  expect(textWidth(sub, SUB_PX)).toBeLessThanOrEqual(CONTENT_WIDTH);
  expect(textWidth(sub, SUB_PX)).toBeGreaterThan(CONTENT_WIDTH - chip);
  const base = fx("s2");
  const { az: _az, ...noAz } = base.nodes["was-1"].attrs;
  void _az;
  const plain: DiagramState = { ...base, nodes: { ...base.nodes, "was-1": { ...base.nodes["was-1"], sub, attrs: noAz } } };
  const withAz: DiagramState = { ...base, nodes: { ...base.nodes, "was-1": { ...base.nodes["was-1"], sub, attrs: { ...base.nodes["was-1"].attrs, az: "2a" } } } };
  expect((await lay(plain)).nodes["was-1"].displaySub).toBe(sub);
  const l = await lay(withAz);
  const shown = l.nodes["was-1"].displaySub!;
  expect(shown).not.toBe(sub);
  expect(shown.endsWith("…")).toBe(true);
  // 줄 전체(보조 글자 + 칩)가 노드 글자 칸에 든다.
  expect(textWidth(shown, SUB_PX) + chip).toBeLessThanOrEqual(l.nodes["was-1"].width - 42 - 18);
});

test("a short sub with an AZ chip widens the node to fit the whole row", async () => {
  const base = fx("s2");
  const st: DiagramState = { ...base, nodes: { ...base.nodes, "was-1": { ...base.nodes["was-1"], label: "W", sub: "t3.large", attrs: { ...base.nodes["was-1"].attrs, az: "2a" } } } };
  const l = await lay(st);
  expect(l.nodes["was-1"].displaySub).toBe("t3.large");
  expect(l.nodes["was-1"].width).toBeGreaterThanOrEqual(textWidth("t3.large", SUB_PX) + azChipWidth("2a") + 42 + 18);
});

test("findOverlaps also checks the paired warning badge left of the corner badge", () => {
  const n = { id: "n", x: 0, y: 100, width: 160, height: 40, parent: null };
  // 모서리 원(160,100)에서는 멀고, 나란히 놓인 경고 원(160-18, 100)에는 걸리는 바로 위 노드.
  const m = { id: "m", x: 125, y: 60, width: 15, height: 35, parent: null };
  const l = { nodes: { n, m }, groups: {}, edges: [] } as unknown as Layout;
  expect(160 - PAIR_BADGE_OFFSET).toBe(142);
  expect(findOverlaps(l, { ring: 0, badge: 8 })).toEqual(["n×m"]);
  // 경고 원 없이 모서리 원만 보던 예전 검사로는 안 걸린다.
  expect(findOverlaps({ ...l, nodes: { n, m: { ...m, x: 100 } } } as unknown as Layout, { ring: 0, badge: 8 })).toEqual([]);
});

test("redundancy group members inserted as #3,#1,#2,#4 lay out left to right as #1,#2,#3,#4", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null },
    { op: "add_node", id: "lb", kind: "lb_l4", label: "L4", parent: "vpc" },
    { op: "add_group", id: "pool", group_kind: "redundancy_group", label: "웹 서버 VIP", parent: "vpc" },
    { op: "add_node", id: "web-3", kind: "web_server", label: "웹 서버 #3", parent: "pool" },
    { op: "add_node", id: "web-1", kind: "web_server", label: "웹 서버 #1", parent: "pool" },
    { op: "add_node", id: "web-2", kind: "web_server", label: "웹 서버 #2", parent: "pool" },
    { op: "add_node", id: "web-4", kind: "web_server", label: "웹 서버 #4", parent: "pool" },
    { op: "add_edge", from: "lb", to: "web-3", edge_kind: "request" },
    { op: "add_edge", from: "lb", to: "web-1", edge_kind: "request" },
    { op: "add_edge", from: "lb", to: "web-2", edge_kind: "request" },
    { op: "add_edge", from: "lb", to: "web-4", edge_kind: "request" },
  ]);
  expect(errors).toEqual([]);
  const l = await lay(state);
  const xs = ["web-1", "web-2", "web-3", "web-4"].map((id) => l.nodes[id].x);
  expect([...xs].sort((a, b) => a - b)).toEqual(xs);
  expect(new Set(["web-1", "web-2", "web-3", "web-4"].map((id) => l.nodes[id].y)).size).toBe(1);
  // 자리를 바꾼 노드로 드나드는 연결도 노드 테두리에서 끝난다.
  for (const e of l.edges) {
    const de = Object.values(state.edges).find((x) => x.id === e.id)!;
    expect(onBorder(e.points[0], rectOf(l, de.from)), `${e.id} start`).toBe(true);
    expect(onBorder(e.points[e.points.length - 1], rectOf(l, de.to)), `${e.id} end`).toBe(true);
  }
  expect(findOverlaps(l)).toEqual([]);
});

// 평소 화면 이름 자리(Layout.labels): 배치가 이름 자리를 비워 두고, 마지막에 「지킬 것」을 지키는 자리에 이름을 놓는다.
function labeledFan(labels: (string | undefined)[], extra: Command[] = []): DiagramState {
  const cmds: Command[] = [
    { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null },
    { op: "add_node", id: "a", kind: "app_server", label: "APP", parent: "vpc" },
  ];
  labels.forEach((label, i) => {
    cmds.push({ op: "add_node", id: `t${i}`, kind: "db_rdb", label: `DB-${i}`, parent: "vpc" });
    cmds.push({ op: "add_edge", id: `e${i}`, from: "a", to: `t${i}`, edge_kind: "request", ...(label !== undefined ? { label } : {}) });
  });
  const { state, errors } = applyCommands(emptyState(), [...cmds, ...extra]);
  expect(errors).toEqual([]);
  return state;
}
const groupLabelsOf = (st: DiagramState): Record<string, string> =>
  Object.fromEntries(Object.values(buildDisplayGraph(st, defaultDisplayOptions(st)).groups).map((x) => [x.id, x.label]));

test("three differently named edges from one node to one layer: each name has room, the trunk stays, labelAt is the name spot", async () => {
  const st = labeledFan(["HTTPS 443", "JDBC 3306", "NFS 마운트"]);
  const l = await lay(st);
  expect(l.labels.map((p) => p.text).sort()).toEqual(["HTTPS 443", "JDBC 3306", "NFS 마운트"]);
  expect(l.labelBlocked).toEqual([]);
  expect(labelViolates(l, groupLabelsOf(st), l.labels)).toEqual([]);
  const starts = ["e0", "e1", "e2"].map((id) => l.edges.find((e) => e.id === id)!.points[0]);
  expect(starts[1]).toEqual(starts[0]);
  expect(starts[2]).toEqual(starts[0]);
  for (const p of l.labels) expect(l.edges.find((e) => e.id === p.edgeIds[0])!.labelAt).toEqual({ x: p.x, y: p.y });
});

test("names never make the layout shorter than the same graph without names", async () => {
  const named = await lay(labeledFan(["HTTPS 443", "JDBC 3306", "NFS 마운트"]));
  const plain = await lay(labeledFan([undefined, undefined, undefined]));
  expect(plain.labels).toEqual([]);
  expect(named.height).toBeGreaterThanOrEqual(plain.height);
});

test("three edges with the same name sharing an end become one '<name> ×3' label", async () => {
  const l = await lay(labeledFan(["NFS", "NFS", "NFS"]));
  expect(l.labels.map((p) => p.text)).toEqual(["NFS ×3"]);
  expect([...l.labels[0].edgeIds].sort()).toEqual(["e0", "e1", "e2"]);
});

test("with a pinned node the node stays put and every named non-egress edge is in labels", async () => {
  const st = labeledFan(["HTTPS 443", "JDBC 3306", "NFS 마운트"]);
  const l = await lay(st, { t1: { x: 700, y: 40 } });
  expect({ x: l.nodes.t1.x, y: l.nodes.t1.y }).toEqual({ x: 700, y: 40 });
  const named = new Set(l.labels.flatMap((p) => p.edgeIds));
  for (const id of ["e0", "e1", "e2"]) expect(named.has(id), id).toBe(true);
});

test("an egress edge's name is not a resting label", async () => {
  const st = labeledFan(["HTTPS 443"], [
    { op: "add_node", id: "nat", kind: "nat", label: "NAT", parent: "vpc" },
    { op: "add_edge", id: "out", from: "a", to: "nat", edge_kind: "request", label: "외부로" },
  ]);
  const g = buildDisplayGraph(st, defaultDisplayOptions(st));
  expect(g.edges.find((e) => e.id === "out")?.egress).toBe(true);
  const l = await lay(st);
  expect(l.labels.flatMap((p) => p.edgeIds)).not.toContain("out");
  expect(l.labels.map((p) => p.text)).toEqual(["HTTPS 443"]);
});

test("a named connector inside a redundancy group gets room between the two members; a pinned member is never moved for it", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_group", id: "vpc", group_kind: "vpc", label: "VPC", parent: null },
    { op: "add_group", id: "pair", group_kind: "redundancy_group", label: "DB 이중화", parent: "vpc" },
    { op: "add_node", id: "p", kind: "db_rdb", label: "주 DB", parent: "pair" },
    { op: "add_node", id: "s", kind: "db_rdb", label: "대기 DB", parent: "pair" },
    { op: "add_edge", id: "rep", from: "p", to: "s", edge_kind: "request", label: "복제 (방식 미확정)" },
  ]);
  expect(errors).toEqual([]);
  const l = await lay(state);
  expect(l.labels.map((x) => x.text)).toEqual(["복제 (방식 미확정)"]);
  expect(l.labelBlocked).toEqual([]);
  expect(labelViolates(l, groupLabelsOf(state), l.labels)).toEqual([]);
  const pinnedAt = { x: l.nodes.s.x, y: l.nodes.s.y };
  const pinned = await lay(state, { s: pinnedAt });
  expect({ x: pinned.nodes.s.x, y: pinned.nodes.s.y }).toEqual(pinnedAt);
  expect(pinned.labels.flatMap((x) => x.edgeIds)).toContain("rep");
});

test("with pinned nodes, distinct parallel lines are still pushed 16px apart on the final geometry", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_node", id: "a1", kind: "web_server", label: "A1", parent: null },
    { op: "add_node", id: "a2", kind: "web_server", label: "A2", parent: null },
    { op: "add_node", id: "b1", kind: "web_server", label: "B1", parent: null },
    { op: "add_node", id: "b2", kind: "web_server", label: "B2", parent: null },
    { op: "add_edge", id: "e1", from: "a1", to: "b1", edge_kind: "request" },
    { op: "add_edge", id: "e2", from: "a2", to: "b2", edge_kind: "request" },
  ]);
  expect(errors).toEqual([]);
  const g = buildDisplayGraph(state, defaultDisplayOptions(state));
  const ends = Object.fromEntries(g.edges.map((e) => [e.id, [e.from, e.to] as [string, string]]));
  // 두 선의 가운데 가로 토막이 4px 차로 나란하게 되는 자리에 모두 고정한다.
  const pin = { a1: { x: 0, y: 0 }, a2: { x: 300, y: 0 }, b1: { x: 600, y: 300 }, b2: { x: 900, y: 308 } };
  const l = await layoutDiagram(g, pin);
  for (const [id, p] of Object.entries(pin)) expect({ x: l.nodes[id].x, y: l.nodes[id].y }, id).toEqual(p);
  const m = measureLayout(l, ends, 16);
  expect(m.parallelPx).toBe(0);
  expect(m.throughNode).toBe(0);
  expect(m.crossings).toBeLessThanOrEqual(2);
  // 처음과 끝 토막은 노드 가장자리에 그대로 붙는다.
  for (const e of l.edges) expect(e.points.length).toBeGreaterThanOrEqual(4);
});

// 왼쪽→오른쪽 배치(direction: "right"). 위→아래를 전제한 위 시험들은 그대로 두고, 같은 뜻을 왼쪽→오른쪽으로 잰다.
const layRight = (st: DiagramState): Promise<Layout> => layoutDiagram(buildDisplayGraph(st, defaultDisplayOptions(st)), {}, { direction: "right" });

test("왼쪽→오른쪽: 영역 없는 사슬 a→b→c 는 왼쪽에서 오른쪽으로 흐른다", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_node", id: "a", kind: "web_server", label: "A", parent: null },
    { op: "add_node", id: "b", kind: "app_server", label: "B", parent: null },
    { op: "add_node", id: "c", kind: "db_rdb", label: "C", parent: null },
    { op: "add_edge", from: "a", to: "b", edge_kind: "request" },
    { op: "add_edge", from: "b", to: "c", edge_kind: "request" },
  ]);
  expect(errors).toEqual([]);
  const l = await layRight(state);
  const { a, b, c } = l.nodes;
  expect(a.x + a.width).toBeLessThanOrEqual(b.x);
  expect(b.x + b.width).toBeLessThanOrEqual(c.x);
});

test.each(["s1", "s2", "s3", "s4", "s5"])("왼쪽→오른쪽: 영역 안 노드는 영역 이름 머리(위쪽) 아래에 있다 (%s)", async (id) => {
  const l = await layRight(fx(id));
  const bad = Object.values(l.nodes)
    .filter((n) => n.parent !== null && l.groups[n.parent])
    .filter((n) => n.y < l.groups[n.parent!].y + GROUP_PAD.top)
    .map((n) => `${n.id}@${n.y}<${l.groups[n.parent!].y}+${GROUP_PAD.top}`);
  expect(bad).toEqual([]);
});

test("왼쪽→오른쪽: 외부 서비스 영역은 본 구성 아래 한 줄에 있다 (s1)", async () => {
  const st = fx("s1");
  const l = await layRight(st);
  const ext = Object.values(st.groups)
    .filter((g) => g.groupKind === "external_service" && g.parent === null)
    .map((g) => l.groups[g.id]);
  expect(ext.length).toBeGreaterThan(0);
  const mainBottom = Math.max(
    ...Object.values(st.nodes)
      .filter((n) => !isInExternal(st, n.id))
      .map((n) => l.nodes[n.id].y + l.nodes[n.id].height),
  );
  expect(ext.every((g) => g.y >= mainBottom)).toBe(true);
});

test("왼쪽→오른쪽: 고정 노드는 제자리에 있고, 그 노드에 닿는 선은 끝점이 노드 상자 테두리 위에 있다", async () => {
  const { state, errors } = applyCommands(emptyState(), [
    { op: "add_group", id: "pub", group_kind: "subnet_public", label: "공개 구역", parent: null },
    { op: "add_group", id: "priv", group_kind: "subnet_private", label: "내부 구역", parent: null },
    { op: "add_group", id: "ext", group_kind: "external_service", label: "외부", parent: null },
    { op: "add_node", id: "lb", kind: "load_balancer", label: "LB", parent: "pub" },
    { op: "add_node", id: "web", kind: "web_server", label: "웹 서버", parent: "pub" },
    { op: "add_node", id: "app", kind: "app_server", label: "APP", parent: "priv" },
    { op: "add_node", id: "db", kind: "db_rdb", label: "DB", parent: "priv" },
    { op: "add_node", id: "pay", kind: "external_api", label: "결제 API", parent: "ext" },
    { op: "add_edge", id: "e1", from: "lb", to: "web", edge_kind: "request", label: "HTTPS 443" },
    { op: "add_edge", id: "e2", from: "web", to: "app", edge_kind: "request" },
    { op: "add_edge", id: "e3", from: "app", to: "db", edge_kind: "request", label: "JDBC 3306" },
    { op: "add_edge", id: "e4", from: "app", to: "pay", edge_kind: "request", label: "결제 요청" },
  ]);
  expect(errors).toEqual([]);
  const g = buildDisplayGraph(state, defaultDisplayOptions(state));
  const pin = { app: { x: 640, y: 420 } };
  const l = await layoutDiagram(g, pin, { direction: "right" });
  expect({ x: l.nodes.app.x, y: l.nodes.app.y }).toEqual(pin.app);
  const touching = g.edges.filter((e) => e.from === "app" || e.to === "app");
  expect(touching.map((e) => e.id).sort()).toEqual(["e2", "e3", "e4"]);
  for (const de of touching) {
    const pts = l.edges.find((x) => x.id === de.id)!.points;
    expect(pts.length).toBeGreaterThanOrEqual(2);
    expect(onBorder(pts[0], rectOf(l, de.from)), `${de.id} start ${JSON.stringify(pts[0])}`).toBe(true);
    expect(onBorder(pts[pts.length - 1], rectOf(l, de.to)), `${de.id} end ${JSON.stringify(pts[pts.length - 1])}`).toBe(true);
  }
});

// 위→아래에서는 영역에 들어가는 선이 위쪽 이름 머리를 세로로 지나지만, 왼쪽→오른쪽에서는 본 흐름이 영역 왼쪽으로 들어가고
// 외부 열 길찾기도 기준 틀의 왼쪽 띠(화면 위쪽 머리)를 피하므로 펼친 영역 이름 알약을 지나는 선이 없다.
test.each(["s1", "s2", "s3", "s4", "s5"])("왼쪽→오른쪽: 어느 선도 펼친 영역 이름 알약을 지나지 않는다 (%s)", async (id) => {
  const st = fx(id);
  const g = buildDisplayGraph(st, defaultDisplayOptions(st));
  const l = await layoutDiagram(g, {}, { direction: "right" });
  const ends = Object.fromEntries(g.edges.map((e) => [e.id, [e.from, e.to] as [string, string]]));
  expect(measureLayout(l, ends, 16, groupLabelsOf(st)).zoneHeadCrossings).toBe(0);
});

// 막힌 이름 틈 벌리기의 위쪽 한계(RIGHT_GAP_MAX): 한계보다 더 늘려야 들어가는 이름은 틈을 벌리지 않고 막힌 채 둔다.
// 한계 안에서 들어가는 이름은 벌리되, 늘어난 폭이 한계를 넘지 않는다.
test("왼쪽→오른쪽: 한계보다 긴 이름은 층 사이 틈을 벌리지 않고, 한계 안의 이름은 한계 안에서만 벌린다", async () => {
  const pair = (label?: string): DiagramState => {
    const { state, errors } = applyCommands(emptyState(), [
      { op: "add_node", id: "a", kind: "web_server", label: "A", parent: null },
      { op: "add_node", id: "b", kind: "app_server", label: "B", parent: null },
      { op: "add_edge", id: "e", from: "a", to: "b", edge_kind: "request", ...(label ? { label } : {}) },
    ]);
    expect(errors).toEqual([]);
    return state;
  };
  const gapOf = (l: Layout): number => l.nodes.b.x - (l.nodes.a.x + l.nodes.a.width);
  const plain = gapOf(await layRight(pair()));

  const long = "가".repeat(90); // 이름 상자 폭이 한계(480px)를 훨씬 넘는다
  expect(textWidth(long, 11)).toBeGreaterThan(plain + RIGHT_GAP_MAX);
  const blocked = await layRight(pair(long));
  expect(blocked.labelBlocked).toEqual(["e"]);
  expect(gapOf(blocked)).toBe(plain);

  const mid = "나".repeat(25); // 층 간격보다 길고 한계 안에서 들어가는 이름
  const fitted = await layRight(pair(mid));
  expect(fitted.labelBlocked).toEqual([]);
  expect(gapOf(fitted)).toBeGreaterThan(plain);
  expect(gapOf(fitted)).toBeLessThanOrEqual(plain + RIGHT_GAP_MAX);
});

test("방향을 주지 않으면 위→아래와 같다", async () => {
  const st = fx("s1");
  const g = buildDisplayGraph(st, defaultDisplayOptions(st));
  expect(await layoutDiagram(g, {})).toEqual(await layoutDiagram(g, {}, { direction: "down" }));
});
