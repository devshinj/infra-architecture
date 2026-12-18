import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { createRef, useState } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

// 완료 판·단계 줄이 서버 action 을 import 한다: 서버 모듈을 끌어오지 않게 막는다.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/app/(app)/actions", () => ({ startGuideStageAction: vi.fn() }));

import { NODE_GONE_MESSAGE } from "@/server/chat/events";
import { ChatPanel, type ChatPanelProps } from "@/ui/chat/ChatPanel";
import type { MentionInputHandle } from "@/ui/chat/MentionInput";
import type { ChatLine } from "@/ui/chat/useChatTurn";

afterEach(cleanup);

const base = (o: Partial<ChatPanelProps> = {}): ChatPanelProps => ({
  lines: [],
  busy: false,
  onSend: vi.fn(),
  onStop: vi.fn(),
  health: { qwen: "ok", clef: "ok" },
  mentionRef: { current: null },
  ...o,
});

test("health banner shows when AI is down", () => {
  const { rerender } = render(<ChatPanel {...base()} />);
  expect(screen.queryByText(/AI 서버에 연결할 수 없어요/)).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ health: { qwen: "down", clef: "ok" } })} />);
  expect(screen.getByText("AI 서버에 연결할 수 없어요. 잠시 뒤 다시 시도하거나 관리자에게 문의해 주세요.")).toBeInTheDocument();
  rerender(<ChatPanel {...base({ health: null })} />);
  expect(screen.queryByText(/AI 서버에 연결할 수 없어요/)).not.toBeInTheDocument();
});

test("send is disabled while busy and stop is shown", async () => {
  const p = base({ busy: true });
  render(<ChatPanel {...p} />);
  expect(screen.getByRole("button", { name: "보내기" })).toBeDisabled();
  expect(screen.getByRole("textbox")).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "중단" }));
  expect(p.onStop).toHaveBeenCalled();
});

test("stop is hidden when idle, send enables once there is text", async () => {
  const p = base();
  render(<ChatPanel {...p} />);
  expect(screen.queryByRole("button", { name: "중단" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "보내기" })).toBeDisabled();
  await userEvent.type(screen.getByRole("textbox"), "안녕");
  await userEvent.click(screen.getByRole("button", { name: "보내기" }));
  expect(p.onSend).toHaveBeenCalledWith("안녕", { restore: true });
});

test("disabledReason blocks typing and sending and is shown", () => {
  render(<ChatPanel {...base({ disabledReason: "이전 버전을 보는 중에는 대화할 수 없어요." })} />);
  expect(screen.getByText("이전 버전을 보는 중에는 대화할 수 없어요.")).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toBeDisabled();
  expect(screen.getByRole("button", { name: "보내기" })).toBeDisabled();
});

test("log is a live region; mention tokens render as labels", () => {
  render(<ChatPanel {...base({ lines: [{ id: "1", kind: "user", text: "@[API 서버](node:n1) 늘려줘" }] })} />);
  const log = screen.getByRole("log");
  expect(log).toHaveAttribute("aria-live", "polite");
  expect(log).toHaveTextContent("API 서버 늘려줘");
  expect(log).not.toHaveTextContent("node:n1");
});

const T = { turn: "t1", at: new Date("2026-10-30T14:07:00").getTime() };
const card = (c: NonNullable<ChatLine["card"]>): ChatLine => ({ id: "c", kind: "card", text: "", card: c, ...T });
const steps = () => within(screen.getByRole("list", { name: "진행 단계" })).getAllByRole("listitem");

test("own bubble sits apart from the AI message with its header", () => {
  render(<ChatPanel {...base({ lines: [{ id: "u", kind: "user", text: "쇼핑몰 그려줘" }, card({ mode: "build", step: "review", changes: 0 })], busy: true })} />);
  const own = screen.getByText("쇼핑몰 그려줘");
  expect(own).toHaveAttribute("data-kind", "user");
  const ai = screen.getByRole("group", { name: "InfraSketch 메시지" });
  expect(ai).not.toContainElement(own);
  expect(within(ai).getByText("InfraSketch")).toBeInTheDocument();
  expect(within(ai).getByText("IS")).toBeInTheDocument();
  expect(within(ai).getByText("14:07")).toBeInTheDocument();
});

