import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import * as layoutMod from "@/canvas/layout";
import type { Layout } from "@/canvas/layout";
import * as trunkMod from "@/canvas/trunk";
import { Canvas, type CanvasOptions, type CanvasProps } from "@/canvas/Canvas";
import { defaultDisplayOptions } from "@/canvas/display";
import { applyCommands } from "@/domain/apply";
import { type DiagramState, emptyState } from "@/domain/types";

import { fx } from "../fixtures/spike";

beforeAll(() => {
  class RO {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", RO);
  class DM {
    m22 = 1;
    
  }
  vi.stubGlobal("DOMMatrixReadOnly", DM);
  vi.stubGlobal("DOMMatrix", DM);
});
afterEach(cleanup);

vi.mock("@/canvas/layout", async (orig) => {
  const m = await orig<typeof import("@/canvas/layout")>();
  return { ...m, layoutDiagram: vi.fn(m.layoutDiagram) };
});
vi.mock("@/canvas/trunk", async (orig) => {
  const m = await orig<typeof import("@/canvas/trunk")>();
  return { ...m, nextTrunk: vi.fn(m.nextTrunk) };
});

const baseProps = (state = fx("s2")): CanvasProps => {
  const options: CanvasOptions = { ...defaultDisplayOptions(state), hoverLabels: true, showMissingBadges: false };
  return {
    state, pinned: {}, editMode: false, options, motion: false,
    onOptionsChange: vi.fn(), onSelect: vi.fn(), onPinnedChange: vi.fn(), direction: "down", onArrange: vi.fn(),
    onEditModeChange: vi.fn(), onMotionChange: vi.fn(),
  };
};

test("renders a node per displayed node and selects on click", async () => {
  const props = baseProps();
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelectorAll(".react-flow__node-infra").length).toBeGreaterThan(0));
  const first = container.querySelector(".react-flow__node-infra") as HTMLElement;
  fireEvent.click(first);
  expect(props.onSelect).toHaveBeenCalledWith(first.getAttribute("data-id"));
});

test("empty diagram shows guidance", () => {
  render(<Canvas {...baseProps(emptyState())} />);
  expect(screen.getByText(/아직 구성도가 비어 있어요/)).toBeInTheDocument();
});

test("canvas empty state offers 샘플 불러오기", async () => {
  const onImportSample = vi.fn();
  const samples = [{ id: "s1", title: "샘플 하나" }, { id: "s2", title: "샘플 둘" }];
  const { rerender } = render(<Canvas {...baseProps(emptyState())} samples={samples} onImportSample={onImportSample} />);
  const open = screen.getByRole("button", { name: "샘플 불러오기" });
  expect(open).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(open);
  expect(open).toHaveAttribute("aria-expanded", "true");
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("menuitem", { name: "샘플 하나" })).not.toBeInTheDocument();
  fireEvent.click(open);
  fireEvent.mouseDown(document.body);
  expect(screen.queryByRole("menuitem", { name: "샘플 하나" })).not.toBeInTheDocument();
  fireEvent.click(open);
  fireEvent.click(screen.getByRole("menuitem", { name: "샘플 둘" }));
  expect(onImportSample).toHaveBeenCalledWith("s2");
  expect(screen.queryByRole("menuitem", { name: "샘플 둘" })).not.toBeInTheDocument();
  rerender(<Canvas {...baseProps(emptyState())} samples={samples} onImportSample={onImportSample} importing />);
  expect(screen.getByRole("button", { name: "샘플 불러오기" })).toBeDisabled();
  rerender(<Canvas {...baseProps(emptyState())} />);
  expect(screen.queryByRole("button", { name: "샘플 불러오기" })).not.toBeInTheDocument();
});

test("samplesOpenRequest opens the sample list and focuses the first item", () => {
  const samples = [{ id: "s1", title: "샘플 하나" }, { id: "s2", title: "샘플 둘" }];
  const props = { ...baseProps(emptyState()), samples, onImportSample: vi.fn() };
  const { rerender } = render(<Canvas {...props} samplesOpenRequest={1} />);
  expect(screen.queryByRole("menuitem", { name: "샘플 하나" })).not.toBeInTheDocument();
  rerender(<Canvas {...props} samplesOpenRequest={2} />);
  expect(screen.getByRole("menuitem", { name: "샘플 하나" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "샘플 불러오기" })).toHaveAttribute("aria-expanded", "true");
});

test("auto arrange menu works outside and inside edit mode", () => {
  const props = baseProps(emptyState());
  const { rerender } = render(<Canvas {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "자동 정렬" }));
  fireEvent.click(screen.getByRole("menuitemradio", { name: "왼쪽→오른쪽" }));
  expect(props.onArrange).toHaveBeenCalledTimes(1);
  expect(props.onArrange).toHaveBeenLastCalledWith("right");
  fireEvent.click(screen.getByRole("button", { name: "보기" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "보조 연결 숨기기" }));
  expect(props.onOptionsChange).toHaveBeenCalledWith(expect.objectContaining({ hideAux: false }));
  rerender(<Canvas {...props} editMode />);
  fireEvent.click(screen.getByRole("button", { name: "자동 정렬" }));
  fireEvent.click(screen.getByRole("menuitemradio", { name: "위→아래" }));
  expect(props.onArrange).toHaveBeenCalledTimes(2);
  expect(props.onArrange).toHaveBeenLastCalledWith("down");
  // 지금 방향 항목에 표시가 붙는다.
  rerender(<Canvas {...props} direction="right" />);
  fireEvent.click(screen.getByRole("button", { name: "자동 정렬" }));
  expect(screen.getByRole("menuitemradio", { name: "왼쪽→오른쪽" })).toHaveAttribute("aria-checked", "true");
  // 이력 보기·비교 화면처럼 정렬할 수 없는 곳에서는 막는다.
  rerender(<Canvas {...props} autoArrangeDisabled />);
  expect(screen.getByRole("button", { name: "자동 정렬" })).toBeDisabled();
});

test("빈 구성도에서 화면에 맞게 요청이 오면 지금 방향으로 한 번 정렬하고 예외가 없다", async () => {
  const props = baseProps(emptyState());
  props.direction = "right";
  const { rerender } = render(<Canvas {...props} />);
  vi.mocked(layoutMod.layoutDiagram).mockClear();
  rerender(<Canvas {...props} arrangeRequest={{ choice: "fit", token: 1 }} />);
  await waitFor(() => expect(props.onArrange).toHaveBeenCalledTimes(1));
  expect(props.onArrange).toHaveBeenCalledWith("right");
  // 같은 토큰으로 다시 그려도 다시 정렬하지 않는다.
  rerender(<Canvas {...props} arrangeRequest={{ choice: "fit", token: 1 }} />);
  await new Promise((r) => setTimeout(r, 0));
  expect(props.onArrange).toHaveBeenCalledTimes(1);
  // 비교할 배치를 만들지 않는다.
  expect(layoutMod.layoutDiagram).not.toHaveBeenCalled();
});

test("arrangeRequest 의 방향은 그대로 onArrange 로 가고, 처음부터 있던 토큰은 다시 하지 않는다", async () => {
  const props = baseProps(emptyState());
  const { rerender } = render(<Canvas {...props} arrangeRequest={{ choice: "down", token: 3 }} />);
  await new Promise((r) => setTimeout(r, 0));
  expect(props.onArrange).not.toHaveBeenCalled();
  rerender(<Canvas {...props} arrangeRequest={{ choice: "right", token: 4 }} />);
  await waitFor(() => expect(props.onArrange).toHaveBeenCalledWith("right"));
});

test("보이는 크기가 있으면 화면에 맞게는 두 방향을 배치해 비교한다", async () => {
  const props = baseProps(fx("s1"));
  // jsdom 은 크기를 재지 않는다: 캔버스가 1600×600 으로 보이는 것처럼 둔다.
  const sizes = { clientWidth: Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth")!, clientHeight: Object.getOwnPropertyDescriptor(Element.prototype, "clientHeight")! };
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => 1600 });
  Object.defineProperty(Element.prototype, "clientHeight", { configurable: true, get: () => 600 });
  try {
    const { container, rerender } = render(<Canvas {...props} />);
    await waitFor(() => expect(container.querySelectorAll(".react-flow__node-infra").length).toBeGreaterThan(0));
    vi.mocked(layoutMod.layoutDiagram).mockClear();
    rerender(<Canvas {...props} arrangeRequest={{ choice: "fit", token: 1 }} />);
    await waitFor(() => expect(props.onArrange).toHaveBeenCalledTimes(1));
    expect(vi.mocked(layoutMod.layoutDiagram).mock.calls.map((c) => c[2]?.direction).sort()).toEqual(["down", "right"]);
    expect(["down", "right"]).toContain(vi.mocked(props.onArrange).mock.calls[0]![0]);
  } finally {
    Object.defineProperty(Element.prototype, "clientWidth", sizes.clientWidth);
    Object.defineProperty(Element.prototype, "clientHeight", sizes.clientHeight);
  }
});

