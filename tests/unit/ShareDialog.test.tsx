import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({
  createShareLinkAction: vi.fn(),
  listShareLinksAction: vi.fn(),
  revokeShareLinkAction: vi.fn(),
}));
vi.mock("@/app/(app)/share-actions", () => actions);

import { ShareDialog } from "@/ui/share/ShareDialog";

const link = (id: string, over: Partial<{ expiresAt: string; receivedCount: number }> = {}) => ({
  id,
  url: `https://x.test/share/${id}`,
  createdAt: "2026-12-16T00:00:00.000Z",
  expiresAt: "2026-12-23T12:00:00.000Z",
  receivedCount: 0,
  ...over,
});

const writeText = vi.fn();
beforeEach(() => {
  Object.values(actions).forEach((f) => f.mockReset());
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});
afterEach(cleanup);

test("열면 목록을 불러와 줄을 그린다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [link("a", { receivedCount: 2 })] });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  expect(screen.getByRole("dialog", { name: "공유 링크" })).toBeInTheDocument();
  expect(await screen.findByText("https://x.test/share/a")).toBeInTheDocument();
  expect(actions.listShareLinksAction).toHaveBeenCalledWith("d1");
  expect(screen.getByText(/12\/23까지 · 2명이 받았어요/)).toBeInTheDocument();
  expect(screen.getByText(/7일 동안 쓸 수 있어요/)).toBeInTheDocument();
});

test("받은 사람이 없으면 그렇게 적는다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [link("a")] });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  expect(await screen.findByText(/12\/23까지 · 아직 받은 사람이 없어요/)).toBeInTheDocument();
});

test("「새 링크 만들기」: 새 줄이 맨 위에 오고 알려 준다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [link("a")] });
  actions.createShareLinkAction.mockResolvedValue({ ok: true, link: link("b") });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  await screen.findByText("https://x.test/share/a");
  fireEvent.click(screen.getByRole("button", { name: "새 링크 만들기" }));
  expect(await screen.findByText("링크를 만들었어요")).toBeInTheDocument();
  expect(actions.createShareLinkAction).toHaveBeenCalledWith("d1");
  const urls = screen.getAllByTestId("share-url").map((e) => e.textContent);
  expect(urls).toEqual(["https://x.test/share/b", "https://x.test/share/a"]);
});

test("「복사」: 클립보드에 주소를 넣고 「복사했어요」", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [link("a")] });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  await screen.findByText("https://x.test/share/a");
  fireEvent.click(screen.getByRole("button", { name: "복사" }));
  expect(await screen.findByText("복사했어요")).toBeInTheDocument();
  expect(writeText).toHaveBeenCalledWith("https://x.test/share/a");
});

test("복사가 막히면 주소를 골라 둔다", async () => {
  writeText.mockRejectedValue(new Error("denied"));
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [link("a")] });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  await screen.findByText("https://x.test/share/a");
  fireEvent.click(screen.getByRole("button", { name: "복사" }));
  await waitFor(() => expect(screen.getByText(/직접 복사해 주세요/)).toBeInTheDocument());
  expect(screen.queryByText("복사했어요")).toBeNull();
});

test("「멈추기」: 액션 뒤에 줄이 사라진다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [link("a"), link("b")] });
  actions.revokeShareLinkAction.mockResolvedValue({ ok: true });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  await screen.findByText("https://x.test/share/a");
  fireEvent.click(screen.getAllByRole("button", { name: "멈추기" })[0]!);
  await waitFor(() => expect(screen.queryByText("https://x.test/share/a")).toBeNull());
  expect(actions.revokeShareLinkAction).toHaveBeenCalledWith("a");
  expect(screen.getByText("https://x.test/share/b")).toBeInTheDocument();
});

test("{ok:false,error} 면 그 문구를 보인다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [] });
  actions.createShareLinkAction.mockResolvedValue({ ok: false, error: "링크는 구성도마다 10개까지 만들 수 있어요" });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  await waitFor(() => expect(actions.listShareLinksAction).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "새 링크 만들기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("링크는 구성도마다 10개까지 만들 수 있어요");
});

test("Esc 와 「닫기」는 닫는다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [] });
  const onClose = vi.fn();
  render(<ShareDialog diagramId="d1" onClose={onClose} />);
  await waitFor(() => expect(actions.listShareLinksAction).toHaveBeenCalled());
  fireEvent.keyDown(document, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "닫기" }));
  expect(onClose).toHaveBeenCalledTimes(2);
});

test("대화상자는 안내문을 aria-describedby 로 가리킨다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [] });
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  const dlg = screen.getByRole("dialog", { name: "공유 링크" });
  const id = dlg.getAttribute("aria-describedby");
  expect(id).toBeTruthy();
  expect(document.getElementById(id!)).toHaveTextContent(/7일 동안 쓸 수 있어요/);
  await screen.findByText("아직 만든 링크가 없어요");
});

test("대화상자 밖 요소에 포커스가 가면 안쪽 첫 단추로 돌아온다", async () => {
  actions.listShareLinksAction.mockResolvedValue({ ok: true, links: [] });
  const outside = document.createElement("button");
  document.body.appendChild(outside);
  render(<ShareDialog diagramId="d1" onClose={vi.fn()} />);
  await screen.findByText("아직 만든 링크가 없어요");
  outside.focus();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "새 링크 만들기" }));
  outside.remove();
});