test("progress card steps and node count update", () => {
  const { rerender } = render(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "review", changes: 0 })] })} />);
  expect(steps().map((li) => li.textContent)).toEqual(["구성 검토", "그리는 중 (변경 0개)", "위험 요소 점검", "완료"]);
  expect(steps()[0]).toHaveAttribute("aria-current", "step");
  rerender(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 4 })] })} />);
  expect(steps()[1]).toHaveTextContent("그리는 중 (변경 4개)");
  expect(steps()[1]).toHaveAttribute("aria-current", "step");
  expect(steps()[0]).toHaveAttribute("data-state", "done");
  rerender(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "checking", changes: 6 })] })} />);
  expect(steps().map((li) => li.getAttribute("data-state"))).toEqual(["done", "done", "current", "todo"]);
  rerender(<ChatPanel {...base({ lines: [card({ mode: "build", step: "checking", changes: 6, end: "done", nodes: 6, edges: 5 })] })} />);
  expect(screen.queryByRole("list", { name: "진행 단계" })).not.toBeInTheDocument();
  expect(screen.getByText("완료 · 노드 6 · 연결 5")).toBeInTheDocument();
});

test("only the current step dot is the fly-dot origin", () => {
  const { container, rerender } = render(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 1 })] })} />);
  const origins = container.querySelectorAll("[data-fly-origin]");
  expect(origins).toHaveLength(1);
  expect(steps()[1]).toContainElement(origins[0] as HTMLElement);
  rerender(<ChatPanel {...base({ lines: [card({ mode: "build", step: "checking", changes: 6, end: "done", nodes: 6, edges: 5 })] })} />);
  expect(container.querySelectorAll("[data-fly-origin]")).toHaveLength(0);
});

test("answer mode shows single step", () => {
  render(<ChatPanel {...base({ busy: true, lines: [card({ mode: "answer", step: "review", changes: 0 })] })} />);
  expect(steps().map((li) => li.textContent)).toEqual(["답변 작성 중"]);
  expect(steps()[0]).toHaveAttribute("aria-current", "step");
});

test("aborted shows 중단됨", () => {
  render(<ChatPanel {...base({ lines: [card({ mode: "build", step: "drawing", changes: 2, end: "aborted" })] })} />);
  expect(within(screen.getByRole("log")).getByText("중단됨")).toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "진행 단계" })).not.toBeInTheDocument();
});

test("chat has no assumption chips, checklist or missing chip; warnings collapse to one 주의 N chip that opens the card", async () => {
  const onOpenWarnings = vi.fn();
  render(
    <ChatPanel
      {...base({
        onOpenWarnings,
        lines: [
          card({ mode: "build", step: "checking", changes: 3, end: "done", nodes: 3, edges: 1 }),
          { id: "p", kind: "progress", text: "웹 서버를 놓을게요", ...T },
          { id: "s", kind: "summary", text: "노드 3 · 연결 1 · 2곳 바꿨어요", ...T },
          { id: "w", kind: "warning", text: "주의 2", ...T },
        ],
      })}
    />,
  );
  const ai = screen.getByRole("group", { name: "InfraSketch 메시지" });
  const chips = within(ai).getByRole("list", { name: "이번 차례 결과" });
  expect(within(chips).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["노드 3 · 연결 1 · 2곳 바꿨어요", "주의 2"]);
  // 본문(say)은 칩 위에 있다.
  const body = within(ai).getByText("웹 서버를 놓을게요");
  expect(body.compareDocumentPosition(chips) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getAllByRole("group", { name: "InfraSketch 메시지" })).toHaveLength(1);
  // 가정 칩·체크리스트·빠진 정보 칩은 대화창에 없다.
  expect(screen.queryByRole("list", { name: "AI가 세운 가정" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /채워야 할 정보/ })).not.toBeInTheDocument();
  expect(screen.queryByText(/빠진 정보/)).not.toBeInTheDocument();
  await userEvent.click(within(chips).getByRole("button", { name: "주의 2" }));
  expect(onOpenWarnings).toHaveBeenCalledTimes(1);
});

