import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const hookState = vi.hoisted(() => ({ send: vi.fn(), busy: false, onCommand: null as null | ((c: unknown) => void), badgeFns: [] as unknown[], warnFns: [] as unknown[], lines: [] as unknown[], insets: [] as unknown[], focus: [] as unknown[], turn: null as null | { onDone(): void; onInterrupted(): void; onRelayout?(direction?: "down" | "right" | "fit"): void; onRejected?(text: string): boolean; onSessionLines?(key: string, fn: (ls: { id: string; kind: string; text: string }[]) => { id: string; kind: string; text: string }[]): void }, pushLine: vi.fn(), pinned: [] as unknown[], fitRequest: [] as unknown[], direction: [] as unknown[], arrangeRequest: [] as unknown[], arrange: null as null | ((d: "down" | "right") => void), fitAll: [] as unknown[], placed: null as null | ((locate: (id: string) => { x: number; y: number } | null) => void), flow: [] as unknown[], selected: [] as unknown[], turnMarks: [] as unknown[], frames: [] as unknown[], samplesReq: [] as (number | undefined)[], refresh: vi.fn(), rfNodes: false, trunk: [] as unknown[], optionsChange: null as null | ((o: unknown) => void), optionsSeen: null as unknown, pinnedChange: null as null | ((p: unknown) => void), trunkChange: null as null | ((t: { segKey: string; edgeIds: string[]; at: { x: number; y: number } } | null) => void) }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: hookState.refresh }) }));
vi.mock("@/app/(app)/share-actions", () => ({ createShareLinkAction: vi.fn(), listShareLinksAction: vi.fn(async () => ({ ok: true, links: [] })), revokeShareLinkAction: vi.fn() }));
vi.mock("@/app/(app)/actions", () => ({
  clearPinnedAction: vi.fn(async () => undefined), getVersionAction: vi.fn(), importSampleAction: vi.fn(),
  setLayoutDirectionAction: vi.fn(async () => ({ ok: true })),
  listVersionsAction: vi.fn(async () => []), restoreVersionAction: vi.fn(), savePinnedAction: vi.fn(async () => ({ ok: true })),
  saveFieldsAction: vi.fn(async () => ({ ok: true, number: 2 })),
  setWarningIgnoredAction: vi.fn(async () => ({ ok: true, number: 2 })),
  setZoneTypeAction: vi.fn(async () => ({ ok: true, number: 2 })),
  listTermsAction: vi.fn(async () => []),
  confirmAssumptionAction: vi.fn(async () => ({ ok: true })),
  removeNoLinkAction: vi.fn(async () => ({ ok: true, number: 2 })),
  renameFlowAction: vi.fn(async () => ({ ok: true })), deleteFlowAction: vi.fn(async () => ({ ok: true })), confirmFlowAction: vi.fn(async () => ({ ok: true })), removeFlowStepAction: vi.fn(async () => ({ ok: true })),
}));
vi.mock("@/canvas/Canvas", () => ({
  Canvas: ({ flow, options, state, pinned, fitRequest, fitAllSignal, direction, onArrange, arrangeRequest, fitKey, cameraInsets, focusRequest, onMention, onAskNode, onBadgeClick, onWarnBadgeClick, onSelect, onImportSample, samplesOpenRequest, onPlaced, turnMarks, frameRequest, trunk, onTrunkChange, onOptionsChange, onPinnedChange }: { onOptionsChange?: (o: never) => void; onPinnedChange?: (p: never) => void; trunk?: unknown; onTrunkChange?: (t: { segKey: string; edgeIds: string[]; at: { x: number; y: number } } | null) => void; frameRequest?: { ids: string[]; token: number }; turnMarks?: { added: Set<string>; changed: Set<string> }; flow?: unknown; options: { selectedId: string | null }; onAskNode?: (id: string) => void;  onPlaced?: (l: (id: string) => { x: number; y: number } | null) => void; onImportSample?: (id: string) => void; samplesOpenRequest?: number; state: { nodes: object }; pinned: unknown; fitRequest?: unknown; fitAllSignal?: unknown; direction: "down" | "right"; onArrange(d: "down" | "right"): void; arrangeRequest?: { choice: string; token: number }; fitKey?: string; cameraInsets?: unknown; focusRequest?: unknown; onMention?: (id: string) => void; onBadgeClick?: (id: string) => void; onWarnBadgeClick?: (id: string) => void; onSelect: (id: string | null) => void }) => {
    hookState.samplesReq.push(samplesOpenRequest);
    hookState.flow.push(flow ?? null);
    hookState.trunk.push(trunk ?? null);
    hookState.trunkChange = onTrunkChange ?? null;
    hookState.optionsChange = (onOptionsChange as never) ?? null;
    hookState.optionsSeen = options;
    hookState.pinnedChange = (onPinnedChange as never) ?? null;
    hookState.selected.push(options.selectedId);
    hookState.turnMarks.push(turnMarks ?? null);
    hookState.frames.push(frameRequest ?? null);
    hookState.insets.push(cameraInsets);
    hookState.placed = onPlaced ?? null;
    hookState.pinned.push(pinned);
    hookState.fitRequest.push(fitRequest);
    hookState.direction.push(direction);
    hookState.arrangeRequest.push(arrangeRequest ?? null);
    hookState.arrange = onArrange;
    hookState.fitAll.push(fitAllSignal);
    hookState.focus.push(focusRequest);
    hookState.badgeFns.push(onBadgeClick);
    hookState.warnFns.push(onWarnBadgeClick);
    return (
    <div>
      <div data-testid="n">{Object.keys(state.nodes).join(",")}</div>
      {hookState.rfNodes && Object.keys(state.nodes).map((id) => <div key={id} className="react-flow__node" data-id={id}><div className="node">{id}</div></div>)}
      <div data-testid="fit">{fitKey}</div>
      {onMention && <button onClick={() => onMention("a")}>멘션a</button>}
      {onAskNode && <button onClick={() => onAskNode("a")}>메뉴로 묻기a</button>}
      {onBadgeClick && <button onClick={() => onBadgeClick("a")}>배지a</button>}
      {onWarnBadgeClick && <button onClick={() => onWarnBadgeClick("b")}>경고배지b</button>}
      <button onClick={() => onSelect("b")}>선택b</button>
      <button onClick={() => onSelect("a")}>선택a</button>
      <button onClick={() => onSelect("e1")}>선택e1</button>
      <button onClick={() => onArrange(direction)}>자동정렬</button>
      {onImportSample && <button onClick={() => onImportSample("s")}>샘플 불러오기</button>}
      <button onClick={() => onSelect(null)}>선택해제</button>
    </div>
    );
  },
}));
// 학습 차례 뒤 저장된 줄로 대화를 바꾸는 고리(useChatTurn.replaceLines).
const chatExtra = vi.hoisted(() => ({ replaceLines: vi.fn() }));
vi.mock("@/ui/chat/useChatTurn", () => ({
  useChatTurn: (a: { onCommand: (c: unknown) => void; onDone(): void; onInterrupted(): void; onRelayout?(direction?: "down" | "right" | "fit"): void }) => {
    hookState.onCommand = a.onCommand;
    hookState.turn = a;
    return { lines: hookState.lines, busy: hookState.busy, send: hookState.send, stop: vi.fn(), pushLine: hookState.pushLine, replaceLines: chatExtra.replaceLines };
  },
}));

import { readFileSync } from "node:fs";

import { clearPinnedAction, confirmAssumptionAction, getVersionAction, importSampleAction, listVersionsAction, removeFlowStepAction, removeNoLinkAction, restoreVersionAction, saveFieldsAction, setLayoutDirectionAction, setWarningIgnoredAction, setZoneTypeAction } from "@/app/(app)/actions";
import { emptyState } from "@/domain/types";
import { DiagramWorkspace } from "@/ui/DiagramWorkspace";
import { NARROW_QUERY, ShellProvider } from "@/ui/Shell";
import { POLL_MS } from "@/ui/useRemoteChanges";

import { KNOWLEDGE, adminCase } from "../fixtures/network";

/** 글자가 여러 요소(이름·선 화살표·숨긴 화살표 글자)로 나뉜 덩이를 전체 글자로 찾는다: 그 글자를 다 가진 가장 안쪽 요소. */
const whole = (text: string) => (_: string, el: Element | null) => !!el && el.textContent === text && ![...el.children].some((c) => c.textContent === text);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
// jsdom 에는 scrollIntoView 가 없다: 테스트마다 끼우고 원래대로 돌려 둔다.
const origScroll = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  if (origScroll) Object.defineProperty(Element.prototype, "scrollIntoView", origScroll);
  else delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

const mk = (n: number, ids: string[]) => ({
  number: n,
  state: { ...emptyState(), nodes: Object.fromEntries(ids.map((id) => [id, { id, kind: "server", label: id, parent: null, attrs: {} }])) },
});
const ui = (latest: ReturnType<typeof mk>) => (
  <DiagramWorkspace diagramId="d" name="n" latest={latest as never} initialPinned={{}} samples={[]} />
);

test("newer server state is not adopted while busy, then adopted after", () => {
  hookState.busy = true;
  const { rerender } = render(ui(mk(1, ["a"])));
  act(() => hookState.onCommand!({ op: "add_node", id: "b", kind: "server", label: "b", parent: null }));
  expect(screen.getByTestId("n")).toHaveTextContent("a,b");
  rerender(ui(mk(2, ["a", "x"])));
  expect(screen.getByTestId("n")).toHaveTextContent("a,b");
  hookState.busy = false;
  rerender(ui(mk(2, ["a", "x"])));
  expect(screen.getByTestId("n")).toHaveTextContent("a,x");
});

describe("배치 방향과 자동 정렬", () => {
  const arrangeUi = (pinned = {}) => (
    <DiagramWorkspace diagramId="d" name="n" latest={mk(1, ["a"]) as never} initialPinned={pinned} samples={[]} initialDirection="down" />
  );
  beforeEach(() => {
    hookState.busy = false;
    vi.mocked(clearPinnedAction).mockClear();
    vi.mocked(setLayoutDirectionAction).mockReset().mockResolvedValue({ ok: true });
    hookState.pinned.length = 0;
    hookState.fitRequest.length = 0;
    hookState.direction.length = 0;
    hookState.arrangeRequest.length = 0;
  });

  test("대화의 재정렬 요청은 방향을 실어 Canvas 의 arrangeRequest 로 간다", () => {
    render(arrangeUi());
    expect(hookState.direction.at(-1)).toBe("down");
    expect(hookState.arrangeRequest.at(-1)).toBeNull();
    act(() => hookState.turn!.onRelayout!("right"));
    const req = hookState.arrangeRequest.at(-1) as { choice: string; token: number };
    expect(req.choice).toBe("right");
    // 같은 방향을 다시 요청해도 토큰이 바뀌어 다시 정렬한다.
    act(() => hookState.turn!.onRelayout!("right"));
    expect((hookState.arrangeRequest.at(-1) as { token: number }).token).not.toBe(req.token);
    // 화면에 맞게도 그대로 넘긴다(고르는 것은 Canvas).
    act(() => hookState.turn!.onRelayout!("fit"));
    expect((hookState.arrangeRequest.at(-1) as { choice: string }).choice).toBe("fit");
  });

  test("Canvas 가 방향을 정하면 고정 위치를 비우고 방향을 바꿔 저장한다", async () => {
    render(arrangeUi({ a: { x: 5, y: 5 } }));
    expect(hookState.pinned.at(-1)).toEqual({ a: { x: 5, y: 5 } });
    const before = hookState.fitRequest.at(-1) as number;
    await act(async () => hookState.arrange!("right"));
    expect(hookState.pinned.at(-1)).toEqual({});
    expect(clearPinnedAction).toHaveBeenCalledWith("d");
    expect(setLayoutDirectionAction).toHaveBeenCalledWith("d", "right");
    expect(hookState.direction.at(-1)).toBe("right");
    // 화면 맞춤 요청이 새로 간다.
    expect(hookState.fitRequest.at(-1)).not.toBe(before);
    // 같은 방향으로 다시 정렬하면 고정 위치만 비우고 방향은 다시 저장하지 않는다.
    await act(async () => hookState.arrange!("right"));
    expect(clearPinnedAction).toHaveBeenCalledTimes(2);
    expect(setLayoutDirectionAction).toHaveBeenCalledTimes(1);
  });

  test("값 없는 옛 재정렬 이벤트는 저장된 방향으로 요청한다", async () => {
    render(arrangeUi());
    await act(async () => hookState.arrange!("right"));
    act(() => hookState.turn!.onRelayout!());
    expect((hookState.arrangeRequest.at(-1) as { choice: string }).choice).toBe("right");
  });

  test("방향 저장에 실패하면 오류를 보이고 화면은 고른 방향 그대로 둔다", async () => {
    vi.mocked(setLayoutDirectionAction).mockResolvedValue({ ok: false, error: "x" });
    render(arrangeUi());
    await act(async () => hookState.arrange!("right"));
    expect(await screen.findByRole("alert")).toHaveTextContent("x");
    expect(hookState.direction.at(-1)).toBe("right");
  });

  test("저장에 실패한 뒤 같은 방향을 다시 고르면 저장을 다시 시도하고, 성공하면 오류가 사라진다", async () => {
    vi.mocked(setLayoutDirectionAction).mockResolvedValueOnce({ ok: false, error: "x" });
    render(arrangeUi());
    await act(async () => hookState.arrange!("right"));
    expect(await screen.findByRole("alert")).toHaveTextContent("x");
    expect(setLayoutDirectionAction).toHaveBeenCalledTimes(1);
    // 화면은 이미 right 지만 저장된 값은 아직 down 이라 다시 시도한다.
    await act(async () => hookState.arrange!("right"));
    expect(setLayoutDirectionAction).toHaveBeenCalledTimes(2);
    expect(setLayoutDirectionAction).toHaveBeenLastCalledWith("d", "right");
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    // 저장에 성공한 방향을 또 고르면 더는 저장하지 않는다.
    await act(async () => hookState.arrange!("right"));
    expect(setLayoutDirectionAction).toHaveBeenCalledTimes(2);
  });

  test("도구 모음의 자동 정렬도 같은 길로 고정 위치를 비운다", () => {
    render(arrangeUi({ a: { x: 5, y: 5 } }));
    fireEvent.click(screen.getByRole("button", { name: "자동정렬" }));
    expect(hookState.pinned.at(-1)).toEqual({});
    expect(clearPinnedAction).toHaveBeenCalledWith("d");
    // 방향이 그대로면 저장하지 않는다.
    expect(setLayoutDirectionAction).not.toHaveBeenCalled();
  });
});