test("「묶음 접기」는 이중화 묶음만 한 번에 접고, 모두 접혀 있으면 「묶음 펼치기」로 편다", () => {
  const state = fx("s2");
  const rows = Object.values(state.groups).filter((g) => g.groupKind === "redundancy_group").map((g) => g.id);
  expect(rows.length).toBeGreaterThan(0);
  const props = baseProps(state);
  const { rerender } = render(<Canvas {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "묶음 접기" }));
  const folded = vi.mocked(props.onOptionsChange).mock.calls[0]![0].collapsed;
  expect([...folded].sort()).toEqual([...rows].sort());
  // 모두 접힌 상태에서는 글자가 바뀌고, 누르면 이중화 묶음만 펴진다(다른 접힌 영역은 그대로).
  const other = Object.values(state.groups).find((g) => g.groupKind !== "redundancy_group")!.id;
  rerender(<Canvas {...props} options={{ ...props.options, collapsed: new Set([...rows, other]) }} />);
  expect(screen.queryByRole("button", { name: "묶음 접기" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "묶음 펼치기" }));
  expect([...vi.mocked(props.onOptionsChange).mock.calls[1]![0].collapsed]).toEqual([other]);
});

test("이중화 묶음이 없는 구성도에는 「묶음 접기」가 없다", () => {
  render(<Canvas {...baseProps(emptyState())} />);
  expect(screen.queryByRole("button", { name: /묶음 (접기|펼치기)/ })).toBeNull();
});

test("selecting a node inside a collapsed group highlights the group and keeps its neighbours undimmed", async () => {
  const state = fx("s2");
  const props = baseProps(state);
  props.options = { ...props.options, collapsed: new Set(["was-pair"]), selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelector('.react-flow__node-zone[data-id="was-pair"] .group--selected')).not.toBeNull());
  expect(container.querySelector('.react-flow__node[data-id="web-1"] .node--dimmed')).toBeNull();
  expect(container.querySelector('.react-flow__node[data-id="db-proxy"] .node--dimmed')).toBeNull();
});

test("a rejected layout shows a message instead of a blank canvas", async () => {
  vi.mocked(layoutMod.layoutDiagram).mockRejectedValueOnce(new Error("elk"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  render(<div style={{ width: 800, height: 600 }}><Canvas {...baseProps()} /></div>);
  expect(await screen.findByText("구성도를 배치하지 못했어요. 새로고침하거나 구성을 다시 확인해 주세요.")).toBeInTheDocument();
});

// spof 경고는 이중화 가정과 상관없이 켜지므로, 배지가 없어야 하는 테스트는 "이중화 없음"을 확정한 상태를 쓴다.
const noSpof = (st = fx("s2")) => ({ ...st, assumptions: { ...st.assumptions, redundancy: { key: "redundancy" as const, value: "이중화 없음", confirmed: true } } });

const withMissing = (p: CanvasProps): CanvasProps => ({ ...p, options: { ...p.options, showMissingBadges: true } });

test("missing badges hidden by default", async () => {
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...baseProps(noSpof())} /></div>);
  await waitFor(() => expect(container.querySelectorAll(".react-flow__node-infra").length).toBeGreaterThan(0));
  expect(container.querySelector(".node__badge")).toBeNull();
});

test("toggle shows them and is remembered", async () => {
  const props = baseProps();
  render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  fireEvent.click(screen.getByRole("button", { name: "보기" }));
  const btn = screen.getByRole("checkbox", { name: "빠진 정보 숫자" });
  expect(btn).not.toBeChecked();
  fireEvent.click(btn);
  expect(props.onOptionsChange).toHaveBeenCalledWith(expect.objectContaining({ showMissingBadges: true }));
});

test("missing badge shows count and calls onBadgeClick without selecting", async () => {
  const props = { ...withMissing(baseProps()), onBadgeClick: vi.fn() };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const badge = await waitFor(() => {
    const b = container.querySelector('.react-flow__node[data-id="was-1"] .node__badge');
    expect(b).not.toBeNull();
    return b as HTMLElement;
  });
  expect(badge).toHaveTextContent("6");
  fireEvent.click(badge);
  expect(props.onBadgeClick).toHaveBeenCalledWith("was-1");
  expect(props.onSelect).not.toHaveBeenCalled();
});

test("no badge in compare mode", async () => {
  const props = { ...baseProps(), diffMarks: { added: new Set<string>(), removed: new Set<string>(), changed: new Set(["was-1"]) } };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelectorAll(".react-flow__node-infra").length).toBeGreaterThan(0));
  expect(container.querySelector(".node__badge")).toBeNull();
});

const exposed = (nodeId: string) => ({ id: `db_exposed:${nodeId}`, rule: "db_exposed", nodeId, level: "warn" as const, text: "외부에서 보여요", guide: "g" });
const nodeEl = (c: HTMLElement, id: string) => c.querySelector(`.react-flow__node[data-id="${id}"]`) as HTMLElement | null;

test("warn and missing badges side by side", async () => {
  const props = withMissing(baseProps({ ...fx("s2"), warnings: [exposed("was-1")] }));
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const node = await waitFor(() => {
    const n = nodeEl(container, "was-1");
    expect(n).not.toBeNull();
    expect(n!.querySelector(".node__badge--warn")).not.toBeNull();
    return n!;
  });
  const badges = [...node.querySelectorAll(".node__badge")];
  expect(badges.map((b) => b.getAttribute("aria-label"))).toEqual(["경고 1개", "빠진 정보 6개"]);
  expect(badges[0]).toHaveClass("node__badge--pair");
});

test("warn badge unaffected", async () => {
  const props = baseProps({ ...fx("s2"), warnings: [exposed("was-1")] });
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")?.querySelector(".node__badge--warn") ?? null).not.toBeNull());
  expect([...nodeEl(container, "was-1")!.querySelectorAll(".node__badge")].map((b) => b.getAttribute("aria-label"))).toEqual(["경고 1개"]);
  expect(nodeEl(container, "was-1")!.querySelector(".node__badge--warn")).not.toHaveClass("node__badge--pair");
});

test("warn badge selects the node", async () => {
  const onWarnBadgeClick = vi.fn();
  const props = { ...baseProps({ ...fx("s2"), warnings: [exposed("was-1")] }), onWarnBadgeClick };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const badge = await waitFor(() => {
    const b = nodeEl(container, "was-1")?.querySelector(".node__badge--warn") ?? null;
    expect(b).not.toBeNull();
    return b as HTMLElement;
  });
  fireEvent.click(badge);
  expect(onWarnBadgeClick).toHaveBeenCalledWith("was-1");
});

test("no badges in compare mode", async () => {
  const props = { ...baseProps({ ...fx("s2"), warnings: [exposed("was-1")] }), diffMarks: { added: new Set<string>(), removed: new Set<string>(), changed: new Set<string>() } };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelectorAll(".react-flow__node-infra").length).toBeGreaterThan(0));
  expect(container.querySelector(".node__badge")).toBeNull();
});

test("ignored warning has no badge", async () => {
  const props = baseProps({ ...noSpof(), warnings: [exposed("was-1")], ignoredWarnings: ["db_exposed:was-1"] });
  props.options = { ...props.options, showMissingBadges: true };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")?.querySelector(".node__badge") ?? null).not.toBeNull());
  expect(container.querySelector(".node__badge--warn")).toBeNull();
});

test("clicking the selected node again clears selection", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  fireEvent.click(nodeEl(container, "was-1")!);
  expect(props.onSelect).toHaveBeenCalledWith(null);
  fireEvent.click(nodeEl(container, "web-1")!);
  expect(props.onSelect).toHaveBeenLastCalledWith("web-1");
});