test("system lines outside a turn stay a small centered note", () => {
  render(<ChatPanel {...base({ lines: [{ id: "s", kind: "system", text: "v2 로 되돌렸어요." }] })} />);
  expect(screen.getByText("v2 로 되돌렸어요.")).toHaveAttribute("data-kind", "system");
  expect(screen.queryByRole("group", { name: "InfraSketch 메시지" })).not.toBeInTheDocument();
});

test("focus moves to 중단 when a turn starts and back to the input when it ends", async () => {
  const mentionRef = createRef<MentionInputHandle>();
  const p = base({ mentionRef });
  const { rerender } = render(<ChatPanel {...p} />);
  await userEvent.type(screen.getByRole("textbox"), "안녕{Enter}");
  expect(p.onSend).toHaveBeenCalledWith("안녕", { restore: true });
  rerender(<ChatPanel {...p} busy />);
  expect(screen.getByRole("button", { name: "중단" })).toHaveFocus();
  rerender(<ChatPanel {...p} busy={false} />);
  expect(screen.getByRole("textbox")).toHaveFocus();
});

test("focus is not stolen back when the user moved elsewhere during the turn", async () => {
  const mentionRef = createRef<MentionInputHandle>();
  const p = base({ mentionRef });
  const { rerender } = render(
    <>
      <button type="button">바깥</button>
      <ChatPanel {...p} />
    </>,
  );
  await userEvent.type(screen.getByRole("textbox"), "안녕{Enter}");
  rerender(
    <>
      <button type="button">바깥</button>
      <ChatPanel {...p} busy />
    </>,
  );
  act(() => screen.getByRole("button", { name: "바깥" }).focus());
  rerender(
    <>
      <button type="button">바깥</button>
      <ChatPanel {...p} busy={false} />
    </>,
  );
  expect(screen.getByRole("button", { name: "바깥" })).toHaveFocus();
});

test("card is not live; only step changes are announced", () => {
  const { rerender } = render(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 1 })] })} />);
  const list = screen.getByRole("list", { name: "진행 단계" });
  expect(list.closest("[aria-live]")).toHaveAttribute("aria-live", "off");
  const status = screen.getByRole("status");
  expect(status).toHaveTextContent(/^그리는 중$/);
  rerender(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 7 })] })} />);
  expect(status).toHaveTextContent(/^그리는 중$/);
  rerender(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "checking", changes: 7 })] })} />);
  expect(status).toHaveTextContent(/^위험 요소 점검$/);
  rerender(<ChatPanel {...base({ lines: [card({ mode: "build", step: "checking", changes: 7, end: "done", nodes: 3, edges: 2 })] })} />);
  expect(status).toHaveTextContent(/^완료$/);
});

const GREETING = "안녕하세요, InfraSketch예요. 운영 중인 시스템이든 새로 만들 서비스든 말씀해 주시면 인프라 구성도를 바로 그려 드릴게요.";
const EXAMPLES = ["결제와 카카오 로그인이 붙는 쇼핑몰", "사내 IDC에 WEB-WAS-DB 이중화", "AWS EKS 위 MSA와 Kafka", "하루 10만 명이 쓰는 예약 서비스"];

const PATHS = ["운영 중인 시스템 정리하기", "새로 설계하기", "샘플 구성도 보기"];
const RUN_ITEMS = ["지금 있는 서버와 역할 (예: WEB 2대, WAS 3대, DB 이중화)", "망 구분 (인터넷망·업무망·DMZ)", "붙어 있는 외부·연계 시스템 (결제, 문자, 다른 기관)", "알고 있는 불편이나 장애 (예: 야간 배치 때 느려짐)"];
const RUN_EXAMPLES = ["사내 IDC에서 WEB 2대, WAS 3대, Oracle DB 이중화로 운영 중이에요", "인터넷망과 업무망이 나뉘어 있고 망연계로 파일을 넘겨요", "AWS에 EC2 4대와 RDS 하나로 돌고 있어요. 한 대만 멈춰도 서는 곳을 짚어 주세요"];