test("canvas mention opens the 대화 tab and inserts a chip for the node", () => {
  hookState.busy = false;
  render(ui(mk(1, ["a"])));
  fireEvent.click(screen.getByRole("tab", { name: "설명" }));
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "멘션a" }));
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("button", { name: "a 참조 제거" })).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toHaveFocus();
});

const web = (id: string) => [id, { id, kind: "web_server", label: id, parent: null, attrs: {} }];

const cardToggle = () => screen.getByRole("button", { name: /^구성 정보 (펼치기|접기)$/ });
const two = () => ({ number: 1, state: { ...emptyState(), nodes: Object.fromEntries([web("a"), web("b")]) } });

test("badge click opens card at that node block and focuses first input", async () => {
  hookState.busy = false;
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("tab", { name: "설명" }));
  expect(cardToggle()).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "배지a" }));
  // 대화 탭으로 가지 않는다.
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  expect(cardToggle()).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("button", { name: "a 항목 접기" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "b 항목 펼치기" })).toBeInTheDocument();
  expect(within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" })).toHaveFocus();
  // 카드를 접고 같은 배지를 다시 눌러도 다시 펼쳐진다.
  fireEvent.click(cardToggle());
  expect(cardToggle()).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "배지a" }));
  expect(cardToggle()).toHaveAttribute("aria-expanded", "true");
  expect(within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" })).toHaveFocus();
  // 저장은 saveFieldsAction 으로 간다.
  fireEvent.change(within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" }), { target: { value: "web-01" } });
  await act(async () => {
    fireEvent.click(within(screen.getByRole("group", { name: "a" })).getByRole("button", { name: "저장" }));
  });
  expect(saveFieldsAction).toHaveBeenCalledWith("d", { targetKind: "node", targetId: "a", values: { hostname: "web-01" }, unknown: [] });
});

test("title click sends focus request without selecting", () => {
  hookState.busy = false;
  hookState.focus.length = 0;
  render(ui(two() as never));
  fireEvent.click(cardToggle());
  fireEvent.click(screen.getByRole("button", { name: "b 위치 보기" }));
  expect(hookState.focus.at(-1)).toEqual({ id: "b", token: expect.any(Number) });
  const first = (hookState.focus.at(-1) as { token: number }).token;
  // 선택하지 않으니 설명 탭으로 가지 않는다.
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  // 같은 노드를 다시 눌러도 새 토큰으로 다시 보낸다.
  fireEvent.click(screen.getByRole("button", { name: "b 위치 보기" }));
  expect((hookState.focus.at(-1) as { token: number }).token).toBeGreaterThan(first);
});

test("drafts and expanded blocks survive tab switch and card collapse", () => {
  hookState.busy = false;
  render(ui(two() as never));
  fireEvent.click(cardToggle());
  fireEvent.click(screen.getByRole("button", { name: "a 항목 펼치기" }));
  fireEvent.change(within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" }), { target: { value: "web-01" } });
  // 노드를 고르면 설명 탭으로 간다. 카드는 캔버스에 있어 그대로다.
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  expect(within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" })).toHaveValue("web-01");
  // 카드를 접었다 펴도 펼침과 초안이 남는다.
  fireEvent.click(cardToggle());
  expect(screen.queryByRole("group", { name: "a" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
  fireEvent.click(cardToggle());
  expect(screen.getByRole("button", { name: "a 항목 접기" })).toBeInTheDocument();
  expect(within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" })).toHaveValue("web-01");
  expect(screen.getByRole("textbox", { name: "호스트명" })).not.toHaveFocus();
});

test("주의 N chip opens the card at the warnings section", () => {
  hookState.busy = false;
  hookState.lines = [{ id: "w1", kind: "warning", text: "주의 1", turn: "t" }];
  render(ui(solo(1) as never));
  expect(cardToggle()).toHaveAttribute("aria-expanded", "false");
  vi.mocked(Element.prototype.scrollIntoView).mockClear();
  fireEvent.click(screen.getByRole("button", { name: "주의 1" }));
  expect(cardToggle()).toHaveAttribute("aria-expanded", "true");
  expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(screen.getByRole("region", { name: "주의" }));
  hookState.lines = [];
});

test("read-only card in history view", async () => {
  hookState.busy = false;
  const row = (number: number) => ({ number, source: "ai", status: "complete", restoredFrom: null, createdAt: new Date(0) });
  vi.mocked(listVersionsAction).mockResolvedValue([row(1), row(2)] as never);
  vi.mocked(getVersionAction).mockResolvedValue({ ...emptyState(), nodes: Object.fromEntries([web("a")]), assumptions: { scale: { key: "scale", value: "중규모(일 1만 명)", confirmed: false } } } as never);
  render(ui({ number: 2, state: { ...emptyState(), nodes: Object.fromEntries([web("a"), web("b")]) } } as never));
  await act(async () => {
    fireEvent.click(screen.getByRole("tab", { name: "이력" }));
  });
  fireEvent.click(await screen.findByRole("button", { name: /v1/ }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "이 버전 보기" }));
  });
  fireEvent.click(cardToggle());
  // 보는 버전의 내용이다(노드 a 만, 가정 하나).
  expect(screen.queryByRole("group", { name: "b" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "a 항목 펼치기" }));
  expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "가정" })).queryByRole("button")).not.toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "가정" })).getByText(/규모: 중규모/)).toBeInTheDocument();
  vi.mocked(listVersionsAction).mockResolvedValue([]);
});

test("onBadgeClick keeps its identity across workspace re-renders (Canvas memo deps)", () => {
  hookState.busy = false;
  hookState.badgeFns.length = 0;
  hookState.warnFns.length = 0;
  render(ui(mk(1, ["a"])));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  fireEvent.click(screen.getByRole("tab", { name: "설명" }));
  fireEvent.click(screen.getByRole("button", { name: "배지a" }));
  expect(hookState.badgeFns.length).toBeGreaterThan(2);
  expect(new Set(hookState.badgeFns).size).toBe(1);
  expect(new Set(hookState.warnFns).size).toBe(1);
  expect(hookState.warnFns[0]).toBeTypeOf("function");
});

const solo = (n: number, ignored?: string[]) => ({
  number: n,
  state: { ...emptyState(), nodes: Object.fromEntries([web("b")]), ...(ignored ? { ignoredWarnings: ignored } : {}) },
});
const caution = () => screen.getByRole("heading", { name: "주의할 점" }).closest("section")!;

test("ignore saves via action and the warning moves to the ignored list after adoption", async () => {
  hookState.busy = false;
  const { rerender } = render(ui(solo(1) as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  await act(async () => {
    fireEvent.click(within(caution()).getByRole("button", { name: "의도된 구성" }));
  });
  expect(setWarningIgnoredAction).toHaveBeenCalledWith("d", "spof:b", true);
  rerender(ui(solo(2, ["spof:b"]) as never));
  expect(within(caution()).getByRole("heading", { name: "의도된 구성으로 표시함" })).toBeInTheDocument();
  expect(within(caution()).getByRole("button", { name: "다시 경고" })).toBeEnabled();
  expect(within(caution()).queryByRole("button", { name: "의도된 구성" })).not.toBeInTheDocument();
});

test("ignore buttons are disabled during a chat turn and action errors show as an alert", async () => {
  hookState.busy = true;
  const { rerender } = render(ui(solo(1) as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(within(caution()).getByRole("button", { name: "의도된 구성" })).toBeDisabled();
  hookState.busy = false;
  rerender(ui(solo(1) as never));
  vi.mocked(setWarningIgnoredAction).mockResolvedValueOnce({ ok: false, error: "경고를 찾을 수 없어요" });
  await act(async () => {
    fireEvent.click(within(caution()).getByRole("button", { name: "의도된 구성" }));
  });
  expect(within(caution()).getByRole("alert")).toHaveTextContent("경고를 찾을 수 없어요");
  // 선택이 바뀌면 오류 문구는 지운다.
  fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(within(caution()).queryByRole("alert")).not.toBeInTheDocument();
});

test("warn badge or card warning item for the already selected node still opens 설명", () => {
  hookState.busy = false;
  render(ui(solo(1) as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  fireEvent.click(screen.getByRole("tab", { name: "대화" }));
  fireEvent.click(cardToggle());
  fireEvent.click(within(screen.getByRole("region", { name: "주의" })).getByRole("button", { name: /1대뿐/ }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("heading", { name: "주의할 점" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "대화" }));
  fireEvent.click(screen.getByRole("button", { name: "경고배지b" }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("heading", { name: "주의할 점" })).toBeInTheDocument();
});

test("warning item selects the node and moves the camera", () => {
  hookState.busy = false;
  render(ui(solo(1) as never));
  fireEvent.click(screen.getByRole("tab", { name: "대화" }));
  fireEvent.click(cardToggle());
  const before = hookState.focus.at(-1) as { id: string; token: number } | undefined;
  fireEvent.click(within(screen.getByRole("region", { name: "주의" })).getByRole("button", { name: /1대뿐/ }));
  const after = hookState.focus.at(-1) as { id: string; token: number };
  expect(after.id).toBe("b");
  expect(after.token).toBeGreaterThan(before?.token ?? 0);
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("heading", { name: "주의할 점" })).toBeInTheDocument();
  // 카드는 열린 채로 둔다.
  expect(cardToggle()).toHaveAttribute("aria-expanded", "true");
});

test("same warning clicked twice refocuses", () => {
  hookState.busy = false;
  render(ui(solo(1) as never));
  fireEvent.click(cardToggle());
  const item = () => within(screen.getByRole("region", { name: "주의" })).getByRole("button", { name: /1대뿐/ });
  fireEvent.click(item());
  const first = hookState.focus.at(-1) as { id: string; token: number };
  fireEvent.click(item());
  const second = hookState.focus.at(-1) as { id: string; token: number };
  expect(second.id).toBe("b");
  expect(second.token).toBeGreaterThan(first.token);
});

test("node warning badge does not move the camera", () => {
  hookState.busy = false;
  render(ui(solo(1) as never));
  const before = hookState.focus.at(-1);
  fireEvent.click(screen.getByRole("button", { name: "경고배지b" }));
  expect(hookState.focus.at(-1)).toBe(before);
});

test("selecting a node shows its explanation in 설명", async () => {
  hookState.busy = false;
  const posts: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/diagrams/d/explain" && (init?.method ?? "GET") === "GET") return new Response("{}", { status: 200 });
      if (url === "/api/diagrams/d/explain") {
        const body = JSON.parse(String(init!.body)) as { targetId: string };
        posts.push(body);
        const explanation = {
          kind: "node", term: "서버", definition: `${body.targetId} 의 정의`, definitionSource: "glossary", reviewed: true,
          role: "역할", adr: { decision: "결정", reason: "이유", alternative: "대안", cost: "대가" },
        };
        return new Response(JSON.stringify({ ok: true, explanation, signature: "x" }), { status: 200 });
      }
      return new Response(JSON.stringify({ qwen: "ok", clef: "ok" }), { status: 200 });
    }),
  );
  try {
    render(ui({ number: 1, state: { ...emptyState(), nodes: Object.fromEntries([web("a"), web("b")]) } } as never));
    fireEvent.click(screen.getByRole("button", { name: "선택b" }));
    expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("b 의 정의")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "이 구성에서의 역할" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다시 쓰기" })).toBeEnabled();
  } finally {
    vi.unstubAllGlobals();
  }
});

// ---- 대화 패널 너비 ----
const KEY = "infrasketch.panelWidth";
// 떠 있는 패널의 너비(패널을 감싼 자리 잡기 상자의 인라인 너비).
const panelCols = (c: HTMLElement) => (within(c).getByRole("complementary", { name: "오른쪽 패널" }).parentElement as HTMLElement).style.getPropertyValue("--panel-width");

test("width is saved and restored from localStorage after mount", () => {
  window.localStorage.clear();
  const first = render(ui(mk(1, ["a"])));
  expect(panelCols(first.container)).toBe("360px");
  fireEvent.keyDown(screen.getByRole("separator", { name: "대화 패널 너비" }), { key: "ArrowLeft" });
  expect(window.localStorage.getItem(KEY)).toBe("376");
  expect(panelCols(first.container)).toBe("376px");
  first.unmount();
  window.localStorage.setItem(KEY, "500");
  const second = render(ui(mk(1, ["a"])));
  expect(panelCols(second.container)).toBe("500px");
  window.localStorage.clear();
});

test("fit padding accounts for floating panels", () => {
  window.localStorage.clear();
  hookState.insets.length = 0;
  render(ui(mk(1, ["a"])));
  // 왼쪽: 여백 12 + 사이드바 288 + 여백 12, 오른쪽: 여백 12 + 패널 360 + 여백 12
  // 아래: 여백 12 + 접힌 구성 정보 카드 줄 42 + 여백 12
  expect(hookState.insets.at(-1)).toEqual({ left: 312, right: 384, bottom: 66 });
  fireEvent.keyDown(screen.getByRole("separator", { name: "대화 패널 너비" }), { key: "ArrowLeft" });
  expect(hookState.insets.at(-1)).toEqual({ left: 312, right: 400, bottom: 66 });
  // 카드를 펼치면 카메라가 피할 장애물(재기 전 카드 폭 기본값 380 + 여백 12)이 함께 간다.
  fireEvent.click(screen.getByRole("button", { name: "구성 정보 펼치기" }));
  expect(hookState.insets.at(-1)).toMatchObject({ left: 312, right: 400, bottom: 66, card: { width: 392 } });
  fireEvent.click(screen.getByRole("button", { name: "구성 정보 접기" }));
  expect(hookState.insets.at(-1)).toEqual({ left: 312, right: 400, bottom: 66 });
  cleanup();
  // 접힌 사이드바(레일 56)
  window.localStorage.setItem("infrasketch.sidebarCollapsed", "1");
  render(<ShellProvider>{ui(mk(1, ["a"]))}</ShellProvider>);
  expect(hookState.insets.at(-1)).toEqual({ left: 80, right: 400, bottom: 66 });
  // 캔버스 도구 모음이 패널에 가리지 않게 같은 값을 CSS 변수로 넘긴다.
  const ws = screen.getByRole("complementary", { name: "오른쪽 패널" }).closest("[data-workspace]") as HTMLElement;
  expect(ws.style.getPropertyValue("--canvas-inset-left")).toBe("80px");
  expect(ws.style.getPropertyValue("--canvas-inset-right")).toBe("400px");
  window.localStorage.clear();
});

test("invalid stored value is ignored", () => {
  for (const bad of ["abc", "100", "9999", ""]) {
    window.localStorage.setItem(KEY, bad);
    const r = render(ui(mk(1, ["a"])));
    expect(panelCols(r.container)).toBe("360px");
    r.unmount();
  }
  window.localStorage.clear();
});

test("sample import after an interrupted turn refits the canvas at once", async () => {
  hookState.busy = false;
  const props = { diagramId: "d", name: "n", initialPinned: {}, samples: [{ id: "s", title: "샘플" }] };
  const { rerender } = render(<DiagramWorkspace {...props} latest={mk(1, []) as never} />);
  act(() => hookState.turn!.onInterrupted()); // no new version arrives for this turn
  const before = screen.getByTestId("fit").textContent;
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "샘플 불러오기" }));
  });
  rerender(<DiagramWorkspace {...props} latest={mk(2, ["x"]) as never} />);
  expect(screen.getByTestId("n")).toHaveTextContent("x");
  expect(screen.getByTestId("fit").textContent).not.toBe(before);
});

