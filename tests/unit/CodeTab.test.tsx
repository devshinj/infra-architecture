import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const checkMermaidClient = vi.fn();
vi.mock("@/ui/textDiagram/mermaidClient", () => ({ checkMermaidClient: (...a: unknown[]) => checkMermaidClient(...a) }));

import { CodeTab } from "@/ui/textDiagram/CodeTab";

/** 서버(src/server/diagramText.ts)의 409 문구. 화면은 서버가 준 error 글을 그대로 보인다. */
const STALE = "다른 곳에서 바뀌었어요. 바뀐 내용을 불러온 뒤 다시 고쳐 주세요.";
const SAVED = "sequenceDiagram\n  A->>B: 안녕";

function setup(extra: Partial<Parameters<typeof CodeTab>[0]> = {}) {
  const onPreview = vi.fn();
  const onSaved = vi.fn();
  const onDirty = vi.fn();
  const onLoadLatest = vi.fn();
  const props = { diagramId: "d1", kind: "sequence" as const, saved: SAVED, version: 1, readOnly: false, onPreview, onSaved, onDirty, onLoadLatest, ...extra };
  const r = render(<CodeTab {...props} />);
  const box = () => screen.getByRole("textbox", { name: "Mermaid 글" }) as HTMLTextAreaElement;
  return { ...r, props, onPreview, onSaved, onDirty, onLoadLatest, box };
}

const type = (el: HTMLTextAreaElement, value: string) => fireEvent.change(el, { target: { value } });
const saveBtn = () => screen.getByRole("button", { name: "저장" });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  checkMermaidClient.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  cleanup();
});

/** 입력이 멈춘 뒤 300ms 를 흘리고 검사 결과를 받는다. */
const settle = async () => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
};

test("고치면 300ms 뒤에 검사하고, 통과하면 onPreview(정리된 글)", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "sequenceDiagram\n  A->>C: 새" });
  const h = setup();
  type(h.box(), "sequenceDiagram\n  A->>C: 새\n");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(299);
  });
  expect(checkMermaidClient).not.toHaveBeenCalled();
  await settle();
  expect(checkMermaidClient).toHaveBeenCalledTimes(1);
  expect(checkMermaidClient).toHaveBeenCalledWith("sequence", "sequenceDiagram\n  A->>C: 새\n");
  expect(h.onPreview).toHaveBeenLastCalledWith("sequenceDiagram\n  A->>C: 새");
  expect(h.onDirty).toHaveBeenLastCalledWith(true);
  expect(saveBtn()).toBeEnabled();
});

test("잇달아 고치면 마지막 글만 한 번 검사한다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "x" });
  const h = setup();
  type(h.box(), "a");
  await act(async () => {
    await vi.advanceTimersByTimeAsync(200);
  });
  type(h.box(), "ab");
  await settle();
  expect(checkMermaidClient).toHaveBeenCalledTimes(1);
  expect(checkMermaidClient).toHaveBeenCalledWith("sequence", "ab");
});

test("검사에 실패하면 onPreview(null), 오류 문구와 그 줄 번호 강조, 저장은 꺼진다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: false, reason: "syntax", line: 2, message: "Parse error on line 2" });
  const h = setup();
  type(h.box(), "sequenceDiagram\n  A-->>>\n  B");
  await settle();
  expect(h.onPreview).toHaveBeenLastCalledWith(null);
  expect(screen.getByText("2번째 줄에서 문법이 맞지 않아요.")).toBeInTheDocument();
  expect(h.box()).toHaveAttribute("aria-invalid", "true");
  const marked = document.querySelectorAll("[data-error-line]");
  expect([...marked].map((e) => e.textContent)).toEqual(["2"]);
  expect(saveBtn()).toBeDisabled();
});

test("바뀐 것이 없으면 저장·되돌리기가 꺼져 있다", () => {
  setup();
  expect(saveBtn()).toBeDisabled();
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "복사" })).toBeEnabled();
});

test("저장: PUT 본문이 { text, expectedVersion: version } 이고 200 이면 onSaved(새 번호, 정리된 글)", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "sequenceDiagram\n  A->>C: 새" });
  const fetchMock = vi.fn(async () => Response.json({ version: 2, text: "sequenceDiagram\n  A->>C: 새" }));
  vi.stubGlobal("fetch", fetchMock);
  const h = setup();
  type(h.box(), "sequenceDiagram\n  A->>C: 새\n\n");
  await settle();
  await act(async () => {
    fireEvent.click(saveBtn());
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/diagrams/d1/text");
  expect(init.method).toBe("PUT");
  expect(JSON.parse(String(init.body))).toEqual({ text: "sequenceDiagram\n  A->>C: 새\n\n", expectedVersion: 1 });
  expect(h.onSaved).toHaveBeenCalledWith(2, "sequenceDiagram\n  A->>C: 새");
  // 정리된 글로 바뀌고 더는 고친 것이 없다.
  expect(h.box().value).toBe("sequenceDiagram\n  A->>C: 새");
  expect(h.onDirty).toHaveBeenLastCalledWith(false);
  expect(saveBtn()).toBeDisabled();
});

