import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

// vitest 는 모의 함수가 돌려준 Promise 의 거절을 따로 추적해 시험을 깨뜨린다.
// 거절을 흉내 내는 시험은 추적되지 않는 평범한 함수(`rejecting`)로 돌려준다.
const actions = vi.hoisted(() => {
  const state: { rejecting: (() => Promise<never>) | null } = { rejecting: null };
  const spy = vi.fn();
  return { spy, state, receiveShareAction: (...a: unknown[]) => (state.rejecting ? (spy(...a), state.rejecting()) : spy(...a)) };
});
vi.mock("@/app/(app)/share/[token]/actions", () => ({ receiveShareAction: actions.receiveShareAction }));
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { SHARE_MESSAGES } from "@/domain/share";
import { ReceiveShare } from "@/ui/share/ReceiveShare";
import { expiresText, summaryText } from "@/ui/share/receiveText";

const base = {
  token: "t".repeat(43),
  title: "쇼핑몰 (구성도)",
  sender: "alice",
  summary: "노드 2 · 연결 1 · 흐름 0",
  expires: "12월 23일까지 받을 수 있어요",
  projects: [
    { id: "p1", name: "내 프로젝트" },
    { id: "p2", name: "다른 프로젝트" },
  ],
  receivedExists: true,
};

beforeEach(() => {
  actions.spy.mockReset();
  router.refresh.mockReset();
  actions.state.rejecting = null;
});
afterEach(cleanup);

test("요약 문구: 인프라는 노드·연결·흐름, 글은 줄 수", () => {
  expect(summaryText("infra", { nodes: 3, edges: 2, flows: 1, lines: 0 })).toBe("노드 3 · 연결 2 · 흐름 1");
  expect(summaryText("sequence", { nodes: 0, edges: 0, flows: 0, lines: 12 })).toBe("12줄");
  expect(expiresText(new Date("2026-12-23T12:00:00.000Z"))).toBe("12월 23일까지 받을 수 있어요");
});

test("요약을 보여 주고 기본 선택은 「받은 구성도」", () => {
  render(<ReceiveShare {...base} />);
  expect(screen.getByRole("heading", { name: "구성도 받기" })).toBeInTheDocument();
  expect(screen.getByText("쇼핑몰 (구성도)")).toBeInTheDocument();
  expect(screen.getByText(/보낸 사람: alice/)).toBeInTheDocument();
  expect(screen.getByText("노드 2 · 연결 1 · 흐름 0")).toBeInTheDocument();
  expect(screen.getByText("12월 23일까지 받을 수 있어요")).toBeInTheDocument();
  const sel = screen.getByRole("combobox") as HTMLSelectElement;
  expect(sel.selectedOptions[0]).toHaveTextContent("받은 구성도");
  expect(sel.selectedOptions[0].textContent).not.toMatch(/새로 만들어요/);
  expect(Array.from(sel.options).map((o) => o.textContent)).toEqual(["받은 구성도", "내 프로젝트", "다른 프로젝트"]);
});

test("받은 구성도가 아직 없으면 꼬리를 붙인다", () => {
  render(<ReceiveShare {...base} receivedExists={false} />);
  expect(screen.getByRole("combobox").querySelector("option")).toHaveTextContent("받은 구성도 (새로 만들어요)");
});

test("받기: 기본은 received 로 부른다", async () => {
  actions.spy.mockResolvedValue({ ok: true });
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(actions.spy).toHaveBeenCalledWith(base.token, { kind: "received" }));
});

test("다른 프로젝트를 고르면 그 id 로 부른다", async () => {
  actions.spy.mockResolvedValue({ ok: true });
  render(<ReceiveShare {...base} />);
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "p2" } });
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(actions.spy).toHaveBeenCalledWith(base.token, { kind: "project", projectId: "p2" }));
});

test("오류 문구를 보이고 다시 누를 수 있다", async () => {
  actions.spy.mockResolvedValue({ ok: false, error: "만료됐거나 멈춘 링크예요. 보낸 사람에게 새 링크를 부탁해 주세요" });
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("만료됐거나 멈춘 링크예요");
  expect(screen.getByRole("button", { name: "받기" })).toBeEnabled();
});

test("받는 중에는 단추와 선택이 잠기고 한 번만 부른다", async () => {
  let finish!: (v: unknown) => void;
  actions.spy.mockReturnValue(new Promise((res) => (finish = res)));
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "받기" })).toBeDisabled());
  expect(screen.getByRole("combobox")).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(actions.spy).toHaveBeenCalledTimes(1);
  await act(async () => finish({ ok: false, error: "x" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "받기" })).toBeEnabled());
});

test("이동(redirect) 신호는 오류로 보이지 않고, 이동이 끝나기 전까지 잠겨 있다", async () => {
  const redirectErr = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/p/1/d/2;307;" });
  let fail!: () => void;
  actions.state.rejecting = () => new Promise<never>((_, rej) => void (fail = () => rej(redirectErr)));
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "받기" })).toBeDisabled());
  await act(async () => fail());
  expect(screen.queryByRole("alert")).toBeNull();
});

test("redirect 가 아닌 진짜 실패는 일반 오류 문구를 보인다", async () => {
  actions.state.rejecting = () => Promise.reject(new Error("boom"));
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("처리하지 못했어요");
  expect(screen.getByRole("button", { name: "받기" })).toBeEnabled();
});

test("프로젝트가 사라졌다는 결과는 문구를 보이고 목록을 새로고침한다", async () => {
  actions.spy.mockResolvedValue({ ok: false, error: SHARE_MESSAGES.projectGone, refresh: true });
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(SHARE_MESSAGES.projectGone);
  expect(router.refresh).toHaveBeenCalledTimes(1);
});

test("digest 가 붙은 일반 서버 오류도 일반 오류 문구를 보인다", async () => {
  actions.state.rejecting = () => Promise.reject(Object.assign(new Error("x"), { digest: "123" }));
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("처리하지 못했어요");
});

test("NEXT_REDIRECT digest 는 오류 문구 없이 무시한다", async () => {
  actions.state.rejecting = () => Promise.reject(Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/p/a/d/b;307;" }));
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(actions.spy).toHaveBeenCalled());
  await new Promise((r) => setTimeout(r, 20));
  expect(screen.queryByRole("alert")).toBeNull();
});

test("프로젝트가 사라진 뒤 목록에서 빠지면 선택이 「받은 구성도」로 돌아가 다시 받아도 지운 id 를 보내지 않는다", async () => {
  actions.spy.mockResolvedValueOnce({ ok: false, error: SHARE_MESSAGES.projectGone, refresh: true });
  const { rerender } = render(<ReceiveShare {...base} />);
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "p2" } });
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(SHARE_MESSAGES.projectGone);
  rerender(<ReceiveShare {...base} projects={[{ id: "p1", name: "내 프로젝트" }]} />);
  actions.spy.mockResolvedValueOnce({ ok: true });
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(actions.spy).toHaveBeenCalledTimes(2));
  expect(actions.spy).toHaveBeenLastCalledWith(base.token, { kind: "received" });
});
