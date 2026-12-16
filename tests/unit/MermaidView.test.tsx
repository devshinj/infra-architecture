import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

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

describe("다시 맞춤(fitKey)", () => {
  // jsdom 은 크기가 0 이라 맞춤이 배율 1 로 떨어진다: 그림 칸 크기를 준다(여백 24 를 빼면 500×250).
  const sized = (w: number, h: number) => `<svg viewBox="0 0 ${w} ${h}"><text>${w}</text></svg>`;
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(548);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(298);
  });
  afterEach(() => vi.restoreAllMocks());
  const scale = () => Number(screen.getByTestId("mermaid-stage").getAttribute("data-scale"));
  const drawn = (w: number) => waitFor(() => expect(screen.getByTestId("mermaid-stage").querySelector("text")?.textContent).toBe(String(w)));

  test("fitKey 가 바뀐 뒤 새 글이 그려지면 다시 맞춘다", async () => {
    renderMermaid.mockResolvedValueOnce({ svg: sized(1000, 500) }).mockResolvedValueOnce({ svg: sized(2000, 1000) });
    const { rerender } = render(<MermaidView text="a" fitKey={0} />);
    await drawn(1000);
    expect(scale()).toBe(0.5);
    rerender(<MermaidView text="b" fitKey={1} />);
    await drawn(2000);
    expect(scale()).toBe(0.25);
  });

  test("fitKey 가 그대로면 글이 바뀌어도 보던 배율을 둔다", async () => {
    renderMermaid.mockResolvedValueOnce({ svg: sized(1000, 500) }).mockResolvedValueOnce({ svg: sized(2000, 1000) });
    const { rerender } = render(<MermaidView text="a" fitKey={0} />);
    await drawn(1000);
    rerender(<MermaidView text="b" fitKey={0} />);
    await drawn(2000);
    expect(scale()).toBe(0.5);
  });

  test("사용자가 확대한 뒤에는 fitKey 가 바뀌어도 맞추지 않고, 맞춤을 누르면 다시 맞춘다", async () => {
    renderMermaid
      .mockResolvedValueOnce({ svg: sized(1000, 500) })
      .mockResolvedValueOnce({ svg: sized(2000, 1000) })
      .mockResolvedValueOnce({ svg: sized(1000, 500) });
    const { rerender } = render(<MermaidView text="a" fitKey={0} />);
    await drawn(1000);
    fireEvent.click(screen.getByRole("button", { name: "확대" }));
    const zoomed = scale();
    rerender(<MermaidView text="b" fitKey={1} />);
    await drawn(2000);
    expect(scale()).toBe(zoomed);
    fireEvent.click(screen.getByRole("button", { name: "맞춤" }));
    expect(scale()).toBe(0.25);
    // 맞춤을 누른 뒤에는 다시 따라간다.
    rerender(<MermaidView text="c" fitKey={2} />);
    await drawn(1000);
    expect(scale()).toBe(0.5);
  });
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