test("clicking a group background clears selection, the fold button does not", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const zone = await waitFor(() => {
    const z = container.querySelector('.react-flow__node-zone[data-id="was-pair"]');
    expect(z).not.toBeNull();
    return z as HTMLElement;
  });
  fireEvent.click(zone);
  expect(props.onSelect).toHaveBeenCalledWith(null);
  vi.mocked(props.onSelect).mockClear();
  fireEvent.click(zone.querySelector(".group__toggle")!);
  expect(props.onOptionsChange).toHaveBeenCalled();
  expect(props.onSelect).not.toHaveBeenCalled();
});

test("drag end does not toggle", async () => {
  const props = { ...baseProps(), editMode: true };
  props.options = { ...props.options, selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  const el = nodeEl(container, "was-1")!;
  const win = el.ownerDocument.defaultView as unknown as typeof globalThis;
  const fire = (target: EventTarget, type: string, x: number, y: number) => {
    const ev = new win.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === "mouseup" ? 0 : 1 });
    Object.defineProperty(ev, "view", { value: win });
    target.dispatchEvent(ev);
  };
  fire(el, "mousedown", 10, 10);
  fire(win.document, "mousemove", 60, 60);
  fire(win.document, "mousemove", 80, 80);
  fire(win.document, "mouseup", 80, 80);
  fireEvent.click(el);
  expect(props.onSelect).not.toHaveBeenCalled();
});

test("위치 보기 on a node dimmed by another selection lifts it out of the dim while it pulses", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "web-1" };
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelector(".node--dimmed")).not.toBeNull());
  const dimmedId = container.querySelector(".node--dimmed")!.closest(".react-flow__node")!.getAttribute("data-id")!;
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} focusRequest={{ id: dimmedId, token: 1 }} /></div>);
  await waitFor(() => expect(nodeEl(container, dimmedId)!.querySelector(".node--pulse")).not.toBeNull());
  expect(nodeEl(container, dimmedId)!.querySelector(".node--dimmed")).toBeNull();
  expect(props.onSelect).not.toHaveBeenCalled();
  // 강조가 끝나면 다시 흐려진다.
  await waitFor(() => expect(nodeEl(container, dimmedId)!.querySelector(".node--dimmed")).not.toBeNull(), { timeout: 2500 });
});

test("canvas centers and pulses on focus request", async () => {
  // jsdom 은 크기가 0 이라 카메라가 움직이지 않는다: 캔버스 크기와 움직임 줄이기를 흉내 낸다.
  const ow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth");
  const oh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 800 });
  // 도구 모음은 높이 40(위 여백 0): 카메라 위쪽 여백은 40 + 8.
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get(this: HTMLElement) { return this.classList.contains("canvas__toolbar") ? 40 : 600; } });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  try {
    const props = { ...baseProps(), cameraInsets: { left: 100, right: 200 } };
    const { container, rerender } = render(<Canvas {...props} />);
    await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
    const vpEl = container.querySelector(".react-flow__viewport") as HTMLElement;
    const parse = () => {
      const m = /translate\(([-\d.e]+)px, ?([-\d.e]+)px\) scale\(([-\d.e]+)\)/.exec(vpEl.style.transform)!;
      return { x: Number(m[1]), y: Number(m[2]), zoom: Number(m[3]) };
    };
    await waitFor(() => expect(vpEl.style.transform).toMatch(/translate/));
    rerender(<Canvas {...props} focusRequest={{ id: "was-1", token: 1 }} />);
    const node = nodeEl(container, "was-1")!;
    const pos = /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(node.style.transform)!;
    const w = parseFloat(node.style.width), h = parseFloat(node.style.height);
    await waitFor(() => {
      const v = parse();
      expect(v.zoom).toBeGreaterThanOrEqual(0.8);
      // 노드 가운데가 패널 사이 띠(100..600)의 가운데 350, 도구 모음 아래 48..600 의 가운데 324 에 온다.
      expect((Number(pos[1]) + w / 2) * v.zoom + v.x).toBeCloseTo(350, 0);
      expect((Number(pos[2]) + h / 2) * v.zoom + v.y).toBeCloseTo(324, 0);
    });
    expect(node.querySelector(".node--pulse")).not.toBeNull();
    expect(container.querySelectorAll(".node--pulse")).toHaveLength(1);
    expect(props.onSelect).not.toHaveBeenCalled();
    // 1.6초 뒤 강조가 사라진다.
    await waitFor(() => expect(container.querySelector(".node--pulse")).toBeNull(), { timeout: 2500 });
  } finally {
    if (ow) Object.defineProperty(HTMLElement.prototype, "offsetWidth", ow);
    if (oh) Object.defineProperty(HTMLElement.prototype, "offsetHeight", oh);
    vi.unstubAllGlobals();
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    class DM { m22 = 1; }
    vi.stubGlobal("DOMMatrixReadOnly", DM);
    vi.stubGlobal("DOMMatrix", DM);
  }
});

test("onPlaced locates drawn nodes on screen, not hidden or off-strip ones", async () => {
  const props = baseProps(fx("s2"));
  props.options = { ...props.options, collapsed: new Set(["was-pair"]) };
  let locate: ((id: string) => { x: number; y: number } | null) | null = null;
  props.onPlaced = (l) => {
    locate = l;
  };
  const orig = Element.prototype.getBoundingClientRect;
  let box = { left: -1e6, top: -1e6, width: 2e6, height: 2e6 };
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const r = this.classList.contains("canvas__flow") ? box : { left: 0, top: 0, width: 0, height: 0 };
    return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
  };
  try {
    render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
    await waitFor(() => expect(locate).not.toBeNull());
    const p = locate!("web-1");
    expect(p).not.toBeNull();
    expect(Number.isFinite(p!.x) && Number.isFinite(p!.y)).toBe(true);
    expect(locate!("was-1")).toBeNull(); // 접힌 영역 안
    expect(locate!("nope")).toBeNull();
    box = { left: 1e7, top: 1e7, width: 10, height: 10 }; // 화면 밖
    expect(locate!("web-1")).toBeNull();
  } finally {
    Element.prototype.getBoundingClientRect = orig;
  }
});

const toolbar = () => screen.getByRole("toolbar", { name: "캔버스 도구" });

test("onShare 를 주면 이미지 묶음에 「공유 링크」 단추가 생겨 부른다", () => {
  const onShare = vi.fn();
  const { unmount } = render(<Canvas {...baseProps(emptyState())} />);
  expect(screen.queryByRole("button", { name: "공유 링크" })).toBeNull();
  unmount();
  render(<Canvas {...baseProps(emptyState())} onShare={onShare} />);
  const group = within(toolbar()).getByRole("group", { name: "이미지" });
  fireEvent.click(within(group).getByRole("button", { name: "공유 링크" }));
  expect(onShare).toHaveBeenCalledTimes(1);
});

test("toolbar has four groups with labels", () => {
  render(<Canvas {...baseProps(emptyState())} />);
  const groups = within(toolbar()).getAllByRole("group");
  expect(groups.map((g) => g.getAttribute("aria-label"))).toEqual(["보기", "편집", "화면", "이미지"]);
  expect(within(groups[0]!).getByRole("button", { name: "보기" })).toBeInTheDocument();
  expect(within(groups[1]!).getAllByRole("button").map((b) => b.textContent)).toEqual(["위치 옮기기", "자동 정렬"]);
  expect(within(groups[2]!).getAllByRole("button").map((b) => b.textContent)).toEqual(["전체 보기", "흐름 표시"]);
  expect(within(groups[3]!).getByRole("button", { name: "이미지 저장" })).toBeInTheDocument();
  // 아이콘은 SVG 이고 이모지가 아니다.
  for (const b of within(toolbar()).getAllByRole("button")) expect(b.querySelector("svg")).not.toBeNull();
  expect(toolbar().querySelectorAll('[role="separator"]')).toHaveLength(3);
});