test("샘플 구성도 보기 in the chat greeting raises samplesOpenRequest on the canvas", async () => {
  hookState.busy = false;
  render(<DiagramWorkspace diagramId="d" name="n" latest={mk(1, []) as never} initialPinned={{}} samples={[{ id: "s", title: "샘플" }]} />);
  const before = hookState.samplesReq.at(-1) ?? 0;
  fireEvent.click(screen.getByRole("button", { name: "샘플 구성도 보기" }));
  expect(hookState.samplesReq.at(-1)).toBeGreaterThan(before);
});

test("an interrupted guide turn reloads the chat lines", () => {
  // 학습 차례를 멈춰도 서버는 단계를 마칠 수 있다(그렸으면 단계 글·해설 칩이 저장된다). 멈춘 뒤 새로 그린 저장된 줄로 대화를 바꾼다.
  hookState.busy = false;
  chatExtra.replaceLines.mockClear();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const view = { guideId: "shop", title: "대형 쇼핑몰", stage: "infra" as const, stageTitle: "시스템 구성", env: "onprem" as const, envChoices: ["onprem" as const, "cloud" as const], step: 0, total: 12, status: "active" as const, current: { goal: "입구", example: "방화벽 넣어 줘" } };
    const L0 = [{ id: "u0", kind: "user" as const, text: "방화벽 넣어 줘" }];
    const L1 = [...L0, { id: "a1-say-0", kind: "progress" as const, text: "방화벽을 뒀어요.", turn: "a1" }];
    const L2 = [...L1, { id: "a1-guide", kind: "guide" as const, text: "", turn: "a1", guide: { kind: "step" as const, step: 1 } }];
    const props = { diagramId: "d", name: "n", latest: mk(1, []) as never, initialPinned: {}, samples: [], guide: view };
    const { rerender } = render(<DiagramWorkspace {...props} initialChat={L0} />);
    act(() => hookState.turn!.onInterrupted());
    rerender(<DiagramWorkspace {...props} initialChat={L1} />);
    expect(chatExtra.replaceLines).toHaveBeenCalledTimes(1);
    expect(chatExtra.replaceLines).toHaveBeenLastCalledWith(L1);
    // 서버가 차례를 조금 늦게 마치면 첫 새로 그리기에는 아직 없다: 한 번 더 새로 그릴 때 그 줄로 다시 바꾼다.
    act(() => vi.advanceTimersByTime(1500));
    rerender(<DiagramWorkspace {...props} initialChat={L2} />);
    expect(chatExtra.replaceLines).toHaveBeenCalledTimes(2);
    expect(chatExtra.replaceLines).toHaveBeenLastCalledWith(L2);
    cleanup();

    // 학습 중이 아니면 멈춰도 대화 줄을 바꾸지 않는다(평소 차례는 살아 있는 줄 그대로).
    chatExtra.replaceLines.mockClear();
    const free = { ...props, guide: null };
    const again = render(<DiagramWorkspace {...free} initialChat={L0} />);
    act(() => hookState.turn!.onInterrupted());
    again.rerender(<DiagramWorkspace {...free} initialChat={L1} />);
    act(() => vi.advanceTimersByTime(1500));
    again.rerender(<DiagramWorkspace {...free} initialChat={L2} />);
    expect(chatExtra.replaceLines).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});

test("restore while live refits the canvas at once, even after a turn that saved nothing", async () => {
  hookState.busy = false;
  const row = (number: number) => ({ number, source: "ai", status: "complete", restoredFrom: null, createdAt: new Date(0) });
  vi.mocked(listVersionsAction).mockResolvedValue([row(1), row(2)] as never);
  const { rerender } = render(ui(mk(2, ["a"])));
  act(() => hookState.turn!.onDone()); // the turn ends without a new version
  const before = screen.getByTestId("fit").textContent;
  await act(async () => {
    fireEvent.click(screen.getByRole("tab", { name: "이력" }));
  });
  fireEvent.click(await screen.findByRole("button", { name: /v1/ }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "이 버전으로 되돌리기" }));
  });
  rerender(ui(mk(3, ["a"])));
  expect(screen.getByTestId("fit").textContent).not.toBe(before);
  vi.mocked(listVersionsAction).mockResolvedValue([]);
});

test("restore: the info card shows the restored version's assumptions and warnings, not the ones before", async () => {
  hookState.busy = false;
  const row = (number: number) => ({ number, source: "ai", status: "complete", restoredFrom: null, createdAt: new Date(0) });
  vi.mocked(listVersionsAction).mockResolvedValue([row(1), row(2)] as never);
  const v1 = { ...emptyState(), nodes: Object.fromEntries([web("a")]) };
  // v2: 가정 둘(미확정) + 캐시만 있는 경고.
  const v2 = {
    ...emptyState(),
    nodes: { ...v1.nodes, c: { id: "c", kind: "cache", label: "c", parent: null, attrs: {} } },
    assumptions: { environment: { value: "AWS", confirmed: false }, call_mode: { value: "1:1", confirmed: false } },
  };
  const counts = () => cardToggle().textContent;
  // 기준: v1 을 처음부터 열었을 때의 카드 줄.
  const fresh = render(ui({ number: 1, state: v1 } as never));
  const expected = counts();
  fresh.unmount();
  const { rerender } = render(ui({ number: 2, state: v2 } as never));
  expect(counts()).not.toBe(expected);
  expect(counts()).toMatch(/미확정 가정\s*2/);
  await act(async () => {
    fireEvent.click(screen.getByRole("tab", { name: "이력" }));
  });
  fireEvent.click(await screen.findByRole("button", { name: /v1/ }));
  hookState.pushLine.mockClear();
  const notice = "v1로 되돌림 (새 버전 v3)\n주의 1 → 0 · 미확정 가정 2 → 0";
  vi.mocked(restoreVersionAction).mockReset().mockResolvedValue({ number: 3, text: notice });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "이 버전으로 되돌리기" }));
  });
  // 이력의 되돌리기: 서버가 변화를 붙인 안내를 남기고, 같은 줄을 대화에 바로 띄운다.
  expect(restoreVersionAction).toHaveBeenCalledWith("d", 1, { describeChange: true });
  await waitFor(() => expect(hookState.pushLine).toHaveBeenCalledWith({ kind: "system", text: notice }));
  rerender(ui({ number: 3, state: v1 } as never));
  expect(counts()).toBe(expected);
  vi.mocked(listVersionsAction).mockResolvedValue([]);
});

test("add_node during a turn flies a dot from the progress card to the placed node, only on the 대화 tab", () => {
  hookState.busy = true;
  hookState.lines = [{ id: "c", kind: "card", text: "", card: { mode: "build", step: "drawing", changes: 1 }, turn: "t1", at: 0 }];
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  const orig = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const r = this.hasAttribute("data-fly-origin")
      ? { left: 900, top: 200, width: 12, height: 12 }
      : this.getAttribute("role") === "log"
        ? { left: 800, top: 0, width: 400, height: 800 }
        : { left: 0, top: 0, width: 0, height: 0 };
    return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
  };
  try {
    render(ui(mk(1, ["a"])));
    act(() => hookState.onCommand!({ op: "add_node", id: "b", kind: "server", label: "b", parent: null }));
    act(() => hookState.placed!(() => ({ x: 300, y: 400 })));
    expect(document.querySelectorAll("[data-fly-dot]")).toHaveLength(1);
    // 대화 탭이 아니면 출발점이 없다
    fireEvent.click(screen.getByRole("tab", { name: "설명" }));
    act(() => hookState.onCommand!({ op: "add_node", id: "c", kind: "server", label: "c", parent: null }));
    act(() => hookState.placed!(() => ({ x: 300, y: 400 })));
    expect(document.querySelectorAll("[data-fly-dot]")).toHaveLength(1);
  } finally {
    Element.prototype.getBoundingClientRect = orig;
    vi.unstubAllGlobals();
    hookState.lines = [];
    hookState.busy = false;
  }
});

test("missing-info badge click also moves the camera to that node (same path as 위치 보기)", () => {
  hookState.busy = false;
  hookState.focus.length = 0;
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "배지a" }));
  expect(cardToggle()).toHaveAttribute("aria-expanded", "true");
  expect(hookState.focus.at(-1)).toEqual({ id: "a", token: expect.any(Number) });
  const first = (hookState.focus.at(-1) as { token: number }).token;
  fireEvent.click(screen.getByRole("button", { name: "배지a" }));
  expect((hookState.focus.at(-1) as { token: number }).token).toBeGreaterThan(first);
  // 선택하지 않는다(설명 탭으로 가지 않는다).
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
});

test("a selection that the chat removed or the adopted state no longer has is cleared", () => {
  hookState.busy = true;
  const { rerender } = render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  // 대화가 선택된 노드를 지우면 선택이 풀린다(흐림이 남지 않는다).
  act(() => hookState.onCommand!({ op: "remove_node", id: "b" }));
  expect(screen.getByTestId("n")).toHaveTextContent(/^a$/);
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  // 대화 뒤 저장된 판을 받을 때도 없는 선택은 버린다.
  hookState.busy = false;
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  act(() => hookState.turn!.onDone());
  rerender(ui(mk(2, ["a"]) as never));
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
});

