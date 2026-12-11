import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const renderMermaid = vi.fn();
vi.mock("@/ui/textDiagram/mermaidClient", () => ({ renderMermaid: (...a: unknown[]) => renderMermaid(...a) }));

import { MermaidView } from "@/ui/textDiagram/MermaidView";

const svgOf = (s: string) => `<svg viewBox="0 0 100 50"><text>${s}</text></svg>`;

beforeEach(() => renderMermaid.mockReset());
afterEach(cleanup);

test("빈 글이면 children(빈 상태)을 그리고 mermaid 를 부르지 않는다", () => {
  render(<MermaidView text=""><p>비어 있어요</p></MermaidView>);
  expect(screen.getByText("비어 있어요")).toBeInTheDocument();
  expect(renderMermaid).not.toHaveBeenCalled();
});

test("글이 있으면 svg 를 붙이고 onSvg 로 알리며, 단추에 이름이 있다", async () => {
  renderMermaid.mockResolvedValue({ svg: svgOf("A") });
  const onSvg = vi.fn();
  render(<MermaidView text="flowchart TD\nA-->B" onSvg={onSvg} />);
  await waitFor(() => expect(screen.getByTestId("mermaid-stage").querySelector("text")?.textContent).toBe("A"));
  expect(onSvg).toHaveBeenLastCalledWith(svgOf("A"));
  expect(screen.getByRole("button", { name: "맞춤" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "확대" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "축소" })).toBeInTheDocument();
});

test("그리기가 실패하면 앞 그림이 남는다", async () => {
  renderMermaid.mockResolvedValueOnce({ svg: svgOf("A") });
  const { rerender } = render(<MermaidView text="one" />);
  await waitFor(() => expect(screen.getByTestId("mermaid-stage").querySelector("text")).not.toBeNull());
  renderMermaid.mockRejectedValueOnce(new Error("boom"));
  rerender(<MermaidView text="two" />);
  await waitFor(() => expect(renderMermaid).toHaveBeenCalledTimes(2));
  await act(async () => {});
  expect(screen.getByTestId("mermaid-stage").querySelector("text")?.textContent).toBe("A");
});

test("늦게 끝난 옛 그리기가 새 그림을 덮지 않는다", async () => {
  let resolveOld!: (v: { svg: string }) => void;
  renderMermaid.mockImplementationOnce(() => new Promise((r) => (resolveOld = r)));
  renderMermaid.mockResolvedValueOnce({ svg: svgOf("NEW") });
  const { rerender } = render(<MermaidView text="old" />);
  rerender(<MermaidView text="new" />);
  await waitFor(() => expect(screen.getByTestId("mermaid-stage").querySelector("text")?.textContent).toBe("NEW"));
  await act(async () => resolveOld({ svg: svgOf("OLD") }));
  expect(screen.getByTestId("mermaid-stage").querySelector("text")?.textContent).toBe("NEW");
});

test("글이 비면 onSvg(null) 로 알리고 빈 상태로 돌아간다", async () => {
  renderMermaid.mockResolvedValue({ svg: svgOf("A") });
  const onSvg = vi.fn();
  const { rerender } = render(<MermaidView text="x" onSvg={onSvg}><p>빈</p></MermaidView>);
  await waitFor(() => expect(onSvg).toHaveBeenCalledWith(svgOf("A")));
  rerender(<MermaidView text="" onSvg={onSvg}><p>빈</p></MermaidView>);
  expect(onSvg).toHaveBeenLastCalledWith(null);
  expect(screen.getByText("빈")).toBeInTheDocument();
});

test("확대·축소 단추가 배율을 0.2~4 안에서 바꾼다", async () => {
  renderMermaid.mockResolvedValue({ svg: svgOf("A") });
  render(<MermaidView text="x" />);
  await waitFor(() => expect(screen.getByTestId("mermaid-stage")).toBeInTheDocument());
  const scale = () => Number(screen.getByTestId("mermaid-stage").getAttribute("data-scale"));
  const before = scale();
  fireEvent.click(screen.getByRole("button", { name: "확대" }));
  expect(scale()).toBeGreaterThan(before);
  for (let i = 0; i < 40; i++) fireEvent.click(screen.getByRole("button", { name: "확대" }));
  expect(scale()).toBeLessThanOrEqual(4);
  for (let i = 0; i < 80; i++) fireEvent.click(screen.getByRole("button", { name: "축소" }));
  expect(scale()).toBeGreaterThanOrEqual(0.2);
});