test("보기 popover lists options with descriptions and closes on Esc/outside", () => {
  const props = baseProps(emptyState());
  render(<Canvas {...props} />);
  const open = screen.getByRole("button", { name: "보기" });
  expect(open).toHaveAttribute("aria-haspopup", "dialog");
  expect(open).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("dialog", { name: "보기 옵션" })).not.toBeInTheDocument();
  fireEvent.click(open);
  const pop = screen.getByRole("dialog", { name: "보기 옵션" });
  expect(open).toHaveAttribute("aria-expanded", "true");
  const rows: [string, string][] = [
    ["보조 연결 숨기기", "관리·모니터링 선을 감춰요"],
    ["메시지 연결 단순화", "큐·스트림을 거치는 연결을 묶어서 보여요"],
    ["중복 연결 합치기", "같은 두 곳 사이의 여러 선을 하나로 보여요"],
    ["연결 이름은 마우스를 올릴 때만", "캔버스를 깔끔하게 보여요"],
    ["빠진 정보 숫자", "노드마다 채워야 할 정보 개수를 보여요"],
  ];
  expect(within(pop).getAllByRole("checkbox")).toHaveLength(rows.length);
  for (const [name, desc] of rows) {
    expect(within(pop).getByRole("checkbox", { name })).toHaveAccessibleDescription(desc);
  }
  // 옵션 값이 체크 상태에 반영된다.
  expect(within(pop).getByRole("checkbox", { name: "연결 이름은 마우스를 올릴 때만" })).toBeChecked();
  expect(within(pop).getByRole("checkbox", { name: "빠진 정보 숫자" })).not.toBeChecked();
  fireEvent.click(within(pop).getByRole("checkbox", { name: "중복 연결 합치기" }));
  expect(props.onOptionsChange).toHaveBeenCalledWith(expect.objectContaining({ mergeDuplicates: !props.options.mergeDuplicates }));
  // Esc: 닫히고 포커스가 버튼으로 돌아간다.
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "보기 옵션" })).not.toBeInTheDocument();
  expect(open).toHaveFocus();
  // 바깥 클릭.
  fireEvent.click(open);
  expect(screen.getByRole("dialog", { name: "보기 옵션" })).toBeInTheDocument();
  fireEvent.mouseDown(document.body);
  expect(screen.queryByRole("dialog", { name: "보기 옵션" })).not.toBeInTheDocument();
  // 팝오버 안 클릭은 닫지 않는다.
  fireEvent.click(open);
  fireEvent.mouseDown(screen.getByRole("dialog", { name: "보기 옵션" }));
  expect(screen.getByRole("dialog", { name: "보기 옵션" })).toBeInTheDocument();
});

test("위치 옮기기 and 흐름 표시 expose aria-pressed", () => {
  const props = baseProps(emptyState());
  const { rerender } = render(<Canvas {...props} />);
  expect(screen.getByRole("button", { name: "위치 옮기기" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: "흐름 표시" })).toHaveAttribute("aria-pressed", "false");
  fireEvent.click(screen.getByRole("button", { name: "위치 옮기기" }));
  expect(props.onEditModeChange).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole("button", { name: "흐름 표시" }));
  expect(props.onMotionChange).toHaveBeenCalledWith(true);
  rerender(<Canvas {...props} editMode motion />);
  expect(screen.getByRole("button", { name: "위치 옮기기" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "흐름 표시" })).toHaveAttribute("aria-pressed", "true");
});

test("전체 보기 fits", async () => {
  const ow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth");
  const oh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetHeight");
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => 800 });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get(this: HTMLElement) { return this.classList.contains("canvas__toolbar") ? 40 : 600; } });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  try {
    const props = baseProps();
    const { container, rerender } = render(<Canvas {...props} />);
    await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
    const vpEl = container.querySelector(".react-flow__viewport") as HTMLElement;
    await waitFor(() => expect(vpEl.style.transform).toMatch(/translate/));
    const fitted = vpEl.style.transform;
    // 위치 보기로 카메라를 옮겨 놓는다.
    rerender(<Canvas {...props} focusRequest={{ id: "was-1", token: 1 }} />);
    await waitFor(() => expect(vpEl.style.transform).not.toBe(fitted));
    const focused = vpEl.style.transform;
    fireEvent.click(screen.getByRole("button", { name: "전체 보기" }));
    // 전체 보기는 읽을 수 있는 줌 바닥 없이 구성도 전체를 담는다: 모든 노드·영역이 도구 모음 아래 800×600 안에 들어온다.
    await waitFor(() => expect(vpEl.style.transform).not.toBe(focused));
    const m = /translate\(([-\d.e]+)px, ?([-\d.e]+)px\) scale\(([-\d.e]+)\)/.exec(vpEl.style.transform)!;
    const [x, y, z] = [Number(m[1]), Number(m[2]), Number(m[3])];
    expect(z).toBeLessThanOrEqual(Number(/scale\(([-\d.e]+)\)/.exec(fitted)![1]) + 1e-9);
    for (const el of container.querySelectorAll<HTMLElement>(".react-flow__node")) {
      const t = /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(el.style.transform)!;
      const [nx, ny, w, h] = [Number(t[1]), Number(t[2]), parseFloat(el.style.width), parseFloat(el.style.height)];
      expect(nx * z + x).toBeGreaterThanOrEqual(-0.5);
      expect(ny * z + y).toBeGreaterThanOrEqual(48 - 0.5); // 도구 모음(40 + 틈 8) 아래
      expect((nx + w) * z + x).toBeLessThanOrEqual(800.5);
      expect((ny + h) * z + y).toBeLessThanOrEqual(600.5);
    }
  } finally {
    if (ow) Object.defineProperty(HTMLElement.prototype, "offsetWidth", ow);
    if (oh) Object.defineProperty(HTMLElement.prototype, "offsetHeight", oh);
    vi.unstubAllGlobals();
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    class DM { m22 = 1; }
    vi.stubGlobal("DOMMatrixReadOnly", DM);
    vi.stubGlobal("DOMMatrix", DM);
  }
});

test("보기 popover closes when focus leaves it, but not for focus moving inside", () => {
  render(<div><Canvas {...baseProps(emptyState())} /><button type="button">바깥</button></div>);
  const open = screen.getByRole("button", { name: "보기" });
  fireEvent.click(open);
  const pop = screen.getByRole("dialog", { name: "보기 옵션" });
  const boxes = within(pop).getAllByRole("checkbox");
  // 안에서 안으로, 그리고 버튼으로 옮겨도 열려 있다.
  fireEvent.focusOut(boxes[0]!, { relatedTarget: boxes[1]! });
  fireEvent.focusOut(boxes[0]!, { relatedTarget: open });
  expect(screen.getByRole("dialog", { name: "보기 옵션" })).toBeInTheDocument();
  // 바깥 요소로 나가면 닫힌다.
  fireEvent.focusOut(boxes[1]!, { relatedTarget: screen.getByRole("button", { name: "바깥" }) });
  expect(screen.queryByRole("dialog", { name: "보기 옵션" })).not.toBeInTheDocument();
  // Esc 는 여전히 포커스를 버튼으로 돌린다.
  fireEvent.click(open);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(open).toHaveFocus();
});

const hoverEnter = (el: HTMLElement) => fireEvent.mouseEnter(el);
const settle = (ms = 250) => new Promise((r) => setTimeout(r, ms));

test("hover fades non-neighbors when nothing is selected", async () => {
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...baseProps()} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  hoverEnter(nodeEl(container, "was-1")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).not.toBeNull());
  expect(nodeEl(container, "was-1")!.querySelector(".node--faded")).toBeNull();
  expect(container.querySelector(".node--dimmed")).toBeNull();
  fireEvent.mouseLeave(nodeEl(container, "was-1")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).toBeNull());
});

test("selection wins over hover", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelector(".node--dimmed")).not.toBeNull());
  const dimmed = container.querySelectorAll(".node--dimmed").length;
  hoverEnter(container.querySelector(".node--dimmed")!.closest(".react-flow__node") as HTMLElement);
  await settle();
  expect(container.querySelector(".node--faded")).toBeNull();
  expect(container.querySelectorAll(".node--dimmed").length).toBe(dimmed);
});

test("drag suppresses hover", async () => {
  const props = { ...baseProps(), editMode: true };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  const el = nodeEl(container, "was-1")!;
  const win = el.ownerDocument.defaultView as unknown as typeof globalThis;
  const fire = (target: EventTarget, type: string, x: number, y: number) => {
    const ev = new win.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === "mouseup" ? 0 : 1 });
    Object.defineProperty(ev, "view", { value: win });
    target.dispatchEvent(ev);
  };
  fire(el, "mousedown", 10, 10);
  fire(win.document, "mousemove", 60, 60);
  fire(win.document, "mousemove", 80, 80);
  hoverEnter(nodeEl(container, "web-1")!);
  await settle();
  expect(container.querySelector(".node--faded")).toBeNull();
  fire(win.document, "mouseup", 80, 80);
});