test("empty diagram greets with four starting paths, nothing expanded", () => {
  render(<ChatPanel {...base({ emptyDiagram: true, onShowSamples: vi.fn() })} />);
  const g = screen.getByRole("group", { name: "InfraSketch 메시지" });
  expect(within(g).getByText(GREETING)).toBeInTheDocument();
  for (const p of PATHS) expect(within(g).getByRole("button", { name: p })).toBeInTheDocument();
  expect(within(g).getByRole("link", { name: "학습 모드로 배우기" })).toHaveAttribute("href", "/learn");
  expect(within(g).getByRole("button", { name: "운영 중인 시스템 정리하기" })).toHaveAttribute("aria-expanded", "false");
  expect(within(g).queryByText("이렇게 말하면 더 정확해요")).not.toBeInTheDocument();
});

test("each path expands its own guide and examples; the other closes", async () => {
  render(<ChatPanel {...base({ emptyDiagram: true })} />);
  const g = screen.getByRole("group", { name: "InfraSketch 메시지" });
  await userEvent.click(within(g).getByRole("button", { name: "운영 중인 시스템 정리하기" }));
  for (const t of RUN_ITEMS) expect(within(g).getByText(t)).toBeInTheDocument();
  for (const e of RUN_EXAMPLES) expect(within(g).getByRole("button", { name: e })).toBeInTheDocument();
  await userEvent.click(within(g).getByRole("button", { name: "새로 설계하기" }));
  expect(within(g).getByRole("button", { name: "새로 설계하기" })).toHaveAttribute("aria-expanded", "true");
  expect(within(g).getByRole("button", { name: "운영 중인 시스템 정리하기" })).toHaveAttribute("aria-expanded", "false");
  for (const e of EXAMPLES) expect(within(g).getByRole("button", { name: e })).toBeInTheDocument();
  expect(within(g).queryByText(RUN_ITEMS[0]!)).not.toBeInTheDocument();
});

test("샘플 구성도 보기 calls onShowSamples; no handler, no button; blocked disables the buttons but not the learn link", async () => {
  const onShowSamples = vi.fn();
  const { rerender } = render(<ChatPanel {...base({ emptyDiagram: true, onShowSamples })} />);
  await userEvent.click(screen.getByRole("button", { name: "샘플 구성도 보기" }));
  expect(onShowSamples).toHaveBeenCalledTimes(1);
  rerender(<ChatPanel {...base({ emptyDiagram: true })} />);
  expect(screen.queryByRole("button", { name: "샘플 구성도 보기" })).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ emptyDiagram: true, onShowSamples, busy: true })} />);
  expect(screen.getByRole("button", { name: "운영 중인 시스템 정리하기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "새로 설계하기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "샘플 구성도 보기" })).toBeDisabled();
  expect(screen.getByRole("link", { name: "학습 모드로 배우기" })).toBeInTheDocument();
});

test("chip fills the input without sending", async () => {
  const p = base({ emptyDiagram: true, mentionRef: createRef<MentionInputHandle>() });
  render(<ChatPanel {...p} />);
  await userEvent.click(screen.getByRole("button", { name: "새로 설계하기" }));
  await userEvent.click(screen.getByRole("button", { name: EXAMPLES[2]! }));
  const box = screen.getByRole("textbox");
  expect(box).toHaveValue(EXAMPLES[2]);
  expect(box).toHaveFocus();
  expect(p.onSend).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "보내기" })).toBeEnabled();
});

test("greeting disappears after the first message and when the diagram has nodes", () => {
  const line: ChatLine = { id: "1", kind: "user", text: "쇼핑몰" };
  const { rerender } = render(<ChatPanel {...base({ emptyDiagram: true })} />);
  expect(screen.getByText(GREETING)).toBeInTheDocument();
  rerender(<ChatPanel {...base({ emptyDiagram: true, lines: [line] })} />);
  expect(screen.queryByText(GREETING)).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ emptyDiagram: false })} />);
  expect(screen.queryByText(GREETING)).not.toBeInTheDocument();
  rerender(<ChatPanel {...base()} />);
  expect(screen.queryByText(GREETING)).not.toBeInTheDocument();
});