test("queued fly dots survive turn done (post-done settle launches them) but are dropped on interrupt", () => {
  for (const [end, expected] of [["onDone", 1], ["onInterrupted", 0]] as const) {
    hookState.busy = true;
    hookState.lines = [{ id: "c", kind: "card", text: "", card: { mode: "build", step: "drawing", changes: 1 }, turn: "t1", at: 0 }];
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const orig = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      const r = this.hasAttribute("data-fly-origin")
        ? { left: 900, top: 200, width: 12, height: 12 }
        : this.getAttribute("role") === "log"
          ? { left: 800, top: 0, width: 400, height: 800 }
          : { left: 0, top: 0, width: 0, height: 0 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
    };
    try {
      render(ui(mk(1, ["a"])));
      act(() => hookState.onCommand!({ op: "add_node", id: "b", kind: "server", label: "b", parent: null }));
      act(() => hookState.turn![end]());
      act(() => hookState.placed!(() => ({ x: 300, y: 400 })));
      expect(document.querySelectorAll("[data-fly-dot]")).toHaveLength(expected);
    } finally {
      cleanup();
      Element.prototype.getBoundingClientRect = orig;
      vi.unstubAllGlobals();
      hookState.lines = [];
      hookState.busy = false;
    }
  }
});

test("question sessions: picking one shows its saved lines; a canvas mention returns to 구성도 대화", async () => {
  hookState.busy = false;
  hookState.lines = [];
  const session = { id: "s1", kind: "node" as const, nodeId: "a", nodeLabel: "a", title: "왜 두 대예요?", updatedAt: new Date().toISOString() };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.endsWith("/sessions/s1")
        ? Response.json({ session, messages: [{ id: "u1", role: "user", content: "왜 두 대예요?", meta: {}, createdAt: session.updatedAt }] })
        : Response.json({ qwen: "ok", clef: "ok" }),
    ),
  );
  try {
    render(<DiagramWorkspace diagramId="d" name="n" latest={mk(1, ["a"]) as never} initialPinned={{}} samples={[]} initialSessions={[session]} />);
    pickSession("a · 왜 두 대예요?");
    expect(await screen.findByText("왜 두 대예요?", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "이 노드에 대해 더 물어보기");
    fireEvent.click(screen.getByRole("button", { name: "멘션a" }));
    expect(screen.getByRole("button", { name: "기본 대화" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "a 참조 제거" })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

/** 대화 고르기를 펼쳐 이름이 name 으로 시작하는 세션 행을 누른다. */
const pickSession = (name: string) => {
  fireEvent.click(screen.getAllByRole("button").find((b) => b.getAttribute("aria-haspopup") === "dialog")!);
  const list = screen.getByRole("dialog", { name: "대화 고르기" });
  const row = within(list)
    .getAllByRole("button")
    .find((b) => b.hasAttribute("data-session-item") && (b.textContent ?? "").startsWith(name));
  fireEvent.click(row!);
};

const stubFetch = () => vi.stubGlobal("fetch", vi.fn(async (url: string) => (String(url).includes("/explain") ? new Response("{}", { status: 200 }) : Response.json({ qwen: "ok", clef: "ok" }))));

test("ask from explanation opens chat tab with a new session", () => {
  stubFetch();
  hookState.busy = false;
  hookState.lines = [];
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  fireEvent.change(screen.getByLabelText("이 노드에 대해 물어보기"), { target: { value: "왜 두 대예요?" } });
  fireEvent.click(screen.getByRole("button", { name: "질문 보내기" }));
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "이 노드에 대해 더 물어보기");
  expect(screen.getByRole("button", { name: /^b · / })).toBeInTheDocument();
});

test("menu ask selects node, opens 설명 and focuses the ask input", () => {
  stubFetch();
  hookState.busy = false;
  render(ui(two() as never));
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  fireEvent.click(screen.getByRole("button", { name: "메뉴로 묻기a" }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByLabelText("이 노드에 대해 물어보기")).toHaveFocus();
});

test("ask input is disabled with the reason while another turn runs", () => {
  stubFetch();
  hookState.busy = true;
  try {
    render(ui(two() as never));
    fireEvent.click(screen.getByRole("button", { name: "선택b" }));
    expect(screen.getByLabelText("이 노드에 대해 물어보기")).toBeDisabled();
    expect(screen.getByText("다른 대화가 답하는 중이에요.", { selector: "p" })).toBeInTheDocument();
  } finally {
    hookState.busy = false;
  }
});

test("menu-ask focus is spent once: reselecting the node or going a→b→a does not refocus the input", () => {
  stubFetch();
  hookState.busy = false;
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "메뉴로 묻기a" }));
  expect(screen.getByLabelText("이 노드에 대해 물어보기")).toHaveFocus();
  (document.activeElement as HTMLElement).blur(); // 캔버스를 누르면 포커스가 입력칸을 떠난다
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(screen.getByLabelText("이 노드에 대해 물어보기")).not.toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  expect(screen.getByLabelText("이 노드에 대해 물어보기")).not.toHaveFocus();
});

test("an edge gets no ask input", () => {
  stubFetch();
  hookState.busy = false;
  const s = two() as { number: number; state: { edges: object } };
  s.state.edges = { e1: { id: "e1", from: "a", to: "b", edgeKind: "request" } };
  render(ui(s as never));
  fireEvent.click(screen.getByRole("button", { name: "선택e1" }));
  expect(screen.getByRole("heading", { name: "연결선" })).toBeInTheDocument();
  expect(screen.queryByLabelText("이 노드에 대해 물어보기")).not.toBeInTheDocument();
});

test("choosing an assumption while a question session is open goes to the main chat, not /ask", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockClear();
  const session = { id: "s1", kind: "node" as const, nodeId: "a", nodeLabel: "a", title: "왜 두 대예요?", updatedAt: new Date().toISOString() };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => (String(url).endsWith("/sessions/s1") ? Response.json({ session, messages: [] }) : Response.json({ qwen: "ok", clef: "ok" }))),
  );
  const latest = { number: 1, state: { ...emptyState(), nodes: Object.fromEntries([web("a")]), assumptions: { scale: { key: "scale", value: "중규모(일 1만 명)", confirmed: false } } } };
  render(<DiagramWorkspace diagramId="d" name="n" latest={latest as never} initialPinned={{}} samples={[]} initialSessions={[session]} />);
  pickSession("a · 왜 두 대예요?");
  await screen.findByRole("button", { name: /a · 왜 두 대예요\?/ });
  fireEvent.click(cardToggle());
  fireEvent.click(screen.getByRole("button", { name: /^규모: 중규모/ }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "대규모(일 10만 명 이상)" }));
  });
  expect(hookState.send).toHaveBeenCalledTimes(1);
  expect(hookState.send.mock.calls[0]![0]).toMatch(/^가정 변경:/);
  // 질문 세션 옵션(kind: "ask")이 없는 구성도 대화 전송이다.
  expect(hookState.send.mock.calls[0]![1]).toBeUndefined();
  expect(screen.getByRole("button", { name: "기본 대화" })).toBeInTheDocument();
});

const askSession = { id: "s1", kind: "node" as const, nodeId: "a", nodeLabel: "a", title: "왜 두 대예요?", updatedAt: new Date().toISOString() };
const assumptionLatest = () => ({ number: 1, state: { ...emptyState(), nodes: Object.fromEntries([web("a")]), assumptions: { scale: { key: "scale", value: "중규모(일 1만 명)", confirmed: false } } } });
const openAskSession = async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => (String(url).endsWith("/sessions/s1") ? Response.json({ session: askSession, messages: [] }) : Response.json({ qwen: "ok", clef: "ok" }))),
  );
  render(<DiagramWorkspace diagramId="d" name="n" latest={assumptionLatest() as never} initialPinned={{}} samples={[]} initialSessions={[askSession]} />);
  pickSession("a · 왜 두 대예요?");
  await screen.findByRole("button", { name: /a · 왜 두 대예요\?/ });
};

test("a failed assumption confirm while a question session is shown switches to 구성도 대화 so the error line is visible", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.pushLine.mockClear();
  vi.mocked(confirmAssumptionAction).mockResolvedValueOnce({ ok: false, error: "확정하지 못했어요" } as never);
  await openAskSession();
  fireEvent.click(cardToggle());
  fireEvent.click(screen.getByRole("button", { name: /^규모: 중규모/ }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "대규모(일 10만 명 이상)" }));
  });
  expect(hookState.pushLine).toHaveBeenCalledWith({ kind: "error", text: "확정하지 못했어요" });
  expect(screen.getByRole("button", { name: "기본 대화" })).toBeInTheDocument();
  expect(hookState.send).not.toHaveBeenCalled();
});

test("a first question that failed leaves no old lines when it is asked again from the new draft", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  stubFetch();
  hookState.send.mockImplementation(async (text: string, target: { sessionId: string | null }) => {
    const key = target.sessionId ?? "new";
    const retry = hookState.send.mock.calls.length > 1;
    hookState.turn!.onSessionLines!(key, (ls) => [
      ...ls,
      { id: `u-${text}`, kind: "user", text },
      retry ? { id: "ans", kind: "assistant", text: "답이에요" } : { id: "err", kind: "error", text: "다른 응답을 처리하고 있어요" },
    ]);
  });
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  fireEvent.change(screen.getByLabelText("이 노드에 대해 물어보기"), { target: { value: "첫 질문" } });
  fireEvent.click(screen.getByRole("button", { name: "질문 보내기" }));
  expect(await screen.findByText("다른 응답을 처리하고 있어요")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "다시 질문" } });
  fireEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(await screen.findByText("답이에요")).toBeInTheDocument();
  expect(screen.getByText("다시 질문")).toBeInTheDocument();
  expect(screen.queryByText("첫 질문", { selector: "p" })).not.toBeInTheDocument();
  expect(screen.queryByText("다른 응답을 처리하고 있어요")).not.toBeInTheDocument();
});

test("a refused turn hands the text back to the chat input", () => {
  hookState.busy = false;
  render(ui(mk(1, ["a"])));
  expect(screen.getByRole("textbox")).toHaveValue("");
  act(() => hookState.turn!.onRejected!("되돌린 글"));
  expect(screen.getByRole("textbox")).toHaveValue("되돌린 글");
});

test("a first question that was refused comes back to the chat input, not the explanation panel", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  stubFetch();
  // 실제로는 fetch 뒤에 불리므로 대화 탭이 그려진 다음에 거절한다.
  hookState.send.mockImplementation(async () => {
    await new Promise((r) => setTimeout(r, 0));
    act(() => hookState.turn!.onRejected!("첫 질문"));
  });
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  fireEvent.change(screen.getByLabelText("이 노드에 대해 물어보기"), { target: { value: "첫 질문" } });
  fireEvent.click(screen.getByRole("button", { name: "질문 보내기" }));
  await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("첫 질문"));
});

test("refused main-chat text comes back and 보내기 sends it to the main chat again", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  stubFetch();
  render(ui(mk(1, ["a"])));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "메인 글" } });
  fireEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(hookState.send).toHaveBeenLastCalledWith("메인 글", undefined, { restore: true });
  act(() => void hookState.turn!.onRejected!("메인 글"));
  expect(screen.getByRole("textbox")).toHaveValue("메인 글");
  fireEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(hookState.send).toHaveBeenCalledTimes(2);
  expect(hookState.send).toHaveBeenLastCalledWith("메인 글", undefined, { restore: true });
});

test("a refused first message of a new diagram chat restarts the draft and goes to a new session again", async () => {
  stubFetch();
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  render(ui(two() as never));
  fireEvent.click(newChatButton());
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "결제 붙여 줘" } });
  fireEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(hookState.send).toHaveBeenLastCalledWith("결제 붙여 줘", { kind: "diagram", sessionId: null }, { restore: true });
  act(() => void hookState.turn!.onRejected!("결제 붙여 줘"));
  expect(screen.getByRole("textbox")).toHaveValue("결제 붙여 줘");
  fireEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(hookState.send).toHaveBeenCalledTimes(2);
  expect(hookState.send).toHaveBeenLastCalledWith("결제 붙여 줘", { kind: "diagram", sessionId: null }, { restore: true });
  // 초안은 하나뿐이다(다시 시작했다).
  expect(screen.getAllByRole("button", { name: "결제 붙여 줘", expanded: false })).toHaveLength(1);
});

test("a refused first question comes back and 보내기 asks about the same node in a new question session", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  stubFetch();
  render(ui(two() as never));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  fireEvent.change(screen.getByLabelText("이 노드에 대해 물어보기"), { target: { value: "첫 질문" } });
  fireEvent.click(screen.getByRole("button", { name: "질문 보내기" }));
  expect(hookState.send).toHaveBeenLastCalledWith("첫 질문", { kind: "ask", nodeId: "b", sessionId: null }, { restore: true });
  act(() => void hookState.turn!.onRejected!("첫 질문"));
  await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue("첫 질문"));
  fireEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(hookState.send).toHaveBeenCalledTimes(2);
  expect(hookState.send).toHaveBeenLastCalledWith("첫 질문", { kind: "ask", nodeId: "b", sessionId: null }, { restore: true });
});

test("onRejected returns false when the chat input is not shown (other tab), true when it is", () => {
  hookState.busy = false;
  render(ui(mk(1, ["a"])));
  let ok = false;
  act(() => void (ok = hookState.turn!.onRejected!("글")));
  expect(ok).toBe(true);
  fireEvent.click(screen.getByRole("tab", { name: /설명/ }));
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  act(() => void (ok = hookState.turn!.onRejected!("글")));
  expect(ok).toBe(false);
});