test("appearing node is not faded", async () => {
  const props = baseProps();
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "web-1")).not.toBeNull());
  const next = { ...props.state, nodes: { ...props.state.nodes, extra: { ...props.state.nodes["web-1"], id: "extra", label: "extra", parent: null } } };
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} state={next} /></div>);
  await waitFor(() => expect(nodeEl(container, "extra")).not.toBeNull());
  hoverEnter(nodeEl(container, "web-1")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).not.toBeNull());
  expect(nodeEl(container, "extra")!.querySelector(".node--appearing")).not.toBeNull();
  expect(nodeEl(container, "extra")!.querySelector(".node--faded")).toBeNull();
});

test("hover resets on diagram change", async () => {
  const props = baseProps();
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} fitKey="a" /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  hoverEnter(nodeEl(container, "was-1")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).not.toBeNull());
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} fitKey="b" /></div>);
  await waitFor(() => expect(container.querySelector(".node--faded")).toBeNull());
});

test("unknown hover id gives no fade", async () => {
  const props = baseProps();
  const next = { ...props.state, nodes: { ...props.state.nodes, extra: { ...props.state.nodes["web-1"], id: "extra", label: "extra", parent: null } } };
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} state={next} /></div>);
  await waitFor(() => expect(nodeEl(container, "extra")).not.toBeNull());
  hoverEnter(nodeEl(container, "extra")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).not.toBeNull());
  // 호버 중이던 노드가 사라져도 mouseleave 는 오지 않는다.
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "extra")).toBeNull());
  await settle();
  expect(container.querySelector(".node--faded")).toBeNull();
});

test("hover survives a state change that keeps the node", async () => {
  const props = baseProps();
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  hoverEnter(nodeEl(container, "was-1")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).not.toBeNull());
  const next = { ...props.state, nodes: { ...props.state.nodes, extra: { ...props.state.nodes["web-1"], id: "extra", label: "extra", parent: null } } };
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} state={next} /></div>);
  await waitFor(() => expect(nodeEl(container, "extra")).not.toBeNull());
  expect(container.querySelector(".node--faded")).not.toBeNull();
  expect(nodeEl(container, "was-1")!.querySelector(".node--faded")).toBeNull();
});

test("every infra node wrapper carries the full, untruncated name as its accessible name", async () => {
  const props = baseProps();
  const long = "주문결제통합처리애플리케이션서버첫번째인스턴스입니다";
  const state: DiagramState = { ...props.state, nodes: { ...props.state.nodes, "was-1": { ...props.state.nodes["was-1"], label: long, sub: "t3.large" } } };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} state={state} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  // 화면에서는 잘리지만(말풍선 대상) 이름표는 전체다.
  expect(nodeEl(container, "was-1")!.querySelector(".node__label")!.textContent!.endsWith("…")).toBe(true);
  expect(nodeEl(container, "was-1")).toHaveAttribute("aria-label", `${long} · t3.large`);
  for (const el of container.querySelectorAll<HTMLElement>(".react-flow__node-infra")) {
    const n = state.nodes[el.getAttribute("data-id")!];
    expect(el).toHaveAttribute("aria-label", n.sub ? `${n.label} · ${n.sub}` : n.label);
  }
});

test("toolbar offers 이미지 저장, disabled with a reason while the diagram is empty", async () => {
  const { unmount } = render(<Canvas {...baseProps(emptyState())} />);
  const empty = screen.getByRole("button", { name: "이미지 저장" });
  expect(empty).toBeDisabled();
  expect(empty).toHaveAccessibleDescription(/비어 있어/);
  unmount();
  render(<div style={{ width: 800, height: 600 }}><Canvas {...baseProps()} projectName="쇼핑몰" diagramName="운영" /></div>);
  await waitFor(() => expect(screen.getByRole("button", { name: "이미지 저장" })).toBeEnabled());
  expect(within(screen.getByRole("toolbar", { name: "캔버스 도구" })).getByRole("group", { name: "이미지" })).toBeInTheDocument();
});

// ---- 키보드·보조기기 안내 (접근성 점검) ----
const firstNode = async (container: HTMLElement) => {
  await waitFor(() => expect(container.querySelectorAll(".react-flow__node-infra").length).toBeGreaterThan(0));
  return container.querySelector(".react-flow__node-infra") as HTMLElement;
};
const description = (el: HTMLElement) => document.getElementById(el.getAttribute("aria-describedby")!)?.textContent ?? "";

test("node wrappers describe the real keyboard behavior in Korean (no delete; arrows only in edit mode)", async () => {
  const props = baseProps();
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const node = await firstNode(container);
  expect(description(node)).toBe("Enter 나 Space 로 노드를 선택하거나 선택을 풀고, Esc 로 선택을 풉니다. 화살표 키로 가까운 노드나 영역으로 옮겨 가고, Home 과 End 로 처음과 끝으로 갑니다.");
  expect(container.textContent).not.toMatch(/Press|delete/i);
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} editMode /></div>);
  await waitFor(() => expect(description(node)).toContain("편집 모드에서는 선택한 노드를 화살표 키로 옮길 수 있습니다"));
  expect(description(node)).not.toMatch(/지우|삭제/);
});

test("Enter or Space on a focused node selects it like a click; Escape clears the selection", async () => {
  const props = baseProps();
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const node = await firstNode(container);
  const id = node.getAttribute("data-id")!;
  node.focus();
  fireEvent.keyDown(node, { key: "Enter" });
  expect(props.onSelect).toHaveBeenLastCalledWith(id);
  fireEvent.keyDown(node, { key: " " });
  expect(props.onSelect).toHaveBeenLastCalledWith(id);
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} options={{ ...props.options, selectedId: id }} /></div>);
  fireEvent.keyDown(node, { key: " " });
  expect(props.onSelect).toHaveBeenLastCalledWith(null);
  vi.mocked(props.onSelect).mockClear();
  fireEvent.keyDown(node, { key: "Escape" });
  expect(props.onSelect).toHaveBeenCalledWith(null);
});

test("arrow keys move the selected node only in edit mode and save its position when the key is released", async () => {
  const props = baseProps();
  const { container, rerender } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  const node = await firstNode(container);
  const id = node.getAttribute("data-id")!;
  const selectedOpts = { ...props.options, selectedId: id };
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} options={selectedOpts} /></div>);
  node.focus();
  fireEvent.keyDown(node, { key: "ArrowRight" });
  fireEvent.keyUp(node, { key: "ArrowRight" });
  expect(props.onPinnedChange).not.toHaveBeenCalled();
  rerender(<div style={{ width: 800, height: 600 }}><Canvas {...props} options={selectedOpts} editMode /></div>);
  const before = node.style.transform;
  fireEvent.keyDown(node, { key: "ArrowRight" });
  await waitFor(() => expect(node.style.transform).not.toBe(before));
  fireEvent.keyUp(node, { key: "ArrowRight" });
  expect(props.onPinnedChange).toHaveBeenCalledTimes(1);
  const saved = vi.mocked(props.onPinnedChange).mock.calls[0][0][id];
  expect(saved).toBeDefined();
  expect(node.style.transform).toContain(`${saved.x}px`);
});

// ---- 키보드 다듬기 (리뷰 반영) ----
const flowUi = (props: CanvasProps, extra: Partial<CanvasProps> = {}) => (
  <div style={{ width: 800, height: 600 }}><Canvas {...props} {...extra} /></div>
);
const selectedEditing = async (extra: Partial<CanvasProps> = {}) => {
  const props = baseProps();
  const { container, rerender } = render(flowUi(props));
  const node = await firstNode(container);
  const id = node.getAttribute("data-id")!;
  const opts = { ...props.options, selectedId: id };
  rerender(flowUi(props, { options: opts, editMode: true, ...extra }));
  node.focus();
  return { props, container, rerender, node, id, opts };
};