const ASK = { nodeId: "n1", nodeLabel: "API 서버" };
const askSession = { id: "s1", kind: "node" as const, nodeId: "n1", nodeLabel: "API 서버", title: "왜 두 대예요?", updatedAt: "2026-11-01T00:00:00.000Z" };
const picker = (active: string, onSelect: (key: string) => void = vi.fn()) => ({ sessions: [askSession], active, labelOf: (id: string) => (id === "n1" ? "API 서버" : null), onSelect });

test("ask session hides progress card and chips", () => {
  render(
    <ChatPanel
      {...base({
        ask: ASK,
        picker: picker("s1"),
        emptyDiagram: true,
        lines: [
          { id: "u", kind: "user", text: "왜 두 대예요?" },
          card({ mode: "build", step: "checking", changes: 0, end: "aborted" }),
          { id: "a", kind: "assistant", text: "이중화 때문이에요.", ...T },
          { id: "s", kind: "summary", text: "중단됨 · 바꾼 곳이 없어요", ...T },
          { id: "w", kind: "warning", text: "주의 1", ...T },
        ],
      })}
    />,
  );
  const ai = screen.getByRole("group", { name: "InfraSketch 메시지" });
  expect(within(ai).getByText("14:07")).toBeInTheDocument();
  expect(within(ai).getByText("이중화 때문이에요.")).toBeInTheDocument();
  expect(screen.queryByText("중단됨")).not.toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "이번 차례 결과" })).not.toBeInTheDocument();
  expect(screen.queryByText(GREETING)).not.toBeInTheDocument();
  expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "이 노드에 대해 더 물어보기");
  expect(screen.getByRole("button", { name: "API 서버 · 왜 두 대예요?" })).toBeInTheDocument();
});

test("sending is blocked in every session while a turn runs", () => {
  const { rerender } = render(<ChatPanel {...base({ elsewhereBusy: true, picker: picker("main") })} />);
  expect(screen.getByText("다른 대화가 답하는 중이에요.")).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toBeDisabled();
  expect(screen.queryByRole("button", { name: "중단" })).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ elsewhereBusy: true, ask: ASK, picker: picker("s1") })} />);
  expect(screen.getByText("다른 대화가 답하는 중이에요.")).toBeInTheDocument();
  expect(screen.getByRole("textbox")).toBeDisabled();
  expect(screen.getByRole("button", { name: "보내기" })).toBeDisabled();
  // 세션 전환은 막지 않는다.
  expect(screen.getByRole("button", { name: "API 서버 · 왜 두 대예요?" })).toBeEnabled();
});

test("gone node session shows notice instead of input", () => {
  render(<ChatPanel {...base({ ask: { nodeId: "n1", nodeLabel: null }, picker: picker("s1"), lines: [{ id: "h", kind: "handoff", text: "이중화해 줘", ...T }] })} />);
  expect(screen.getByText(NODE_GONE_MESSAGE)).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "보내기" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "구성도 대화로 보내기" })).toBeDisabled();
});

test("handoff button fills the main input with mention and text", async () => {
  const mentionRef = createRef<MentionInputHandle>();
  const onSend = vi.fn();
  const lines: ChatLine[] = [
    { id: "u", kind: "user", text: "이중화해 줘" },
    { id: "p", kind: "progress", text: "구성을 바꾸려면 구성도 대화에서 말해 주세요.", ...T },
    { id: "h", kind: "handoff", text: "이중화해 줘", ...T },
  ];
  function Harness() {
    const [active, setActive] = useState("s1");
    return <ChatPanel {...base({ mentionRef, onSend, lines: active === "main" ? [] : lines, picker: picker(active, setActive), ...(active === "main" ? {} : { ask: ASK }) })} />;
  }
  render(<Harness />);
  await userEvent.click(screen.getByRole("button", { name: "구성도 대화로 보내기" }));
  // 노드 질문 세션에서 넘기면 기본 대화로 간다.
  expect(screen.getByRole("button", { name: "기본 대화" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "API 서버 참조 제거" })).toBeInTheDocument();
  const box = screen.getByRole("textbox");
  expect(box).toHaveValue("이중화해 줘");
  expect(box).toHaveAttribute("placeholder", expect.stringContaining("만들고 싶은 서비스"));
  expect(onSend).not.toHaveBeenCalled();
});