// ---- 제목·랜드마크 (접근성 점검) ----
test("the workspace has a single h1 with the diagram name", () => {
  hookState.busy = false;
  render(<DiagramWorkspace diagramId="d" name="운영 구성도" latest={mk(1, ["a"]) as never} initialPinned={{}} samples={[]} />);
  const h1 = screen.getAllByRole("heading", { level: 1 });
  expect(h1).toHaveLength(1);
  expect(h1[0]).toHaveTextContent("운영 구성도");
});

test("the title plate shows the project and the diagram name on wide screens", () => {
  hookState.busy = false;
  render(<DiagramWorkspace diagramId="d" name="운영 구성도" projectName="쇼핑몰" latest={mk(1, ["a"]) as never} initialPinned={{}} samples={[]} />);
  const h1 = screen.getByRole("heading", { level: 1, name: "운영 구성도" });
  // 보조기기 전용이 아니라 화면에 보이는 제목이고, 같은 판에 프로젝트 이름이 앞선다.
  expect(h1.className).not.toMatch(/srOnly/);
  expect(h1.parentElement).toHaveTextContent("프로젝트 쇼핑몰/운영 구성도");
  expect(within(h1.parentElement!).getByTitle("쇼핑몰")).toBeInTheDocument();
});

// ── 좁은 화면(휴대폰): 아래 탭 막대로 구성도·대화·설명·이력을 한 화면씩 본다 ──
const stubNarrow = () =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === NARROW_QUERY, media: q, addEventListener() {}, removeEventListener() {} }));
const narrowUi = (latest: ReturnType<typeof mk> | ReturnType<typeof two>) => <ShellProvider>{ui(latest as never)}</ShellProvider>;
const bottomTabs = () => screen.getByRole("tablist", { name: "작업 화면" });
const bottomTab = (name: string | RegExp) => within(bottomTabs()).getByRole("tab", { name });
const mview = () => (document.querySelector("[data-workspace]") as HTMLElement).getAttribute("data-mview");

test("narrow: one bottom tablist with 5 tabs replaces the panel tabs; 구성도 first, choice is persisted", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  expect(within(bottomTabs()).getAllByRole("tab").map((t) => t.textContent)).toEqual(["구성도", "대화", "설명", "이력", "흐름"]);
  expect(screen.getAllByRole("tablist")).toHaveLength(1); // 패널 안 탭 줄은 그리지 않는다
  expect(screen.queryByRole("separator", { name: "대화 패널 너비" })).toBeNull();
  expect(bottomTab("구성도")).toHaveAttribute("aria-selected", "true");
  expect(bottomTab("구성도")).toHaveAttribute("aria-controls", "workspace-canvas");
  expect(mview()).toBe("canvas");
  fireEvent.click(bottomTab("대화"));
  expect(bottomTab("대화")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("panel");
  expect(screen.getByRole("tabpanel", { name: "대화" })).toHaveAttribute("id", "right-panel-body");
  expect(JSON.parse(window.sessionStorage.getItem("infrasketch.mobileView")!)).toEqual({ diagramId: "d", view: "대화" });
  // 로빙 tabindex + 방향키
  expect(bottomTab("대화")).toHaveAttribute("tabindex", "0");
  expect(bottomTab("구성도")).toHaveAttribute("tabindex", "-1");
  fireEvent.keyDown(bottomTab("대화"), { key: "ArrowRight" });
  expect(bottomTab(/^설명/)).toHaveAttribute("aria-selected", "true");
  expect(bottomTab(/^설명/)).toHaveFocus();
  fireEvent.keyDown(bottomTab(/^설명/), { key: "Home" });
  expect(bottomTab("구성도")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("canvas");
  expect(JSON.parse(window.sessionStorage.getItem("infrasketch.mobileView")!)).toEqual({ diagramId: "d", view: "구성도" });
  window.sessionStorage.clear();
});

test("narrow: 샘플 구성도 보기 moves to the 구성도 tab and raises samplesOpenRequest", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(<ShellProvider><DiagramWorkspace diagramId="d" name="n" latest={mk(1, []) as never} initialPinned={{}} samples={[{ id: "s", title: "샘플" }]} /></ShellProvider>);
  fireEvent.click(bottomTab("대화"));
  const before = hookState.samplesReq.at(-1) ?? 0;
  fireEvent.click(screen.getByRole("button", { name: "샘플 구성도 보기" }));
  expect(bottomTab("구성도")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("canvas");
  expect(hookState.samplesReq.at(-1)).toBeGreaterThan(before);
  window.sessionStorage.clear();
});

test("narrow: the last bottom tab is restored from sessionStorage (이력 loads versions)", () => {
  hookState.busy = false;
  window.sessionStorage.setItem("infrasketch.mobileView", JSON.stringify({ diagramId: "d", view: "이력" }));
  vi.mocked(listVersionsAction).mockClear();
  stubNarrow();
  render(narrowUi(two()));
  expect(bottomTab("이력")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("panel");
  expect(listVersionsAction).toHaveBeenCalled();
  window.sessionStorage.clear();
});

test("narrow: selecting a node on the canvas stays on 구성도 and marks 설명; choosing 설명 shows it", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  expect(bottomTab(/^설명/)).toHaveTextContent(/^설명$/);
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(bottomTab("구성도")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("canvas");
  expect(bottomTab(/^설명/)).toHaveAccessibleName("설명, 고른 항목의 설명 있음");
  fireEvent.click(bottomTab(/^설명/));
  expect(mview()).toBe("panel");
  expect(bottomTab("설명")).toHaveAttribute("aria-selected", "true");
  // 선택을 풀어도 손으로 고른 설명 탭에 남는다
  fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
  expect(bottomTab("설명")).toHaveAttribute("aria-selected", "true");
});

test("narrow: programmatic tab switches also switch the bottom tab (history, mention, warn badge, ask menu, warnings chip)", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  // 대화가 이력을 연다
  act(() => (hookState.turn as unknown as { onOpenHistory(): void }).onOpenHistory());
  expect(bottomTab("이력")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("panel");
  // 캔버스 메뉴의 참조 붙이기 → 대화
  fireEvent.click(bottomTab("구성도"));
  fireEvent.click(screen.getByRole("button", { name: "멘션a" }));
  expect(bottomTab("대화")).toHaveAttribute("aria-selected", "true");
  // 노드의 경고 배지 → 그 노드의 주의할 점(설명)
  fireEvent.click(bottomTab("구성도"));
  fireEvent.click(screen.getByRole("button", { name: "경고배지b" }));
  expect(bottomTab("설명")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("panel");
  // 우클릭 메뉴 ‘질문하기’ → 설명 탭의 질문 칸
  fireEvent.click(bottomTab("구성도"));
  fireEvent.click(screen.getByRole("button", { name: "메뉴로 묻기a" }));
  expect(bottomTab("설명")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("panel");
});

test("wide screens keep the panel's own tabs, the resizer and no bottom bar", () => {
  hookState.busy = false;
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  render(<ShellProvider>{ui(two() as never)}</ShellProvider>);
  expect(screen.queryByRole("tablist", { name: "작업 화면" })).toBeNull();
  expect(screen.getByRole("separator", { name: "대화 패널 너비" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "경고배지b" }));
  expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  // 넓은 화면은 예전처럼 선택이 풀리면 앞 탭(대화)으로 돌아간다
  fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
});

test("narrow: a different diagram always starts on 구성도 (the stored tab belongs to the diagram it was saved for)", () => {
  hookState.busy = false;
  window.sessionStorage.setItem("infrasketch.mobileView", JSON.stringify({ diagramId: "other", view: "이력" }));
  stubNarrow();
  render(narrowUi(two()));
  expect(bottomTab("구성도")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("canvas");
  expect(JSON.parse(window.sessionStorage.getItem("infrasketch.mobileView")!)).toEqual({ diagramId: "d", view: "구성도" });
  window.sessionStorage.clear();
});

test("narrow: the 설명 dot does not come back for an item whose explanation was already viewed", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(bottomTab(/^설명/)).toHaveAccessibleName("설명, 고른 항목의 설명 있음");
  fireEvent.click(bottomTab(/^설명/));
  fireEvent.click(bottomTab("구성도"));
  expect(bottomTab(/^설명/)).toHaveAccessibleName("설명");
  // 다른 노드는 아직 안 봤으니 점이 찍히고, 본 노드로 돌아오면 다시 찍지 않는다
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  expect(bottomTab(/^설명/)).toHaveAccessibleName("설명, 고른 항목의 설명 있음");
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(bottomTab(/^설명/)).toHaveAccessibleName("설명");
});

test("narrow: the canvas tabpanel is labelled by its 구성도 tab", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  expect(screen.getByRole("tabpanel", { name: "구성도" })).toHaveAttribute("id", "workspace-canvas");
});

test("chat placeholder drops the right-click hint on phones only", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  fireEvent.click(bottomTab("대화"));
  expect(screen.getByRole("textbox", { name: "메시지 입력" })).toHaveAttribute("placeholder", "만들고 싶은 서비스나 바꾸고 싶은 점을 말해 주세요.");
  cleanup();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  render(<ShellProvider>{ui(two() as never)}</ShellProvider>);
  expect(screen.getByRole("textbox", { name: "메시지 입력" })).toHaveAttribute(
    "placeholder",
    "만들고 싶은 서비스나 바꾸고 싶은 점을 말해 주세요. 노드를 오른쪽 클릭하면 참조를 붙일 수 있어요.",
  );
});

test("narrow: an error alert stays visible on panel tabs (fixed under the top bar)", async () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  vi.mocked(importSampleAction).mockRejectedValueOnce(new Error("가져오지 못했어요"));
  render(narrowUi(mk(1, [])));
  fireEvent.click(screen.getByRole("button", { name: "샘플 불러오기" }));
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("가져오지 못했어요");
  fireEvent.click(bottomTab("대화"));
  expect(mview()).toBe("panel");
  expect(alert.className).toMatch(/alertBanner/);
  // CSS: 패널 탭에서도 숨긴 캔버스 안의 오류 띠는 다시 보이고 위 막대 밑에 고정된다
  const css = readFileSync("src/ui/app.module.css", "utf8");
  const rule = css.match(/\.workspace\[data-mview="panel"\] \.alertBanner \{([^}]*)\}/)?.[1] ?? "";
  expect(rule).toContain("visibility: visible");
  expect(rule).toContain("position: fixed");
  expect(rule).toContain("top: calc(var(--topbar-h)");
});

// ── 대화로 건너뛰기 ──
test("the first tab stop of the workspace skips to the chat input (from another panel tab too)", () => {
  hookState.busy = false;
  render(ui(mk(1, ["a"])));
  const skip = screen.getByRole("button", { name: "대화로 건너뛰기" });
  const ws = document.querySelector("[data-workspace]") as HTMLElement;
  const focusables = ws.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])');
  expect(focusables[0]).toBe(skip);
  fireEvent.click(screen.getByRole("tab", { name: "설명" }));
  fireEvent.click(skip);
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("textbox")).toHaveFocus();
});

test("narrow: 대화로 건너뛰기 also switches the bottom tab to 대화", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  render(narrowUi(two()));
  expect(bottomTab("구성도")).toHaveAttribute("aria-selected", "true");
  fireEvent.click(screen.getByRole("button", { name: "대화로 건너뛰기" }));
  expect(bottomTab("대화")).toHaveAttribute("aria-selected", "true");
  expect(mview()).toBe("panel");
  expect(screen.getByRole("textbox")).toHaveFocus();
  window.sessionStorage.clear();
});

// ---- 구성도 대화 세션 ----
const newChatButton = () => screen.getAllByRole("button", { name: "새 대화" }).find((b) => !b.hasAttribute("aria-expanded"))!;
type TurnWithSession = { onSession(s: unknown): void };

test("새 대화 opens an empty diagram chat; its first message creates the session via /chat, then mentions and follow-ups stay there", async () => {
  stubFetch();
  hookState.busy = false;
  hookState.lines = [{ id: "m1", kind: "user", text: "기본 대화 글" }];
  hookState.send.mockReset();
  try {
    render(ui(two() as never));
    expect(screen.getByText("기본 대화 글")).toBeInTheDocument();
    fireEvent.click(newChatButton());
    expect(screen.getByRole("button", { name: "새 대화", expanded: false })).toBeInTheDocument();
    expect(screen.queryByText("기본 대화 글")).not.toBeInTheDocument();
    expect(screen.getByText(/^새 대화예요\./)).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", expect.stringContaining("만들고 싶은 서비스"));

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "결제 붙여 줘" } });
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(hookState.send).toHaveBeenLastCalledWith("결제 붙여 줘", { kind: "diagram", sessionId: null }, { restore: true });
    expect(screen.getByRole("button", { name: "결제 붙여 줘", expanded: false })).toBeInTheDocument();

    act(() =>
      (hookState.turn as unknown as TurnWithSession).onSession({ id: "c1", kind: "diagram", nodeId: null, nodeLabel: null, title: "결제 붙여 줘", updatedAt: new Date().toISOString() }),
    );
    // 참조는 지금 보는 구성도 대화에 붙는다(기본 대화로 옮기지 않는다).
    fireEvent.click(screen.getByRole("button", { name: "멘션a" }));
    expect(screen.getByRole("button", { name: "결제 붙여 줘", expanded: false })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "a 참조 제거" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "보내기" }));
    expect(hookState.send).toHaveBeenLastCalledWith(expect.stringContaining("@[a](node:a)"), { kind: "diagram", sessionId: "c1" }, { restore: true });

    // 기본 대화로 돌아가면 그 기록이 보인다.
    pickSession("기본 대화");
    expect(screen.getByText("기본 대화 글")).toBeInTheDocument();
  } finally {
    hookState.lines = [];
  }
});