test("held Enter/Space (key repeat) is ignored and Space does not scroll", async () => {
  const props = baseProps();
  const { container } = render(flowUi(props));
  const node = await firstNode(container);
  node.focus();
  fireEvent.keyDown(node, { key: "Enter", repeat: true });
  expect(props.onSelect).not.toHaveBeenCalled();
  const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
  node.dispatchEvent(space);
  expect(space.defaultPrevented).toBe(true);
  expect(props.onSelect).toHaveBeenCalledTimes(1);
});

test("Enter on a zone selects it like its name pill; Enter again or Escape clears it", async () => {
  const props = baseProps();
  const { container, rerender } = render(flowUi(props, { options: { ...props.options, selectedId: "x" } }));
  await waitFor(() => expect(container.querySelector(".react-flow__node-zone")).not.toBeNull());
  const zone = container.querySelector(".react-flow__node-zone") as HTMLElement;
  const id = zone.getAttribute("data-id")!;
  zone.focus();
  fireEvent.keyDown(zone, { key: "Enter" });
  expect(props.onSelect).toHaveBeenLastCalledWith(id);
  rerender(flowUi(props, { options: { ...props.options, selectedId: id } }));
  fireEvent.keyDown(zone, { key: "Enter" });
  expect(props.onSelect).toHaveBeenLastCalledWith(null);
  vi.mocked(props.onSelect).mockClear();
  fireEvent.keyDown(zone, { key: "Escape" });
  expect(props.onSelect).toHaveBeenCalledWith(null);
});

test("releasing an arrow when the node ended where it started saves nothing", async () => {
  const { props, node } = await selectedEditing();
  const before = node.style.transform;
  // 오른쪽·왼쪽을 한 번씩: 제자리로 돌아온다.
  fireEvent.keyDown(node, { key: "ArrowRight" });
  await waitFor(() => expect(node.style.transform).not.toBe(before));
  fireEvent.keyDown(node, { key: "ArrowLeft" });
  await waitFor(() => expect(node.style.transform).toBe(before));
  fireEvent.keyUp(node, { key: "ArrowLeft" });
  expect(props.onPinnedChange).not.toHaveBeenCalled();
  // 화살표가 아닌 키를 놓아도 저장하지 않는다.
  fireEvent.keyUp(node, { key: "Shift" });
  expect(props.onPinnedChange).not.toHaveBeenCalled();
});

test("leaving edit mode before the key is released saves nothing", async () => {
  const { props, node, rerender, opts } = await selectedEditing();
  fireEvent.keyDown(node, { key: "ArrowRight" });
  rerender(flowUi(props, { options: opts, editMode: false }));
  fireEvent.keyUp(node, { key: "ArrowRight" });
  expect(props.onPinnedChange).not.toHaveBeenCalled();
});

test("focus leaving the canvas or a selection change drops a pending move", async () => {
  const { props, node, rerender, opts } = await selectedEditing();
  fireEvent.keyDown(node, { key: "ArrowRight" });
  const outside = document.createElement("button");
  document.body.appendChild(outside);
  outside.focus();
  fireEvent.keyUp(node, { key: "ArrowRight" });
  expect(props.onPinnedChange).not.toHaveBeenCalled();
  node.focus();
  fireEvent.keyDown(node, { key: "ArrowRight" });
  rerender(flowUi(props, { options: { ...opts, selectedId: null }, editMode: true }));
  fireEvent.keyUp(node, { key: "ArrowRight" });
  expect(props.onPinnedChange).not.toHaveBeenCalled();
  outside.remove();
});

test("with several nodes selected, every moved node is saved in one call", async () => {
  const { props, container, node, id } = await selectedEditing();
  const other = [...container.querySelectorAll<HTMLElement>(".react-flow__node-infra")].find((n) => n.getAttribute("data-id") !== id)!;
  const otherId = other.getAttribute("data-id")!;
  fireEvent.keyDown(document, { key: "Control" });
  fireEvent.click(other);
  fireEvent.keyUp(document, { key: "Control" });
  await waitFor(() => expect(other).toHaveClass("selected"));
  expect(node).toHaveClass("selected");
  node.focus();
  fireEvent.keyDown(node, { key: "ArrowDown" });
  fireEvent.keyUp(node, { key: "ArrowDown" });
  expect(props.onPinnedChange).toHaveBeenCalledTimes(1);
  const saved = vi.mocked(props.onPinnedChange).mock.calls[0][0];
  expect(Object.keys(saved).sort()).toEqual([id, otherId].sort());
});

const groupEl = (c: HTMLElement, id: string) => c.querySelector(`.react-flow__node-zone[data-id="${id}"] .group`);

test("selection dims zones without any linked node", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelector(".group--dimmed")).not.toBeNull());
  // 고른 노드가 든 영역과 그 조상은 흐리지 않는다.
  for (const id of ["was-pair", "private-zone", "idc-main"]) expect(groupEl(container, id)!.classList.contains("group--dimmed"), id).toBe(false);
  // 이어진 노드가 하나도 없는 영역은 흐린다.
  expect(groupEl(container, "db-pair")!.classList.contains("group--dimmed")).toBe(true);
});

test("hover does not dim zones", async () => {
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...baseProps()} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  hoverEnter(nodeEl(container, "was-1")!);
  await waitFor(() => expect(container.querySelector(".node--faded")).not.toBeNull());
  expect(container.querySelector(".group--dimmed")).toBeNull();
});

const pillEl = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`.react-flow__viewport-portal .zone-names .group__name[data-zone-id="${id}"]`);

test("zone names are drawn in their own layer in the viewport portal, not inside GroupBox", async () => {
  const props = baseProps();
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(container.querySelector(".react-flow__viewport-portal .zone-names")).not.toBeNull());
  const zones = container.querySelectorAll(".react-flow__node-zone");
  expect(zones.length).toBeGreaterThan(0);
  for (const z of zones) {
    expect(z.querySelector(".group__name")).toBeNull();
    const id = z.getAttribute("data-id")!;
    expect(pillEl(container, id), id).not.toBeNull();
    // 영역 이름은 노드 래퍼의 이름표와 접기 단추의 숨긴 이름으로 그대로 읽힌다.
    expect(z.getAttribute("aria-label")).toBe(pillEl(container, id)!.textContent);
    expect(z.querySelector(".group__toggle-name")).toHaveTextContent(pillEl(container, id)!.textContent!);
  }
  // 이름 알약을 누르면 그 영역을 고른다(영역 바탕은 선택을 푼다).
  const zoneId = zones[zones.length - 1].getAttribute("data-id")!;
  fireEvent.click(pillEl(container, zoneId)!);
  expect(props.onSelect).toHaveBeenLastCalledWith(zoneId);
  // 머리를 눌렀을 때처럼 영역 래퍼가 포커스를 받고, 다음 Tab 이 돌아올 곳(tabindex 0)이 된다.
  const wrapper = container.querySelector<HTMLElement>(`.react-flow__node-zone[data-id="${zoneId}"]`)!;
  expect(document.activeElement).toBe(wrapper);
  await waitFor(() => expect(wrapper).toHaveAttribute("tabindex", "0"));
});

test("with a node selected, a zone with no linked node has a dimmed name pill", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "was-1" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(pillEl(container, "db-pair")).not.toBeNull());
  expect(pillEl(container, "db-pair")).toHaveClass("group--dimmed");
  for (const id of ["was-pair", "private-zone", "idc-main"]) expect(pillEl(container, id)!.classList.contains("group--dimmed"), id).toBe(false);
});

test("flow prop dims zones without step nodes and nodes outside the flow", async () => {
  const props = baseProps();
  const flow = { steps: [{ edge: "e-client-web-fw-external", n: 1, short: "접속" }, { edge: "e-fw-external-web-pair", n: 2, short: "웹으로 넘김" }] };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} flow={flow} /></div>);
  await waitFor(() => expect(container.querySelector(".group--dimmed")).not.toBeNull());
  // 흐름이 지나는 노드는 흐리지 않고, 그 밖의 노드는 흐린다.
  for (const id of ["client-web", "fw-external", "web-1"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).toBeNull();
  for (const id of ["was-1", "db-primary"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).not.toBeNull();
  // 단계 노드가 든 영역과 조상은 밝고, 단계 노드가 없는 영역은 흐리다.
  for (const id of ["dmz-zone", "web-pair", "idc-main"]) expect(groupEl(container, id)!.classList.contains("group--dimmed"), id).toBe(false);
  for (const id of ["db-pair", "was-pair"]) expect(groupEl(container, id)!.classList.contains("group--dimmed"), id).toBe(true);
  // 단계 글자가 그려진다.
  expect([...container.querySelectorAll(".edge-step-label")].map((t) => t.textContent)).toEqual(["1. 접속", "2. 웹으로 넘김"]);
});