test("저장 중에는 되돌리기가 꺼져 있다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "sequenceDiagram\n  A->>C: 새" });
  let resolve: (r: Response) => void = () => {};
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (resolve = r))));
  const h = setup();
  type(h.box(), "sequenceDiagram\n  A->>C: 새");
  await settle();
  const revert = screen.getByRole("button", { name: "되돌리기" });
  expect(revert).toBeEnabled();
  await act(async () => {
    fireEvent.click(saveBtn());
  });
  expect(revert).toBeDisabled();
  await act(async () => {
    resolve(Response.json({ version: 2, text: "sequenceDiagram\n  A->>C: 새" }));
  });
  expect(h.onSaved).toHaveBeenCalledWith(2, "sequenceDiagram\n  A->>C: 새");
});

test("409 stale: 서버 문구와 `최신 불러오기` 가 보이고 고치던 글은 그대로다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "x" });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: STALE, latestVersion: 3 }, { status: 409 })));
  const h = setup();
  type(h.box(), "sequenceDiagram\n  A->>Z: 내 글");
  await settle();
  await act(async () => {
    fireEvent.click(saveBtn());
  });
  expect(screen.getByRole("alert")).toHaveTextContent(STALE);
  expect(h.box().value).toBe("sequenceDiagram\n  A->>Z: 내 글");
  expect(h.onSaved).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "최신 불러오기" }));
  expect(h.onLoadLatest).toHaveBeenCalledTimes(1);
});

test("409 바쁨(latestVersion 없음)은 문구만 보이고 `최신 불러오기` 는 없다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "x" });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "다른 응답을 처리하고 있어요. 끝난 뒤 다시 보내 주세요." }, { status: 409 })));
  const h = setup();
  type(h.box(), "sequenceDiagram\n  A->>Z: 내 글");
  await settle();
  await act(async () => {
    fireEvent.click(saveBtn());
  });
  expect(screen.getByRole("alert")).toHaveTextContent("다른 응답을 처리하고 있어요.");
  expect(screen.queryByRole("button", { name: "최신 불러오기" })).not.toBeInTheDocument();
});

test("400 검사 실패는 서버 문구와 줄 번호 강조를 보인다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "x" });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "3번째 줄에서 문법이 맞지 않아요.", line: 3 }, { status: 400 })));
  const h = setup();
  type(h.box(), "a\nb\nc");
  await settle();
  await act(async () => {
    fireEvent.click(saveBtn());
  });
  expect(screen.getByText("3번째 줄에서 문법이 맞지 않아요.")).toBeInTheDocument();
  expect([...document.querySelectorAll("[data-error-line]")].map((e) => e.textContent)).toEqual(["3"]);
});

test("readOnly 면 편집 칸이 읽기 전용이고 저장이 꺼진다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: true, text: "x" });
  const h = setup();
  type(h.box(), "고친 글");
  await settle();
  h.rerender(<CodeTab {...h.props} readOnly />);
  expect(h.box()).toHaveAttribute("readonly");
  expect(saveBtn()).toBeDisabled();
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeDisabled();
});

test("draft 를 주면 그 글과 오류가 들어가 있고 dirty 다", () => {
  const h = setup({ draft: { text: "sequenceDiagram\n  A-->>>", error: { line: 2, message: "2번째 줄에서 문법이 맞지 않아요." } } });
  expect(h.box().value).toBe("sequenceDiagram\n  A-->>>");
  expect(screen.getByText("2번째 줄에서 문법이 맞지 않아요.")).toBeInTheDocument();
  expect([...document.querySelectorAll("[data-error-line]")].map((e) => e.textContent)).toEqual(["2"]);
  expect(h.onDirty).toHaveBeenLastCalledWith(true);
  expect(saveBtn()).toBeDisabled();
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeEnabled();
});

test("되돌리기: 저장된 글로 돌아가고 오류를 지운다", async () => {
  checkMermaidClient.mockResolvedValue({ ok: false, reason: "syntax", message: "x" });
  const h = setup();
  type(h.box(), "틀린 글");
  await settle();
  expect(screen.getByText("문법이 맞지 않아요.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "되돌리기" }));
  expect(h.box().value).toBe(SAVED);
  expect(screen.queryByText("문법이 맞지 않아요.")).not.toBeInTheDocument();
  expect(h.onDirty).toHaveBeenLastCalledWith(false);
});

test("고친 것이 없을 때 저장된 글이 바뀌면 편집 칸도 새 글로 바뀐다", () => {
  const h = setup();
  h.rerender(<CodeTab {...h.props} saved={"sequenceDiagram\n  X->>Y: 새"} version={2} />);
  expect(h.box().value).toBe("sequenceDiagram\n  X->>Y: 새");
});

test("복사: 편집 칸 글을 클립보드에 넣는다", async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
  setup();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "복사" }));
  });
  expect(writeText).toHaveBeenCalledWith(SAVED);
});

test("줄 번호 칸은 글의 줄 수만큼 있다", () => {
  setup();
  expect(document.querySelectorAll("[data-line-no]")).toHaveLength(2);
});