test("choosing an assumption while a diagram chat session is open sends there", async () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  const chatSession = { id: "c1", kind: "diagram" as const, nodeId: null, nodeLabel: null, title: "결제 대화", updatedAt: new Date().toISOString() };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => (String(url).endsWith("/sessions/c1") ? Response.json({ session: chatSession, messages: [] }) : Response.json({ qwen: "ok", clef: "ok" }))),
  );
  render(<DiagramWorkspace diagramId="d" name="n" latest={assumptionLatest() as never} initialPinned={{}} samples={[]} initialSessions={[chatSession]} />);
  pickSession("결제 대화");
  await screen.findByRole("button", { name: "결제 대화", expanded: false });
  fireEvent.click(cardToggle());
  fireEvent.click(screen.getByRole("button", { name: /^규모: 중규모/ }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "대규모(일 10만 명 이상)" }));
  });
  expect(hookState.send).toHaveBeenCalledTimes(1);
  expect(hookState.send.mock.calls[0]![0]).toMatch(/^가정 변경:/);
  expect(hookState.send.mock.calls[0]![1]).toEqual({ kind: "diagram", sessionId: "c1" });
  expect(screen.getByRole("button", { name: "결제 대화", expanded: false })).toBeInTheDocument();
});


test("from a node session, mentions go to the last diagram chat used, or 기본 대화 once that chat is deleted", async () => {
  hookState.busy = false;
  hookState.lines = [];
  const chatSession = { id: "c1", kind: "diagram" as const, nodeId: null, nodeLabel: null, title: "결제 대화", updatedAt: new Date().toISOString() };
  const nodeSession = { id: "s1", kind: "node" as const, nodeId: "a", nodeLabel: "a", title: "왜 두 대예요?", updatedAt: new Date().toISOString() };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const u = String(url);
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      if (u.endsWith("/sessions/c1")) return Response.json({ session: chatSession, messages: [] });
      if (u.endsWith("/sessions/s1")) return Response.json({ session: nodeSession, messages: [] });
      return Response.json({ qwen: "ok", clef: "ok" });
    }),
  );
  render(<DiagramWorkspace diagramId="d" name="n" latest={mk(1, ["a"]) as never} initialPinned={{}} samples={[]} initialSessions={[chatSession, nodeSession]} />);
  const trigger = () => screen.getAllByRole("button").find((b) => b.getAttribute("aria-haspopup") === "dialog")!;
  pickSession("결제 대화");
  await screen.findByRole("button", { name: "결제 대화", expanded: false });
  pickSession("a · 왜 두 대예요?");
  await screen.findByPlaceholderText("이 노드에 대해 더 물어보기");
  fireEvent.click(screen.getByRole("button", { name: "멘션a" }));
  expect(trigger()).toHaveTextContent("결제 대화");
  expect(screen.getByRole("button", { name: "a 참조 제거" })).toBeInTheDocument();

  // 결제 대화를 지운 뒤 노드 질문에서 참조하면 기본 대화로 간다.
  pickSession("a · 왜 두 대예요?");
  fireEvent.click(trigger());
  fireEvent.click(screen.getByRole("button", { name: "결제 대화 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "삭제" }));
  await act(async () => {
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "삭제" }));
  });
  await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(trigger()).toHaveTextContent("a · 왜 두 대예요?");
  fireEvent.click(screen.getByRole("button", { name: "멘션a" }));
  expect(trigger()).toHaveTextContent("기본 대화");
});

const flowLatest = () => ({
  number: 1,
  state: {
    ...emptyState(),
    nodes: Object.fromEntries([web("a"), web("b")]),
    edges: { e1: { id: "e1", from: "a", to: "b", edgeKind: "request" } },
  },
});
const loginFlow = {
  id: "login", name: "로그인", origin: "user", source: "user", reviewed: true, problems: [],
  steps: [{ edge: "e1", from: "a", short: "로그인 요청", text: "a 가 b 에 로그인을 요청해요" }],
};
const stubFlows = () =>
  vi.stubGlobal("fetch", vi.fn(async (url: string) => (String(url).endsWith("/flows") ? Response.json({ flows: [loginFlow] }) : Response.json({ qwen: "ok", clef: "ok" }))));
const openFlow = async () => {
  fireEvent.click(screen.getByRole("tab", { name: "흐름" }));
  fireEvent.click(await screen.findByRole("button", { name: /^로그인(?! 메뉴| 흐름 다시 맞추기)/ }));
};

test("activating a flow clears node selection and passes flow to Canvas", async () => {
  hookState.busy = false;
  stubFlows();
  render(ui(flowLatest() as never));
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  expect(hookState.selected.at(-1)).toBe("a");
  expect(hookState.flow.at(-1)).toBeNull();
  await openFlow();
  expect(hookState.selected.at(-1)).toBeNull();
  expect(hookState.flow.at(-1)).toEqual({ steps: [{ edge: "e1", n: 1, short: "로그인 요청" }] });
  expect(screen.getByRole("tab", { name: "흐름" })).toHaveAttribute("aria-selected", "true");
  // 단계를 누르면 그 연결로 카메라를 옮긴다.
  fireEvent.click(within(screen.getByRole("list", { name: "로그인 단계" })).getByRole("button"));
  expect(hookState.focus.at(-1)).toMatchObject({ id: "e1" });
  // Esc 는 흐름 보기를 푼다.
  fireEvent.keyDown(document, { key: "Escape" });
  expect(hookState.flow.at(-1)).toBeNull();
});

test("Esc typed in a text field or inside an open menu/dialog does not clear the flow", async () => {
  hookState.busy = false;
  stubFlows();
  render(ui(flowLatest() as never));
  await openFlow();
  expect(hookState.flow.at(-1)).not.toBeNull();
  // 열린 메뉴 안에서 누른 Esc 는 메뉴 몫이다.
  fireEvent.click(screen.getByRole("button", { name: "로그인 메뉴" }));
  fireEvent.keyDown(screen.getByRole("menuitem", { name: "이름 바꾸기" }), { key: "Escape" });
  expect(hookState.flow.at(-1)).not.toBeNull();
  // 흐름을 띄운 채 대화 탭으로 가서 입력칸에서 누른 Esc(쓰던 글을 지우는 등 입력칸 몫).
  fireEvent.click(screen.getByRole("tab", { name: "대화" }));
  expect(hookState.flow.at(-1)).not.toBeNull();
  const box = screen.getByRole("textbox");
  fireEvent.keyDown(box, { key: "Escape" });
  expect(hookState.flow.at(-1)).not.toBeNull();
  // 다른 곳에서 누르면 푼다.
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(hookState.flow.at(-1)).toBeNull();
});

test("selecting a node clears active flow", async () => {
  hookState.busy = false;
  stubFlows();
  render(ui(flowLatest() as never));
  await openFlow();
  expect(hookState.flow.at(-1)).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "선택b" }));
  expect(hookState.flow.at(-1)).toBeNull();
  expect(hookState.selected.at(-1)).toBe("b");
});

test("이 단계 지우기 on a broken step confirms, then removes that step through the action", async () => {
  hookState.busy = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      String(url).endsWith("/flows") ? Response.json({ flows: [{ ...loginFlow, problems: [{ kind: "missing_edge", step: 0 }] }] }) : Response.json({ qwen: "ok", clef: "ok" }),
    ),
  );
  vi.mocked(removeFlowStepAction).mockClear();
  render(ui(flowLatest() as never));
  await openFlow();
  fireEvent.click(await screen.findByRole("button", { name: "1단계 지우기" }));
  const dialog = screen.getByRole("alertdialog", { name: "단계 지우기" });
  fireEvent.click(within(dialog).getByRole("button", { name: "삭제" }));
  await vi.waitFor(() => expect(removeFlowStepAction).toHaveBeenCalledWith("d", "login", 0));
});

test("흐름 다시 맞추기 sends the repair request to the diagram chat", async () => {
  hookState.busy = false;
  hookState.send.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      String(url).endsWith("/flows") ? Response.json({ flows: [{ ...loginFlow, problems: [{ kind: "missing_edge", step: 0 }] }] }) : Response.json({ qwen: "ok", clef: "ok" }),
    ),
  );
  render(ui(flowLatest() as never));
  fireEvent.click(screen.getByRole("tab", { name: "흐름" }));
  fireEvent.click(await screen.findByRole("button", { name: "로그인 흐름 다시 맞추기" }));
  expect(hookState.send).toHaveBeenCalledWith('"로그인" 흐름을 지금 구성에 맞게 다시 맞춰 줘');
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
});

test("망 지식을 넘기면 연결 방식 예상과 망 종류 맞아요가 보이고, 저장 뒤 최신 버전을 다시 불러온다", async () => {
  vi.mocked(listVersionsAction).mockClear();
  const latest = { number: 1, state: adminCase() };
  render(<DiagramWorkspace diagramId="d" name="n" latest={latest as never} initialPinned={{}} samples={[]} knowledge={KNOWLEDGE} />);
  fireEvent.click(screen.getByRole("button", { name: "구성 정보 펼치기" }));
  const warn = screen.getByRole("region", { name: "주의" });
  expect(within(warn).getByText(/망연계가 필요해요/)).toBeInTheDocument();
  await act(async () => {
    fireEvent.click(within(warn).getByRole("button", { name: "맞아요" }));
  });
  expect(setZoneTypeAction).toHaveBeenCalledWith("d", "admin-net", "admin-net");
  expect(listVersionsAction).toHaveBeenCalled();
  cleanup();
  // 지식이 없으면 같은 그림이어도 예상 안내와 확인 단추가 없다.
  render(<DiagramWorkspace diagramId="d" name="n" latest={latest as never} initialPinned={{}} samples={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "구성 정보 펼치기" }));
  expect(screen.queryByText(/망연계가 필요해요/)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "맞아요" })).not.toBeInTheDocument();
});

test("가정 칩에서 망연계 거절 기억을 지우면 서버에 지우고 칩이 사라진다", async () => {
  hookState.busy = false;
  hookState.lines = [];
  stubFetch();
  const key = "no_link:admin-net--gcloud-internet";
  const latest = { number: 1, state: { ...adminCase(), assumptions: { [key]: { key, value: "망연계 없이 통신(사용자 확인)", confirmed: true } } } };
  render(<DiagramWorkspace diagramId="d" name="n" latest={latest as never} initialPinned={{}} samples={[]} knowledge={KNOWLEDGE} />);
  fireEvent.click(cardToggle());
  expect(screen.getByText(whole("망연계 없음: 행정망 ↔ GCloud 인터넷망"))).toBeInTheDocument();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "행정망 ↔ GCloud 인터넷망 망연계 없음 기억 지우기" }));
  });
  expect(removeNoLinkAction).toHaveBeenCalledWith("d", key);
  expect(screen.queryByText(whole("망연계 없음: 행정망 ↔ GCloud 인터넷망"))).not.toBeInTheDocument();
});