test("an aux flow step stays drawn and numbered while aux edges are hidden", async () => {
  const { state } = applyCommands(fx("s2"), [{ op: "add_edge", from: "was-1", to: "db-proxy", edge_kind: "aux" }]);
  const aux = Object.values(state.edges).find((e) => e.edgeKind === "aux")!;
  const props = baseProps(state);
  expect(props.options.hideAux).toBe(true);
  const flow = { steps: [{ edge: "e-client-web-fw-external", n: 1, short: "접속" }, { edge: aux.id, n: 2, short: "상태 확인" }] };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} flow={flow} /></div>);
  await waitFor(() => expect(container.querySelectorAll(".edge-step-label")).toHaveLength(2));
  expect([...container.querySelectorAll(".edge-step-label")].map((t) => t.textContent)).toEqual(["1. 접속", "2. 상태 확인"]);
  for (const id of ["was-1", "db-proxy"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).toBeNull();
  expect(nodeEl(container, "db-primary")!.querySelector(".node--dimmed")).not.toBeNull();
});

test("a step inside one collapsed zone lights that collapsed box", async () => {
  const props = baseProps();
  props.options = { ...props.options, collapsed: new Set(["idc-main"]) };
  const flow = { steps: [{ edge: "e-fw-external-web-pair", n: 1, short: "웹으로 넘김" }] };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} flow={flow} /></div>);
  await waitFor(() => expect(nodeEl(container, "client-web")!.querySelector(".node--dimmed")).not.toBeNull());
  expect(groupEl(container, "idc-main")!.classList.contains("group--dimmed")).toBe(false);
});