test("an empty diagram chat session shows its hint instead of the greeting on a non-empty diagram", () => {
  const HINT = "새 대화예요.";
  const { rerender } = render(<ChatPanel {...base({ emptyHint: HINT })} />);
  expect(screen.getByText(HINT)).toBeInTheDocument();
  rerender(<ChatPanel {...base({ emptyHint: HINT, lines: [{ id: "u", kind: "user", text: "hi" }] })} />);
  expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ emptyHint: HINT, emptyDiagram: true })} />);
  expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  expect(screen.getByText(GREETING)).toBeInTheDocument();
});

test("continuing a cut-off drawing shows which request it is on", () => {
  const { rerender } = render(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 120, part: { n: 2, of: 3 } })] })} />);
  expect(steps()[1]).toHaveTextContent("이어서 그리는 중 (2/3) · 변경 120개");
  expect(screen.getByRole("status")).toHaveTextContent(/^이어서 그리는 중 \(2\/3\)$/);
  rerender(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 200, part: { n: 3, of: 3 } })] })} />);
  expect(steps()[1]).toHaveTextContent("이어서 그리는 중 (3/3) · 변경 200개");
});

test("retrying a structure change that changed nothing shows 다시 그리는 중", () => {
  render(<ChatPanel {...base({ busy: true, lines: [card({ mode: "build", step: "drawing", changes: 0, retry: true })] })} />);
  expect(steps()[1]).toHaveTextContent("다시 그리는 중 · 변경 0개");
  expect(screen.getByRole("status")).toHaveTextContent(/^다시 그리는 중$/);
});

test("handoff goes to the given diagram chat (the last one used)", async () => {
  const onSelect = vi.fn();
  render(
    <ChatPanel
      {...base({
        ask: ASK,
        picker: picker("s1", onSelect),
        handoffTo: "c9",
        lines: [{ id: "h", kind: "handoff", text: "이중화해 줘", ...T }],
      })}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "구성도 대화로 보내기" }));
  expect(onSelect).toHaveBeenCalledWith("c9");
});

test("a diagram with no conversation yet offers edit examples instead of a blank log", async () => {
  const ref = createRef<MentionInputHandle>();
  render(<ChatPanel {...base({ emptyDiagram: false, mentionRef: ref })} />);
  expect(screen.getByText("구성도가 준비돼 있어요. 바꾸고 싶은 점을 말해 주세요.")).toBeInTheDocument();
  const list = screen.getByRole("list", { name: "바꿔 볼 예시" });
  const chips = within(list).getAllByRole("button");
  expect(chips.length).toBeGreaterThanOrEqual(3);
  await userEvent.click(chips[0]!);
  expect(screen.getByRole("textbox")).toHaveValue(chips[0]!.textContent);
});

test("the edit examples stay away when a new-chat hint, the node-question view or lines are shown", () => {
  const { rerender } = render(<ChatPanel {...base({ emptyDiagram: false, emptyHint: "새 대화예요." })} />);
  expect(screen.queryByRole("list", { name: "바꿔 볼 예시" })).toBeNull();
  rerender(<ChatPanel {...base({ emptyDiagram: false, lines: [{ id: "u", kind: "user", text: "안녕" }] })} />);
  expect(screen.queryByRole("list", { name: "바꿔 볼 예시" })).toBeNull();
});

test("an undone turn's summary is dimmed and tagged 되돌림, without compare/undo buttons", () => {
  const lines: ChatLine[] = [{ id: "s", kind: "summary", text: "노드 16 · 연결 20 · 3곳 바뀌었어요", version: 3, changed: 3, ...T }];
  const turnActions = { latest: 3, onCompare: vi.fn(), onUndo: vi.fn() };
  const { rerender } = render(<ChatPanel {...base({ lines, turnActions })} />);
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeInTheDocument();
  rerender(<ChatPanel {...base({ lines, turnActions: { ...turnActions, latest: 4 }, undone: new Set([3]) })} />);
  const chip = document.querySelector('[data-undone]')!;
  expect(chip).toHaveTextContent("노드 16 · 연결 20 · 3곳 바뀌었어요 · 되돌림");
  expect(screen.queryByRole("button", { name: "되돌리기" })).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "바뀐 곳 보기" })).not.toBeInTheDocument();
});