describe("Claude Code 변경 알아채기", () => {
  type Head = { version: number; mcpVersion: number; flows: { count: number; updatedAt: string | null } };
  let head: Head = { version: 1, mcpVersion: 0, flows: { count: 0, updatedAt: null } };
  const origRect = Element.prototype.getBoundingClientRect;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    hookState.busy = false;
    hookState.lines = [];
    hookState.rfNodes = false;
    hookState.refresh.mockClear();
    head = { version: 1, mcpVersion: 0, flows: { count: 0, updatedAt: null } };
    vi.stubGlobal("fetch", vi.fn(async (url: string) => (String(url).endsWith("/head") ? Response.json(head) : String(url).endsWith("/flows") ? Response.json({ flows: [] }) : Response.json({ qwen: "ok", clef: "ok" }))));
  });
  afterEach(() => {
    vi.useRealTimers();
    hookState.rfNodes = false;
    Element.prototype.getBoundingClientRect = origRect;
    vi.mocked(listVersionsAction).mockResolvedValue([]);
  });
  const poll = () => act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS); });
  const headCalls = () => vi.mocked(fetch).mock.calls.filter(([u]) => String(u).endsWith("/head")).length;
  const claudeWrote = (n: number) => {
    head = { ...head, version: n, mcpVersion: n };
  };
  const notice = () => screen.queryByText("MCP로 연결한 도구가 구성도를 바꿨어요");
  const versionRows = (...ns: number[]) => ns.map((number) => ({ number, source: "ai", status: "complete", restoredFrom: null, createdAt: new Date(0) }));
  /** 화면에 그려진 노드처럼 크기를 준다(유령은 크기 0 인 것을 뜨지 않는다). */
  const drawNodes = () => {
    hookState.rfNodes = true;
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    Element.prototype.getBoundingClientRect = function () {
      const r = { left: 10, top: 20, width: 120, height: 52 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
    };
  };
  const ghosts = () => document.querySelectorAll("[data-ghost]");

  test("asks right away on mount, and a newer Claude Code version is loaded through router.refresh with ghosts", async () => {
    drawNodes();
    const { rerender } = render(ui(mk(1, ["a", "b"])));
    await act(async () => {});
    expect(headCalls()).toBe(1);
    expect(hookState.refresh).not.toHaveBeenCalled();
    claudeWrote(2);
    await poll();
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    expect(notice()).not.toBeInTheDocument();
    // 받아 오면 지운 노드 b 가 비교 보기 유령으로 잠깐 남는다.
    rerender(ui(mk(2, ["a"])));
    expect(screen.getByTestId("n")).toHaveTextContent(/^a$/);
    expect(ghosts()).toHaveLength(1);
    expect(document.querySelector("[data-ghost] .node")).toHaveTextContent("b");
    expect(document.querySelector("[data-ghost] .node")).toHaveClass("node--diff-removed");
  });

  test("restore racing a poll: board bumps, no ghosts, no notice, no extra refresh", async () => {
    drawNodes();
    vi.mocked(listVersionsAction).mockResolvedValue(versionRows(2, 1) as never);
    let finish!: () => void;
    vi.mocked(restoreVersionAction).mockImplementationOnce(() => new Promise<never>((r) => { finish = () => r(undefined as never); }));
    const { rerender } = render(ui(mk(2, ["a", "b"])));
    await act(async () => {
      fireEvent.click(screen.getByRole("tab", { name: "이력" }));
    });
    fireEvent.click(await screen.findByRole("button", { name: /v1/ }));
    const before = screen.getByTestId("fit").textContent;
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "이 버전으로 되돌리기" }));
    });
    // 되돌리기가 저장된 뒤 아직 받아 오기 전에 물음이 온다(가장 나쁜 경우: Claude Code 버전처럼 보여도).
    claudeWrote(3);
    await poll();
    expect(hookState.refresh).not.toHaveBeenCalled();
    expect(notice()).not.toBeInTheDocument();
    await act(async () => finish());
    rerender(ui(mk(3, ["a"])));
    expect(screen.getByTestId("fit").textContent).not.toBe(before);
    expect(screen.getByTestId("fit").textContent).toMatch(/:live:$/);
    expect(ghosts()).toHaveLength(0);
    await poll();
    expect(hookState.refresh).not.toHaveBeenCalled();
  });

  test("chat end racing a poll: router.refresh is called once", async () => {
    hookState.busy = true;
    const { rerender } = render(ui(mk(1, ["a"])));
    await poll();
    expect(headCalls()).toBe(0);
    hookState.busy = false;
    rerender(ui(mk(1, ["a"])));
    act(() => hookState.turn!.onDone());
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    // 대화가 저장한 v2 를 아직 받아 오기 전에 물음이 온다.
    head = { ...head, version: 2 };
    await poll();
    await poll();
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    rerender(ui(mk(2, ["a", "x"])));
    await poll();
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    expect(notice()).not.toBeInTheDocument();
  });

  test("field save while paused shows no notice", async () => {
    const { rerender } = render(ui(two() as never));
    fireEvent.click(screen.getByRole("button", { name: "배지a" }));
    const field = () => within(screen.getByRole("group", { name: "a" })).getByRole("textbox", { name: "호스트명" });
    fireEvent.change(field(), { target: { value: "web-01" } });
    field().focus();
    await act(async () => {
      fireEvent.click(within(screen.getByRole("group", { name: "a" })).getByRole("button", { name: "저장" }));
    });
    field().focus();
    head = { ...head, version: 2 }; // 폼 저장이 만든 버전
    await poll();
    expect(notice()).not.toBeInTheDocument();
    rerender(ui({ ...two(), number: 2 } as never));
    await poll();
    expect(notice()).not.toBeInTheDocument();
  });

  test("does not adopt while typing: shows the notice and loads on 불러오기", async () => {
    const { rerender } = render(ui(mk(1, ["a", "b"])));
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "쓰던 글" } });
    box.focus();
    claudeWrote(2);
    await poll();
    expect(hookState.refresh).not.toHaveBeenCalled();
    expect(notice()).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "불러오기" }));
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    rerender(ui(mk(2, ["a"])));
    expect(screen.getByTestId("n")).toHaveTextContent(/^a$/);
    expect(notice()).not.toBeInTheDocument();
    // 쓰던 글은 그대로다.
    expect(screen.getByRole("textbox")).toHaveValue("쓰던 글");
  });

  test("a poll-started load that lands during history view waits until back to live", async () => {
    vi.mocked(listVersionsAction).mockResolvedValue(versionRows(1) as never);
    vi.mocked(getVersionAction).mockResolvedValue(mk(1, ["old"]).state as never);
    const { rerender } = render(ui(mk(1, ["a", "b"])));
    claudeWrote(2);
    await poll();
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    // 받아 오는 사이 사용자가 이전 버전 보기를 연다.
    await act(async () => {
      fireEvent.click(screen.getByRole("tab", { name: "이력" }));
    });
    fireEvent.click(await screen.findByRole("button", { name: /v1/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "이 버전 보기" }));
    });
    expect(screen.getByText("v1 보는 중")).toBeInTheDocument();
    rerender(ui(mk(2, ["a"])));
    expect(screen.getByText("v1 보는 중")).toBeInTheDocument();
    expect(screen.getByTestId("n")).toHaveTextContent("old");
    fireEvent.click(screen.getByRole("button", { name: "현재로 돌아가기" }));
    expect(screen.getByTestId("n")).toHaveTextContent(/^a$/);
  });

  test("does not ask during a chat turn", async () => {
    hookState.busy = true;
    render(ui(mk(1, ["a"])));
    await poll();
    expect(headCalls()).toBe(0);
  });

  test("a flows change reloads only the flows list", async () => {
    render(ui(mk(1, ["a"])));
    const flowCalls = () => vi.mocked(fetch).mock.calls.filter(([u]) => String(u).endsWith("/flows")).length;
    await act(async () => {});
    const before = flowCalls();
    await poll();
    head = { ...head, flows: { count: 1, updatedAt: "2026-11-10T00:00:00.000Z" } };
    await poll();
    expect(flowCalls()).toBe(before + 1);
    expect(hookState.refresh).not.toHaveBeenCalled();
  });
});

// ── AI 차례 결과: 끝난 뒤 화면 맞춤 · 바뀐 곳 보기 · 되돌리기 ──
const mkw = (n: number, ids: string[]) => ({ number: n, state: { ...emptyState(), nodes: Object.fromEntries(ids.map((id) => [id, { id, kind: "web_server", label: id, parent: null, attrs: {} }])) } });

test("a turn that changed the diagram clears the selection and asks for one whole-diagram fit once its version is adopted", () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.fitAll.length = 0;
  stubFetch();
  const { rerender } = render(ui(mkw(1, ["a"])));
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  expect(hookState.selected.at(-1)).toBe("a");
  const before = hookState.fitAll.at(-1);
  act(() => (hookState.turn!.onDone as (e: unknown) => void)({ t: "done", version: 2, status: "complete", applied: 2, changed: 2, skipped: 0 }));
  rerender(ui(mkw(2, ["a", "x"])));
  expect(hookState.selected.at(-1)).toBeNull();
  expect(hookState.fitAll.at(-1)).not.toBe(before);
});

test("a turn that changed nothing keeps the selection and the camera", () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.fitAll.length = 0;
  stubFetch();
  render(ui(mkw(1, ["a"])));
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  const before = hookState.fitAll.at(-1);
  act(() => (hookState.turn!.onDone as (e: unknown) => void)({ t: "done", version: null, status: "complete", applied: 0, changed: 0, skipped: 0 }));
  expect(hookState.selected.at(-1)).toBe("a");
  expect(hookState.fitAll.at(-1)).toBe(before);
});

test("a stale turn's done (version null, aborted) still reloads from the server", () => {
  // 다른 곳에서 구성도가 바뀌어 저장하지 못한 차례: 화면에 그렸던 명령을 서버의 최신 상태로 바꿔야 한다.
  hookState.busy = false;
  hookState.lines = [];
  hookState.refresh.mockClear();
  stubFetch();
  render(ui(mkw(1, ["a"])));
  const before = hookState.refresh.mock.calls.length;
  act(() => (hookState.turn!.onDone as (e: unknown) => void)({ t: "done", version: null, status: "aborted", applied: 3, changed: 3, skipped: 0 }));
  expect(hookState.refresh).toHaveBeenCalledTimes(before + 1);
});

test("the latest turn's summary offers 바뀐 곳 보기 (compare with the version before) and 되돌리기 (restore it)", async () => {
  hookState.busy = false;
  hookState.pushLine.mockClear();
  vi.mocked(getVersionAction).mockReset().mockResolvedValue(mk(1, ["a"]).state as never);
  vi.mocked(restoreVersionAction).mockReset().mockResolvedValue(undefined as never);
  hookState.lines = [{ id: "s2", kind: "summary", text: "노드 2 · 연결 0 · 2곳 바꿨어요", turn: "t2", version: 2, changed: 2 }];
  render(ui(mk(2, ["a", "x"])));
  fireEvent.click(screen.getByRole("button", { name: "바뀐 곳 보기" }));
  await waitFor(() => expect(getVersionAction).toHaveBeenCalledWith("d", 1));
  // 비교 중: 캔버스 띠와 입력칸 위에 「현재로 돌아가기」가 하나씩, 그 차례 자리에는 「비교 끝내기」.
  expect(await screen.findAllByRole("button", { name: "현재로 돌아가기" })).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "비교 끝내기" }));
  expect(screen.queryByRole("button", { name: "현재로 돌아가기" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "되돌리기" }));
  await waitFor(() => expect(restoreVersionAction).toHaveBeenCalledWith("d", 1));
  await waitFor(() => expect(hookState.pushLine).toHaveBeenCalledWith(expect.objectContaining({ kind: "system", text: expect.stringMatching(/되돌렸어요/) })));
  hookState.lines = [];
});

test("an older turn's summary has no compare or undo, and neither does a turn that changed nothing", () => {
  hookState.busy = false;
  hookState.lines = [
    { id: "s1", kind: "summary", text: "노드 1 · 연결 0 · 1곳 바꿨어요", turn: "t1", version: 1, changed: 1 },
    { id: "s3", kind: "summary", text: "바꾼 곳이 없어요", turn: "t3", version: 2, changed: 0 },
  ];
  render(ui(mk(2, ["a", "x"])));
  expect(screen.queryByRole("button", { name: "바뀐 곳 보기" })).toBeNull();
  expect(screen.queryByRole("button", { name: "되돌리기" })).toBeNull();
  hookState.lines = [];
});

// ── 단축키: / 대화 입력칸, F 전체 보기, Esc 선택 풀기 (입력칸·대화상자·메뉴 안에서는 건너뛴다) ──
test("shortcut / jumps to the chat input from anywhere outside a text field", () => {
  hookState.busy = false;
  hookState.lines = [];
  render(ui(mk(1, ["a"])));
  fireEvent.click(screen.getByRole("tab", { name: "설명" }));
  fireEvent.keyDown(document.body, { key: "/" });
  expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("textbox")).toHaveFocus();
});

test("shortcut F asks the canvas for 전체 보기; typing f in a field does not", () => {
  hookState.busy = false;
  hookState.fitAll.length = 0;
  render(ui(mk(1, ["a"])));
  const before = hookState.fitAll.at(-1);
  fireEvent.keyDown(document.body, { key: "f", code: "KeyF" });
  const after = hookState.fitAll.at(-1);
  expect(after).not.toBe(before);
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "f", code: "KeyF" });
  expect(hookState.fitAll.at(-1)).toBe(after);
  // Ctrl+F(브라우저 찾기)는 가로채지 않는다.
  fireEvent.keyDown(document.body, { key: "f", code: "KeyF", ctrlKey: true });
  expect(hookState.fitAll.at(-1)).toBe(after);
});

test("shortcut Esc clears the canvas selection", () => {
  hookState.busy = false;
  stubFetch();
  render(ui(mkw(1, ["a"])));
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  expect(hookState.selected.at(-1)).toBe("a");
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(hookState.selected.at(-1)).toBeNull();
});

test("selecting a node is announced to screen readers (the panel switches to 설명 silently otherwise)", () => {
  hookState.busy = false;
  stubFetch();
  render(ui(mkw(1, ["a"])));
  const live = document.querySelector("[data-selection-announce]") as HTMLElement;
  expect(live).toHaveAttribute("aria-live", "polite");
  expect(live).toHaveTextContent("");
  fireEvent.click(screen.getByRole("button", { name: "선택a" }));
  expect(live).toHaveTextContent("a 선택됨. 설명 탭에서 볼 수 있어요.");
  fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
  expect(live).toHaveTextContent("");
});