test("손가락으로 쓰는 화면에서는 연결 이름 옵션을 '누를 때만'이라고 부른다", () => {
  const original = window.matchMedia;
  window.matchMedia = ((q: string) => ({ matches: q === "(pointer: coarse)", media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  try {
    render(<Canvas {...baseProps(emptyState())} />);
    fireEvent.click(screen.getByRole("button", { name: "보기" }));
    const pop = screen.getByRole("dialog", { name: "보기 옵션" });
    expect(within(pop).getByRole("checkbox", { name: "연결 이름은 누를 때만" })).toHaveAccessibleDescription("캔버스를 깔끔하게 보여요");
    expect(within(pop).queryByRole("checkbox", { name: "연결 이름은 마우스를 올릴 때만" })).toBeNull();
  } finally {
    window.matchMedia = original;
  }
});

test("이름을 붙인 도구 모음이 한 줄에 안 들면 아이콘만 보이고 이름은 툴팁으로 준다", () => {
  const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetTop")!;
  // 마지막 묶음(이미지)이 둘째 줄로 내려간 것처럼 잰다.
  Object.defineProperty(HTMLElement.prototype, "offsetTop", {
    configurable: true,
    get(this: HTMLElement) {
      return this.getAttribute("aria-label") === "이미지" ? 40 : 0;
    },
  });
  try {
    render(<Canvas {...baseProps(emptyState())} />);
    const bar = screen.getByRole("toolbar", { name: "캔버스 도구" });
    expect(bar).toHaveAttribute("data-compact");
    expect(screen.getByRole("button", { name: "자동 정렬" })).toHaveAttribute("title", "자동 정렬");
    expect(screen.getByRole("button", { name: "보기" })).toHaveAttribute("title", "보기");
  } finally {
    Object.defineProperty(HTMLElement.prototype, "offsetTop", desc);
  }
});

test("한 줄에 들면 이름을 보이고 툴팁을 겹쳐 두지 않는다", () => {
  render(<Canvas {...baseProps(emptyState())} />);
  expect(screen.getByRole("toolbar", { name: "캔버스 도구" })).not.toHaveAttribute("data-compact");
  expect(screen.getByRole("button", { name: "자동 정렬" })).not.toHaveAttribute("title");
});

test("a selected zone keeps its inside lit, and the crossing edges with their outside ends", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "private-zone" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(nodeEl(container, "was-1")).not.toBeNull());
  // 안의 노드(하위 영역 안까지)와 경계를 넘어 이어진 바깥 끝(web-1·web-2)은 밝고, 그 밖은 흐리다.
  for (const id of ["was-1", "was-2", "db-proxy", "db-primary", "db-standby", "web-1", "web-2"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).toBeNull();
  for (const id of ["client-web", "fw-external"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).not.toBeNull();
  // 하위 영역도 밝다.
  for (const id of ["was-pair", "db-pair"]) expect(groupEl(container, id)!.classList.contains("group--dimmed"), id).toBe(false);
  // 안끼리·경계를 넘는 선은 밝고, 바깥끼리 선(client-web → fw-external)은 흐리다.
  const edgeOf = (from: string, to: string) => Object.values(props.state.edges).find((e) => e.from === from && e.to === to)!.id;
  const seg = (id: string) => container.querySelector(`[data-edge-id="${id}"]`);
  await waitFor(() => expect(seg(edgeOf("client-web", "fw-external"))).not.toBeNull());
  expect(seg(edgeOf("client-web", "fw-external"))).toHaveClass("edge--dim");
  expect(container.querySelectorAll(".edge-seg:not(.edge--dim)").length).toBeGreaterThan(0);
});

test("clicking the name pill of the selected zone clears the selection and the zone shows the selected ring", async () => {
  const props = baseProps();
  props.options = { ...props.options, selectedId: "was-pair" };
  const { container } = render(<div style={{ width: 800, height: 600 }}><Canvas {...props} /></div>);
  await waitFor(() => expect(pillEl(container, "was-pair")).not.toBeNull());
  expect(container.querySelector('.react-flow__node-zone[data-id="was-pair"] .group')).toHaveClass("group--selected");
  fireEvent.click(pillEl(container, "was-pair")!);
  expect(props.onSelect).toHaveBeenLastCalledWith(null);
});

// ---- 줄기 펼치기 ----
describe("줄기 펼치기", () => {
  const node = (id: string, label: string, parent: string | null) => ({ id, kind: "web_server" as const, label, parent, attrs: {} });
  const st = (): DiagramState => ({
    ...emptyState(),
    groups: {
      z: { id: "z", groupKind: "subnet_private", label: "웹 구역", parent: null },
      far: { id: "far", groupKind: "subnet_private", label: "먼 구역", parent: null },
    },
    nodes: { alb: node("alb", "부하 분산", null), w1: node("w1", "웹 1", "z"), w2: node("w2", "웹 2", "z"), x: node("x", "엑스", "far"), y: node("y", "와이", "far") },
    edges: {
      e1: { id: "e1", from: "alb", to: "w1", edgeKind: "request" },
      e2: { id: "e2", from: "alb", to: "w2", edgeKind: "request" },
      e3: { id: "e3", from: "x", to: "y", edgeKind: "request" },
    },
  });
  const rect = (id: string, parent: string | null, x: number, y: number, displayLabel: string) => ({ id, parent, x, y, width: 130, height: 52, displayLabel });
  // e1·e2 는 부하 분산 아래 (165,52)→(165,110) 을 함께 쓰고 갈라진다. e3 은 따로.
  const trunkLayout = (): Layout => ({
    nodes: { alb: rect("alb", null, 100, 0, "부하 분산"), w1: rect("w1", "z", 20, 170, "웹 1"), w2: rect("w2", "z", 180, 170, "웹 2"), x: rect("x", "far", 400, 0, "엑스"), y: rect("y", "far", 400, 170, "와이") },
    groups: { z: { id: "z", parent: null, x: 0, y: 140, width: 330, height: 100 }, far: { id: "far", parent: null, x: 380, y: -30, width: 170, height: 270 } },
    edges: [
      { id: "e1", points: [{ x: 165, y: 52 }, { x: 165, y: 110 }, { x: 85, y: 110 }, { x: 85, y: 170 }] },
      { id: "e2", points: [{ x: 165, y: 52 }, { x: 165, y: 110 }, { x: 245, y: 110 }, { x: 245, y: 170 }] },
      { id: "e3", points: [{ x: 465, y: 52 }, { x: 465, y: 170 }] },
    ],
    width: 600,
    height: 260,
    labels: [],
    labelBlocked: [],
  });
  const opened = { segKey: "k", edgeIds: ["e1", "e2"], at: { x: 165, y: 80 } };
  let real: typeof layoutMod.layoutDiagram;
  beforeEach(async () => {
    real = (await vi.importActual<typeof import("@/canvas/layout")>("@/canvas/layout")).layoutDiagram;
    vi.mocked(layoutMod.layoutDiagram).mockImplementation(async () => trunkLayout());
    vi.mocked(trunkMod.nextTrunk).mockClear();
  });
  afterEach(() => {
    vi.mocked(layoutMod.layoutDiagram).mockImplementation(real);
  });
  const frame = (p: CanvasProps) => <div style={{ width: 800, height: 600 }}><Canvas {...p} /></div>;
  const hitOf = (c: HTMLElement) => c.querySelector<SVGPathElement>(".edge-seg-hit");

  test("공유 조각을 누르면 nextTrunk 의 trunk 로 onTrunkChange, select 가 있으면 onSelect", async () => {
    const props: CanvasProps = { ...baseProps(st()), onTrunkChange: vi.fn() };
    const { container, rerender } = render(frame(props));
    await waitFor(() => expect(hitOf(container)).not.toBeNull());
    fireEvent.click(hitOf(container)!);
    expect(trunkMod.nextTrunk).toHaveBeenLastCalledWith(null, expect.objectContaining({ segKey: expect.any(String) }));
    const first = vi.mocked(props.onTrunkChange!).mock.calls[0]![0]!;
    expect([...first.edgeIds].sort()).toEqual(["e1", "e2"]);
    expect(props.onSelect).not.toHaveBeenCalled();
    // 펼친 줄기를 다시 누르면 지금 펼침을 그대로 넘긴다.
    rerender(frame({ ...props, trunk: first }));
    fireEvent.click(hitOf(container)!);
    expect(trunkMod.nextTrunk).toHaveBeenLastCalledWith(first, expect.anything());
    expect(props.onTrunkChange).toHaveBeenLastCalledWith(first);
    // 한 연결로 좁혀지면(select) 펼침을 풀고 그 연결을 고른다.
    vi.mocked(trunkMod.nextTrunk).mockReturnValueOnce({ trunk: null, select: "e2" });
    fireEvent.click(hitOf(container)!);
    expect(props.onTrunkChange).toHaveBeenLastCalledWith(null);
    expect(props.onSelect).toHaveBeenLastCalledWith("e2");
  });

  test("onTrunkChange 가 없거나 흐름을 보는 중이면 공유 조각 누르는 자리도 펼침도 없다", async () => {
    const { container, rerender } = render(frame(baseProps(st())));
    await waitFor(() => expect(nodeEl(container, "w1")).not.toBeNull());
    await waitFor(() => expect(container.querySelector(".edge-seg")).not.toBeNull());
    expect(hitOf(container)).toBeNull();
    const flow = { steps: [{ edge: "e3", n: 1, short: "x" }] };
    rerender(frame({ ...baseProps(st()), onTrunkChange: vi.fn(), trunk: opened, flow }));
    await waitFor(() => expect(container.querySelector(".edge-step-label")).not.toBeNull());
    expect(hitOf(container)).toBeNull();
    expect(container.querySelector(".edge-trunk")).toBeNull();
    // 흐름 강조를 따른다: 흐름 밖 노드는 흐리다(펼친 줄기 끝이라도).
    expect(nodeEl(container, "w1")!.querySelector(".node--dimmed")).not.toBeNull();
  });

  test("펼친 동안 Esc·빈 곳·영역 바탕을 누르면 onTrunkChange(null), 펼침이 없으면 부르지 않는다", async () => {
    const props: CanvasProps = { ...baseProps(st()), onTrunkChange: vi.fn() };
    const { container, rerender } = render(frame({ ...props, trunk: opened }));
    await waitFor(() => expect(nodeEl(container, "x")).not.toBeNull());
    const x = nodeEl(container, "x")!;
    x.focus();
    fireEvent.keyDown(x, { key: "Escape" });
    expect(props.onTrunkChange).toHaveBeenCalledTimes(1);
    expect(props.onTrunkChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(container.querySelector(".react-flow__pane")!);
    expect(props.onTrunkChange).toHaveBeenCalledTimes(2);
    expect(props.onTrunkChange).toHaveBeenLastCalledWith(null);
    fireEvent.click(container.querySelector('.react-flow__node-zone[data-id="far"]')!);
    expect(props.onTrunkChange).toHaveBeenCalledTimes(3);
    expect(props.onTrunkChange).toHaveBeenLastCalledWith(null);
    expect(props.onSelect).not.toHaveBeenCalledWith(expect.any(String));
    rerender(frame(props));
    fireEvent.keyDown(x, { key: "Escape" });
    fireEvent.click(container.querySelector(".react-flow__pane")!);
    expect(props.onTrunkChange).toHaveBeenCalledTimes(3);
  });

  test("펼친 동안 펼친 선의 두 끝이 아닌 노드는 흐리고, 두 끝 노드와 그 조상 영역은 밝다", async () => {
    const props: CanvasProps = { ...baseProps(st()), onTrunkChange: vi.fn(), trunk: opened };
    const { container } = render(frame(props));
    await waitFor(() => expect(nodeEl(container, "x")?.querySelector(".node--dimmed") ?? null).not.toBeNull());
    for (const id of ["alb", "w1", "w2"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).toBeNull();
    for (const id of ["x", "y"]) expect(nodeEl(container, id)!.querySelector(".node--dimmed"), id).not.toBeNull();
    expect(groupEl(container, "z")!.classList.contains("group--dimmed")).toBe(false);
    expect(groupEl(container, "far")!.classList.contains("group--dimmed")).toBe(true);
    // 선도 같은 강조를 쓴다: 펼친 선은 밝고 나머지는 흐리다.
    expect(container.querySelector('[data-edge-id="e3"]')).toHaveClass("edge--dim");
    expect(container.querySelector('[data-edge-id="e1"]')).not.toHaveClass("edge--dim");
    // 꼬리표의 먼 끝 이름은 표시 그래프의 이름이다.
    expect([...container.querySelectorAll(".edge-trunk-tag__text")].map((t) => t.textContent).sort()).toEqual(["웹 1", "웹 2"]);
  });

  test("공유 조각에 마우스를 올리면 그 선들의 두 끝이 아닌 노드가 호버 흐림이 되고, 떠나면 풀린다", async () => {
    const props: CanvasProps = { ...baseProps(st()), onTrunkChange: vi.fn() };
    const { container } = render(frame(props));
    await waitFor(() => expect(hitOf(container)).not.toBeNull());
    expect(container.querySelector(".node--faded")).toBeNull();
    fireEvent.mouseEnter(hitOf(container)!);
    await waitFor(() => expect(nodeEl(container, "x")!.querySelector(".node--faded")).not.toBeNull());
    expect(nodeEl(container, "y")!.querySelector(".node--faded")).not.toBeNull();
    for (const id of ["alb", "w1", "w2"]) expect(nodeEl(container, id)!.querySelector(".node--faded"), id).toBeNull();
    // 호버는 영역을 흐리지 않는다.
    expect(container.querySelector(".node--dimmed")).toBeNull();
    fireEvent.mouseLeave(hitOf(container)!);
    await waitFor(() => expect(container.querySelector(".node--faded")).toBeNull());
  });

  test("펼친 선이 표시 그래프에서 모두 사라지면 빈 강조(모두 흐림)를 남기지 않는다", async () => {
    const props: CanvasProps = { ...baseProps(st()), onTrunkChange: vi.fn(), trunk: { ...opened, edgeIds: ["gone-1", "gone-2"] } };
    const { container } = render(frame(props));
    await waitFor(() => expect(nodeEl(container, "x")).not.toBeNull());
    await waitFor(() => expect(container.querySelector(".edge-seg")).not.toBeNull());
    expect(container.querySelector(".node--dimmed")).toBeNull();
    expect(container.querySelector(".group--dimmed")).toBeNull();
  });
});
