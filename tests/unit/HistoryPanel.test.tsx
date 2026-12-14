import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

import { HistoryPanel } from "@/ui/HistoryPanel";

afterEach(cleanup);

const versions = [
  { number: 2, source: "ai" as const, status: "aborted" as const, restoredFrom: null, createdAt: new Date() },
  { number: 1, source: "import" as const, status: "complete" as const, restoredFrom: null, createdAt: new Date() },
];
const mk = () => ({ onView: vi.fn(), onRestore: vi.fn(), onCompare: vi.fn() });

test("HistoryPanel labels sources and aborted status", () => {
  render(<HistoryPanel versions={versions} {...mk()} />);
  expect(screen.getByText("중단됨")).toBeInTheDocument();
  expect(screen.getByText("가져오기")).toBeInTheDocument();
  expect(screen.getByText("AI")).toBeInTheDocument();
});

test("selecting a version reveals view / restore / compare actions", async () => {
  const h = mk();
  render(<HistoryPanel versions={versions} {...h} />);
  expect(screen.queryByRole("button", { name: "이 버전 보기" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: /v1/ }));
  await userEvent.click(screen.getByRole("button", { name: "이 버전 보기" }));
  await userEvent.click(screen.getByRole("button", { name: "이 버전으로 되돌리기" }));
  await userEvent.click(screen.getByRole("button", { name: "현재와 비교" }));
  expect(h.onView).toHaveBeenCalledWith(1);
  expect(h.onRestore).toHaveBeenCalledWith(1);
  expect(h.onCompare).toHaveBeenCalledWith(1);
});

test("disabled prop disables view, restore and compare", async () => {
  render(<HistoryPanel versions={versions} {...mk()} disabled />);
  await userEvent.click(screen.getByText("가져오기"));
  expect(screen.getByRole("button", { name: "이 버전 보기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "이 버전으로 되돌리기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "현재와 비교" })).toBeDisabled();
});

test("MCP 로 만든 버전은 'MCP로' 와 요약을 보여준다", () => {
  const rows = [{ number: 4, source: "mcp" as const, via: "mcp" as const, summary: "Redis 추가", status: "complete" as const, restoredFrom: null, createdAt: new Date() }];
  render(<HistoryPanel versions={rows} {...mk()} />);
  expect(screen.getByText("MCP로")).toBeInTheDocument();
  expect(screen.getByText("Redis 추가")).toBeInTheDocument();
});

test("MCP로 되돌린 버전은 '되돌리기 · MCP로' 와 원본 번호를 보여준다", () => {
  const rows = [{ number: 5, source: "restore" as const, via: "mcp" as const, summary: null, status: "complete" as const, restoredFrom: 3, createdAt: new Date() }];
  render(<HistoryPanel versions={rows} {...mk()} />);
  expect(screen.getByText("되돌리기 · MCP로")).toBeInTheDocument();
  expect(screen.getByText("v3에서")).toBeInTheDocument();
});

test("the latest version is marked 지금, times are relative with the full stamp kept for hover", () => {
  const now = Date.now();
  const rows = [
    { number: 3, source: "ai" as const, status: "complete" as const, restoredFrom: null, createdAt: new Date(now - 30_000) },
    { number: 2, source: "ai" as const, status: "complete" as const, restoredFrom: null, createdAt: new Date(now - 5 * 60_000) },
    { number: 1, source: "import" as const, status: "complete" as const, restoredFrom: null, createdAt: new Date(now - 3 * 86_400_000) },
  ];
  render(<HistoryPanel versions={rows} {...mk()} />);
  const [v3, v2, v1] = screen.getAllByRole("listitem");
  expect(within(v3!).getByText("지금")).toBeInTheDocument();
  expect(within(v2!).queryByText("지금")).toBeNull();
  expect(within(v3!).getByText("방금")).toBeInTheDocument();
  expect(within(v2!).getByText("5분 전")).toBeInTheDocument();
  expect(within(v1!).getByText("3일 전")).toBeInTheDocument();
  const t = within(v2!).getByText("5분 전");
  expect(t.tagName).toBe("TIME");
  expect(t).toHaveAttribute("title", new Date(now - 5 * 60_000).toLocaleString("ko-KR"));
});

test("undoneVersions: a version is undone when the last restore after it went back before it", async () => {
  const { undoneVersions } = await import("@/ui/HistoryPanel");
  const row = (number: number, source: "ai" | "restore" | "import", restoredFrom: number | null = null) => ({ number, source, status: "complete" as const, restoredFrom, createdAt: new Date() });
  // v2 AI → v3 되돌리기(v1) : v2 는 되돌려졌다.
  expect([...undoneVersions([row(1, "import"), row(2, "ai"), row(3, "restore", 1)])]).toEqual([2]);
  // 그 뒤 v4 에서 v2 로 다시 되돌리면 되살아난다.
  expect([...undoneVersions([row(1, "import"), row(2, "ai"), row(3, "restore", 1), row(4, "restore", 2)])]).toEqual([]);
  // 되돌리기 뒤에 만든 AI 버전(v4)은 상관없다. 이력에서 아주 앞(v1)으로 가면 그 사이 버전이 모두 되돌려진다.
  expect([...undoneVersions([row(1, "import"), row(2, "ai"), row(3, "ai"), row(4, "restore", 1), row(5, "ai")])].sort()).toEqual([2, 3]);
});

test("onCompare 없이 그리면 현재와 비교 단추가 없다", async () => {
  const { onView, onRestore } = mk();
  render(<HistoryPanel versions={versions} onView={onView} onRestore={onRestore} />);
  await userEvent.click(screen.getByRole("button", { name: /v1/ }));
  expect(screen.getByRole("button", { name: "이 버전 보기" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "현재와 비교" })).toBeNull();
});

test("직접 입력 라벨은 그대로다", () => {
  render(<HistoryPanel versions={[{ ...versions[1], source: "form" as const }]} {...mk()} />);
  expect(screen.getByText("직접 입력")).toBeInTheDocument();
});