test("after a turn that changed the diagram, added and changed nodes stay marked until the next click", () => {
  hookState.busy = false;
  hookState.lines = [];
  hookState.turnMarks.length = 0;
  stubFetch();
  const { rerender } = render(ui(mkw(1, ["a", "b"])));
  // 차례 시작: 그 직전 구성(a·b)을 기준으로 잡는다.
  hookState.busy = true;
  rerender(ui(mkw(1, ["a", "b"])));
  hookState.busy = false;
  act(() => (hookState.turn!.onDone as (e: unknown) => void)({ t: "done", version: 2, status: "complete", applied: 2, changed: 2, skipped: 0 }));
  const v2 = mkw(2, ["a", "b", "x"]);
  v2.state.nodes.b = { ...v2.state.nodes.b!, label: "B 서버" };
  rerender(ui(v2));
  const marks = hookState.turnMarks.at(-1) as { added: Set<string>; changed: Set<string> };
  expect([...marks.added]).toEqual(["x"]);
  expect([...marks.changed]).toEqual(["b"]);
  // 다음 조작(빈 곳 누르기)에서 걷힌다.
  fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
  expect(hookState.turnMarks.at(-1)).toBeNull();
});

test("바뀐 곳 보기 frames the changed nodes and its 추가 n button steps through them", async () => {
  hookState.busy = false;
  hookState.frames.length = 0;
  hookState.focus.length = 0;
  vi.mocked(getVersionAction).mockReset().mockResolvedValue(mk(1, ["a"]).state as never);
  hookState.lines = [{ id: "s2", kind: "summary", text: "노드 3 · 2곳 바꿨어요", turn: "t2", version: 2, changed: 2 }];
  render(ui(mk(2, ["a", "x", "y"])));
  fireEvent.click(screen.getByRole("button", { name: "바뀐 곳 보기" }));
  const step = await screen.findByRole("button", { name: /^추가 2곳 가운데 1번째로 가기/ });
  // 들어가면 바뀐 노드(x·y)에 맞추라고 캔버스에 알린다.
  expect((hookState.frames.at(-1) as { ids: string[] }).ids.sort()).toEqual(["x", "y"]);
  fireEvent.click(step);
  expect((hookState.focus.at(-1) as { id: string }).id).toBe("x");
  fireEvent.click(screen.getByRole("button", { name: /^추가 2곳 가운데 2번째로 가기/ }));
  expect((hookState.focus.at(-1) as { id: string }).id).toBe("y");
  // 지운 것·바뀐 것이 없으면 그 단추는 누를 수 없다.
  expect(screen.getByRole("button", { name: "삭제 0" })).toBeDisabled();
  hookState.lines = [];
});

test("inside the shell, 대화로·캔버스로 건너뛰기 go into the shell's skip slot (before the sidebar)", () => {
  hookState.busy = false;
  const slot = document.createElement("div");
  slot.id = "skip-links";
  const sidebar = document.createElement("nav");
  sidebar.innerHTML = "<button>프로젝트</button>";
  document.body.prepend(sidebar);
  document.body.prepend(slot);
  try {
    render(ui(mk(1, ["a"])));
    const inSlot = [...slot.querySelectorAll("button")].map((b) => b.textContent);
    expect(inSlot).toEqual(["대화로 건너뛰기", "캔버스로 건너뛰기"]);
    // 문서 차례에서 사이드바보다 앞이다(첫 Tab 칸).
    const all = [...document.querySelectorAll("button")];
    expect(all.indexOf(slot.querySelector("button")!)).toBeLessThan(all.indexOf(sidebar.querySelector("button")!));
  } finally {
    slot.remove();
    sidebar.remove();
  }
});

test("narrow: no floating legend over the canvas (it lives in the 보기 menu); wide keeps it", () => {
  hookState.busy = false;
  window.sessionStorage.clear();
  stubNarrow();
  const { unmount } = render(narrowUi(two()));
  expect(screen.queryByRole("complementary", { name: "연결 범례" })).toBeNull();
  unmount();
  vi.unstubAllGlobals();
  render(ui(two() as never));
  expect(screen.getByRole("complementary", { name: "연결 범례" })).toBeInTheDocument();
});

test("NARROW_QUERY covers phones held sideways (short landscape) as well as narrow portrait", () => {
  expect(NARROW_QUERY).toContain("(max-width: 640px)");
  expect(NARROW_QUERY).toContain("(max-height: 480px) and (orientation: landscape)");
});

// ---- 줄기 펼치기 ----
describe("줄기 펼치기", () => {
  type Sel = { segKey: string; edgeIds: string[]; at: { x: number; y: number } };
  const sel: Sel = { segKey: "k", edgeIds: ["e1", "e2"], at: { x: 1, y: 1 } };
  // e1·e1b 는 같은 두 끝이라 표시 그래프에서 e1 하나로 합쳐진다(원래 연결 여럿을 합친 표시 연결).
  const allEdges = {
    e1: { id: "e1", from: "a", to: "b", edgeKind: "request", label: "HTTP" },
    e1b: { id: "e1b", from: "a", to: "b", edgeKind: "request", label: "HTTPS" },
    e2: { id: "e2", from: "a", to: "c", edgeKind: "request" },
  };
  const trunkLatest = (number = 1, edges: Record<string, unknown> = allEdges, extra: string[] = []) => ({
    number,
    state: { ...emptyState(), nodes: Object.fromEntries([web("a"), web("b"), web("c"), ...extra.map(web)]), edges },
  });
  const open = (t: Sel = sel) => act(() => hookState.trunkChange!(t));
  const panelText = () => screen.getByRole("tabpanel").textContent;

  test("펼치면 선택이 풀리고, 펼친 동안 노드를 고르면 펼침이 풀린다. Esc 도 푼다", () => {
    hookState.busy = false;
    render(ui(trunkLatest() as never));
    expect(hookState.trunk.at(-1)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "선택a" }));
    expect(hookState.selected.at(-1)).toBe("a");
    open();
    expect(hookState.selected.at(-1)).toBeNull();
    expect(hookState.trunk.at(-1)).toEqual(sel);
    fireEvent.click(screen.getByRole("button", { name: "선택b" }));
    expect(hookState.trunk.at(-1)).toBeNull();
    expect(hookState.selected.at(-1)).toBe("b");
    open();
    expect(hookState.trunk.at(-1)).toEqual(sel);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(hookState.trunk.at(-1)).toBeNull();
  });

  test("펼치면 오른쪽 설명 탭에 선 목록이 열리고, 줄을 누르면 그 연결을 고른다", () => {
    hookState.busy = false;
    render(ui(trunkLatest() as never));
    expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
    open();
    expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
    const rows = within(screen.getByRole("list", { name: "이 줄기의 선 2개" })).getAllByRole("button");
    // 출발·도착은 표시 그래프의 이름, 합친 표시 연결의 이름은 대표 연결의 이름.
    expect(rows.map((b) => b.textContent)).toEqual(["a → b · HTTP", "a → c"]);
    fireEvent.click(rows[1]);
    expect(hookState.selected.at(-1)).toBe("e2");
    expect(hookState.trunk.at(-1)).toBeNull();
    expect(screen.getByRole("heading", { name: "연결선" })).toBeInTheDocument();
  });

  test("접기·보기 옵션이 바뀌면 펼침이 풀리고, 레이아웃과 무관한 옵션이나 같은 값이면 그대로다", () => {
    hookState.busy = false;
    render(ui(trunkLatest() as never));
    const cur = () => hookState.optionsSeen as { collapsed: Set<string>; hoverLabels: boolean; hideAux: boolean };
    open();
    act(() => hookState.optionsChange!({ ...cur(), hoverLabels: !cur().hoverLabels }));
    expect(hookState.trunk.at(-1)).toEqual(sel);
    act(() => hookState.optionsChange!({ ...cur(), collapsed: new Set(cur().collapsed) }));
    expect(hookState.trunk.at(-1)).toEqual(sel);
    act(() => hookState.optionsChange!({ ...cur(), collapsed: new Set(["z"]) }));
    expect(hookState.trunk.at(-1)).toBeNull();
    open();
    act(() => hookState.optionsChange!({ ...cur(), hideAux: !cur().hideAux }));
    expect(hookState.trunk.at(-1)).toBeNull();
  });

  test("고정 위치가 바뀌면 펼침이 풀린다", () => {
    hookState.busy = false;
    render(ui(trunkLatest() as never));
    open();
    expect(hookState.trunk.at(-1)).toEqual(sel);
    act(() => hookState.pinnedChange!({ a: { x: 5, y: 5 } }));
    expect(hookState.trunk.at(-1)).toBeNull();
  });

  test("자동 정렬을 하면 펼침이 풀린다", () => {
    hookState.busy = false;
    render(ui(trunkLatest() as never));
    open();
    expect(hookState.trunk.at(-1)).toEqual(sel);
    fireEvent.click(screen.getByRole("button", { name: "자동정렬" }));
    expect(hookState.trunk.at(-1)).toBeNull();
  });

  test("흐름 보기 중에는 trunk 가 Canvas 에 넘어가지 않는다", async () => {
    hookState.busy = false;
    stubFlows();
    render(ui(flowLatest() as never));
    open({ ...sel, edgeIds: ["e1"] });
    expect(hookState.trunk.at(-1)).not.toBeNull();
    await openFlow();
    expect(hookState.flow.at(-1)).not.toBeNull();
    expect(hookState.trunk.at(-1)).toBeNull();
  });

  test("흐름을 켜면 펼침이 풀린다: 흐름을 닫아도 옛 펼침이 돌아오지 않고 흐름 탭에 남는다", async () => {
    hookState.busy = false;
    stubFlows();
    render(ui(flowLatest() as never));
    open({ ...sel, edgeIds: ["e1"] });
    expect(screen.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
    await openFlow();
    expect(hookState.flow.at(-1)).not.toBeNull();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(hookState.flow.at(-1)).toBeNull();
    expect(hookState.trunk.at(-1)).toBeNull();
    expect(screen.getByRole("tab", { name: "흐름" })).toHaveAttribute("aria-selected", "true");
  });

  test("새 서버 상태를 받아 펼친 선 가운데 하나라도 없어지면 펼침이 풀린다", () => {
    hookState.busy = false;
    const { rerender } = render(ui(trunkLatest(1) as never));
    open();
    // 펼친 선이 다 남아 있으면(다른 것만 바뀜) 그대로.
    rerender(ui(trunkLatest(2, allEdges, ["d"]) as never));
    expect(hookState.trunk.at(-1)).toEqual(sel);
    expect(screen.getByRole("list", { name: "이 줄기의 선 2개" })).toBeInTheDocument();
    // 하나가 사라지면 푼다: 빈 강조·빈 목록이 남지 않고 설명 탭도 앞 탭으로 돌아간다.
    rerender(ui(trunkLatest(3, { e1: allEdges.e1, e1b: allEdges.e1b }) as never));
    expect(hookState.trunk.at(-1)).toBeNull();
    expect(screen.queryByRole("list", { name: /이 줄기의 선/ })).toBeNull();
    expect(screen.getByRole("tab", { name: "대화" })).toHaveAttribute("aria-selected", "true");
  });

  test("대화 중 명령으로 펼친 선 하나가 그림에서 빠져도 목록만 줄고, 다른 탭으로 간 사용자를 설명 탭으로 데려가지 않는다", () => {
    hookState.busy = true;
    try {
      render(ui(trunkLatest() as never));
      open();
      fireEvent.click(screen.getByRole("tab", { name: "이력" }));
      act(() => hookState.onCommand!({ op: "remove_edge", id: "e2" }));
      expect(screen.getByRole("tab", { name: "이력" })).toHaveAttribute("aria-selected", "true");
      fireEvent.click(screen.getByRole("tab", { name: "설명" }));
      expect(within(screen.getByRole("list", { name: "이 줄기의 선 1개" })).getAllByRole("button").map((b) => b.textContent)).toEqual(["a → b · HTTP"]);
    } finally {
      hookState.busy = false;
    }
  });

  test("대화 차례가 끝나 받은 판에서 펼친 선이 사라져도 펼침이 풀린다", () => {
    hookState.busy = false;
    const { rerender } = render(ui(trunkLatest(1) as never));
    open();
    act(() => hookState.turn!.onDone());
    rerender(ui(trunkLatest(2, { e2: allEdges.e2 }) as never));
    expect(hookState.trunk.at(-1)).toBeNull();
  });

  test("합친 표시 연결을 목록에서 골라도, 가지를 눌러 좁혀도 지금 연결 고르기와 같은 설명 탭이 뜬다", () => {
    hookState.busy = false;
    render(ui(trunkLatest() as never));
    fireEvent.click(screen.getByRole("button", { name: "선택e1" }));
    const expected = panelText();
    expect(expected).toContain("연결선");
    fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
    // 목록에서 고르기
    open();
    fireEvent.click(screen.getByRole("button", { name: "a → b · HTTP" }));
    expect(hookState.selected.at(-1)).toBe("e1");
    expect(panelText()).toBe(expected);
    fireEvent.click(screen.getByRole("button", { name: "선택해제" }));
    // 가지를 눌러 좁히기: Canvas 가 그 표시 연결 id 로 onSelect 를 부른다.
    open();
    fireEvent.click(screen.getByRole("button", { name: "선택e1" }));
    expect(hookState.trunk.at(-1)).toBeNull();
    expect(panelText()).toBe(expected);
  });
});
