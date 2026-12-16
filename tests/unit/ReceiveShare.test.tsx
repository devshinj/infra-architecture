import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({ receiveShareAction: vi.fn() }));
vi.mock("@/app/(app)/share/[token]/actions", () => actions);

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

beforeEach(() => actions.receiveShareAction.mockReset());
afterEach(cleanup);

test("요약 문구: 인프라는 노드·연결·흐름, 글은 줄 수", () => {
  expect(summaryText("infra", { nodes: 3, edges: 2, flows: 1, lines: 0 })).toBe("노드 3 · 연결 2 · 흐름 1");
  expect(summaryText("sequence", { nodes: 0, edges: 0, flows: 0, lines: 12 })).toBe("12줄");
  expect(expiresText(new Date("2026-12-23T12:00:00.000Z"))).toBe("12월 23일까지 받을 수 있어요");
});

test("요약을 보여 주고 기본 선택은 「받은 구성도」", () => {
  render(<ReceiveShare {...base} />);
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
  actions.receiveShareAction.mockResolvedValue({ ok: true });
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(actions.receiveShareAction).toHaveBeenCalledWith(base.token, { kind: "received" }));
});

test("다른 프로젝트를 고르면 그 id 로 부른다", async () => {
  actions.receiveShareAction.mockResolvedValue({ ok: true });
  render(<ReceiveShare {...base} />);
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "p2" } });
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  await waitFor(() => expect(actions.receiveShareAction).toHaveBeenCalledWith(base.token, { kind: "project", projectId: "p2" }));
});

test("오류 문구를 보이고 다시 누를 수 있다", async () => {
  actions.receiveShareAction.mockResolvedValue({ ok: false, error: "만료됐거나 멈춘 링크예요. 보낸 사람에게 새 링크를 부탁해 주세요" });
  render(<ReceiveShare {...base} />);
  fireEvent.click(screen.getByRole("button", { name: "받기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("만료됐거나 멈춘 링크예요");
  expect(screen.getByRole("button", { name: "받기" })).toBeEnabled();
});