test("a disabled reason can offer the way back to the current version", async () => {
  const run = vi.fn();
  render(<ChatPanel {...base({ disabledReason: "이전 버전을 보는 중에는 대화할 수 없어요.", disabledAction: { label: "현재로 돌아가기", run } })} />);
  expect(screen.getByText("이전 버전을 보는 중에는 대화할 수 없어요.")).toBeInTheDocument();
  const back = screen.getByRole("button", { name: "현재로 돌아가기" });
  expect(back).toBeEnabled();
  const user = userEvent.setup();
  while (document.activeElement !== back) await user.tab();
  await user.keyboard("{Enter}");
  expect(run).toHaveBeenCalledTimes(1);
});

test("the compared turn turns 바뀐 곳 보기 into 비교 끝내기", async () => {
  const lines: ChatLine[] = [{ id: "s", kind: "summary", text: "노드 3 · 연결 2 · 7곳 바뀌었어요", version: 3, changed: 7, ...T }];
  const onEndCompare = vi.fn();
  // 비교 중이면 대화가 잠겨 disabled 지만, 비교를 끝내는 단추는 눌린다.
  render(<ChatPanel {...base({ lines, turnActions: { latest: 3, disabled: true, comparing: 2, onCompare: vi.fn(), onUndo: vi.fn(), onEndCompare } })} />);
  expect(screen.queryByRole("button", { name: "바뀐 곳 보기" })).not.toBeInTheDocument();
  const end = screen.getByRole("button", { name: "비교 끝내기" });
  expect(end).toBeEnabled();
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeDisabled();
  await userEvent.click(end);
  expect(onEndCompare).toHaveBeenCalledTimes(1);
});

test("comparing another version keeps 바뀐 곳 보기 for this turn", () => {
  const lines: ChatLine[] = [{ id: "s", kind: "summary", text: "7곳 바뀌었어요", version: 3, changed: 7, ...T }];
  render(<ChatPanel {...base({ lines, turnActions: { latest: 3, disabled: true, comparing: 1, onCompare: vi.fn(), onUndo: vi.fn(), onEndCompare: vi.fn() } })} />);
  expect(screen.getByRole("button", { name: "바뀐 곳 보기" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: "비교 끝내기" })).not.toBeInTheDocument();
});

test("learning: other sessions are read-only with a way back to the default chat", async () => {
  const view = { guideId: "shop", title: "대형 쇼핑몰", stage: "infra" as const, stageTitle: "시스템 구성", env: "onprem" as const, envChoices: ["onprem" as const, "cloud" as const], step: 0, total: 12, status: "active" as const, current: { goal: "입구 만들기", example: "방화벽 넣어 줘" } };
  const guide = (status: "active" | "done") => ({ view: { ...view, status }, onQuit: vi.fn(async () => undefined) });
  const REASON = "학습 대화는 기본 대화에서만 해요";
  const onSelect = vi.fn();
  const { rerender } = render(<ChatPanel {...base({ picker: picker("s1", onSelect), guide: guide("active") })} />);
  expect(screen.getByText(REASON)).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "학습 단계" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "기본 대화로" }));
  expect(onSelect).toHaveBeenCalledWith("main");
  // 기본 대화는 그대로: 카드가 보이고 입력할 수 있다.
  rerender(<ChatPanel {...base({ picker: picker("main", onSelect), guide: guide("active") })} />);
  expect(screen.queryByText(REASON)).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "학습 단계" })).toBeInTheDocument();
  // 학습이 아니면 어느 세션이든 입력할 수 있다.
  rerender(<ChatPanel {...base({ picker: picker("s1", onSelect), guide: guide("done") })} />);
  expect(screen.queryByText(REASON)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "기본 대화로" })).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ picker: picker("s1", onSelect) })} />);
  expect(screen.queryByText(REASON)).not.toBeInTheDocument();
});

test("learning: 노드 질문 세션은 학습 중에도 잠기지 않고, 일반 다른 대화는 입력까지 막힌다", () => {
  const view = { guideId: "shop", title: "대형 쇼핑몰", stage: "infra" as const, stageTitle: "시스템 구성", env: "onprem" as const, envChoices: ["onprem" as const, "cloud" as const], step: 0, total: 12, status: "active" as const, current: { goal: "입구 만들기", example: "방화벽 넣어 줘" } };
  const guide = (status: "active" | "quit") => ({ view: { ...view, status }, onQuit: vi.fn(async () => undefined) });
  const REASON = "학습 대화는 기본 대화에서만 해요";
  const { rerender } = render(<ChatPanel {...base({ ask: ASK, picker: picker("n1"), guide: guide("active") })} />);
  expect(screen.queryByText(REASON)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "기본 대화로" })).not.toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "학습 단계" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-disabled", "true");
  expect(screen.getByRole("textbox")).toBeEnabled();
  rerender(<ChatPanel {...base({ picker: picker("s1"), guide: guide("active") })} />);
  expect(screen.getByText(REASON)).toBeInTheDocument();
  const box = screen.getByRole("textbox");
  expect(box.getAttribute("contenteditable") === "false" || box.hasAttribute("disabled") || box.getAttribute("aria-disabled") === "true").toBe(true);
  rerender(<ChatPanel {...base({ picker: picker("s1"), guide: guide("quit") })} />);
  expect(screen.queryByText(REASON)).not.toBeInTheDocument();
});

test("ChatPanel hides new session while learning", () => {
  const view = { guideId: "shop", title: "대형 쇼핑몰", stage: "infra" as const, stageTitle: "시스템 구성", env: "onprem" as const, envChoices: ["onprem" as const, "cloud" as const], step: 0, total: 12, status: "active" as const, current: { goal: "입구 만들기", example: "방화벽 넣어 줘" } };
  const onNew = vi.fn();
  const guide = (status: "active" | "done" | "quit") => ({ view: { ...view, status }, onQuit: vi.fn(async () => undefined) });
  const { rerender } = render(<ChatPanel {...base({ picker: { ...picker("main"), onNew }, guide: guide("active") })} />);
  expect(screen.queryByRole("button", { name: "새 대화" })).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "학습 단계" })).toBeInTheDocument();
  // 세션 고르기 자체는 남는다(노드 질문 세션으로 갈 수 있다).
  expect(screen.getByRole("button", { name: /기본 대화/ })).toBeInTheDocument();
  rerender(<ChatPanel {...base({ picker: { ...picker("main"), onNew }, guide: guide("done") })} />);
  expect(screen.getByRole("button", { name: "새 대화" })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "학습 단계" })).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ picker: { ...picker("main"), onNew } })} />);
  expect(screen.getByRole("button", { name: "새 대화" })).toBeInTheDocument();
  // 노드 질문 세션에서는 학습 카드를 보이지 않는다.
  rerender(<ChatPanel {...base({ ask: ASK, picker: { ...picker("s1"), onNew }, guide: guide("active") })} />);
  expect(screen.queryByRole("region", { name: "학습 단계" })).not.toBeInTheDocument();
});

test("글 단계 완료 판이 둘이면 끝난 학습에서도 가장 나중 판에만 「처음부터 다시」가 있다", () => {
  const view = { guideId: "shop", title: "대형 쇼핑몰", stage: "sequence" as const, stageTitle: "주고받는 순서", env: null, envChoices: [], step: 3, total: 3, status: "done" as const, current: null };
  const done = (id: string, outro: string): ChatLine => ({ id, kind: "guide", text: "", guide: { kind: "done", outro }, ...T });
  const lines: ChatLine[] = [done("a-guide", "첫 번째 맺음"), { ...done("b-guide", "두 번째 맺음"), turn: "t2" }];
  const guide = (status: "active" | "done") => ({ view: { ...view, status }, onQuit: vi.fn(async () => undefined), onRestart: vi.fn(async () => undefined) });
  const { rerender } = render(<ChatPanel {...base({ lines, guide: guide("active") })} />);
  expect(screen.queryByRole("button", { name: "처음부터 다시" })).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ lines, guide: guide("done") })} />);
  expect(screen.getAllByRole("button", { name: "처음부터 다시" })).toHaveLength(1);
  expect(screen.getByText("첫 번째 맺음")).toBeInTheDocument();
  expect(screen.getByText("두 번째 맺음")).toBeInTheDocument();
});
