import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const hookState = vi.hoisted(() => ({
  busy: false,
  lines: [] as unknown[],
  send: vi.fn(),
  pushLine: vi.fn(),
  refresh: vi.fn(),
  replaceLines: vi.fn(),
  opts: null as null | { onSaved(version: number, text: string): void; onDraft(draft: string, error?: { line?: number; message: string }): void },
}));
const mermaid = vi.hoisted(() => ({ renderMermaid: vi.fn(), checkMermaidClient: vi.fn() }));
const download = vi.hoisted(() => ({ downloadText: vi.fn(async () => {}) }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: hookState.refresh }) }));
vi.mock("@/app/(app)/share-actions", () => ({ createShareLinkAction: vi.fn(), listShareLinksAction: vi.fn(async () => ({ ok: true, links: [] })), revokeShareLinkAction: vi.fn() }));
vi.mock("@/app/(app)/actions", () => ({
  getVersionAction: vi.fn(),
  restoreVersionAction: vi.fn(),
  listVersionsAction: vi.fn(async () => []),
  quitGuideAction: vi.fn(),
  startGuideAction: vi.fn(),
  startGuideStageAction: vi.fn(),
  restartGuideStageAction: vi.fn(),
  importTextSampleAction: vi.fn(),
}));
vi.mock("@/ui/textDiagram/mermaidClient", () => mermaid);
vi.mock("@/ui/textDiagram/exportText", async (orig) => ({ ...(await orig<typeof import("@/ui/textDiagram/exportText")>()), downloadText: download.downloadText }));
vi.mock("@/ui/textDiagram/useTextTurn", () => ({
  useTextTurn: (_id: string, opts: NonNullable<typeof hookState.opts>) => {
    hookState.opts = opts;
    return { lines: hookState.lines, busy: hookState.busy, send: hookState.send, stop: vi.fn(), pushLine: hookState.pushLine, replaceLines: hookState.replaceLines, runningKey: null, errors: 0 };
  },
}));

import { getVersionAction, importTextSampleAction, listVersionsAction, restoreVersionAction } from "@/app/(app)/actions";
import type { GuideView } from "@/domain/guides/view";
import { textMessagesToLines } from "@/ui/chat/lines";
import type { ChatLine } from "@/ui/chat/useChatTurn";
import { NARROW_QUERY, ShellProvider, useShell } from "@/ui/Shell";
import { TextDiagramWorkspace } from "@/ui/textDiagram/TextDiagramWorkspace";
import { POLL_MS } from "@/ui/useRemoteChanges";

const EMPTY = "어떤 그림인지 대화로 설명하거나, 코드 탭에 Mermaid 글을 붙여 넣어 시작하세요.";
const FAILED = "문법이 맞지 않아 그리지 못했어요.";
const TEXT1 = "sequenceDiagram\n  A->>B: 하나";
const TEXT2 = "sequenceDiagram\n  A->>B: 둘";
const svgOf = (t: string, theme = "dark") => `<svg viewBox="0 0 100 50" data-theme="${theme}"><text>${t}</text></svg>`;

type Head = { version: number; mcpVersion: number; flows: { count: number; updatedAt: string | null } };
let head: Head;

const paging = { diagram: { cursor: null, syncedAt: "" }, node: { cursor: null, syncedAt: "" } };
const ui = (latest: { number: number; text: string }, initialChat: ChatLine[] = []) => (
  <TextDiagramWorkspace diagramId="d" name="주문 흐름" projectName="쇼핑몰" kind="sequence" latest={latest} initialChat={initialChat} initialSessions={[]} initialPaging={paging} />
);
const box = () => document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Mermaid 글"]')!;
const tab = (name: string) => screen.getByRole("tab", { name });
const type = (value: string) => fireEvent.change(box(), { target: { value } });
/** 코드 탭 검사(300ms)와 그리기를 끝까지 흘린다. */
const settle = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
/** 그리기(약속)와 그 뒤 화면 갱신을 흘린다. waitFor 는 가짜 시계에서 멈추므로 쓰지 않는다. */
const flush = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
const poll = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(POLL_MS);
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  hookState.busy = false;
  hookState.lines = [];
  hookState.send.mockReset();
  hookState.pushLine.mockReset();
  hookState.refresh.mockReset();
  mermaid.renderMermaid.mockReset();
  mermaid.renderMermaid.mockImplementation(async (t: string, theme: string) => ({ svg: svgOf(t, theme) }));
  mermaid.checkMermaidClient.mockReset();
  mermaid.checkMermaidClient.mockImplementation(async (_k: string, raw: string) => ({ ok: true, text: raw.trim() }));
  download.downloadText.mockClear();
  vi.mocked(listVersionsAction).mockResolvedValue([]);
  head = { version: 1, mcpVersion: 0, flows: { count: 0, updatedAt: null } };
  vi.stubGlobal("fetch", vi.fn(async (url: string) => (String(url).endsWith("/head") ? Response.json(head) : Response.json({ qwen: "ok", clef: "ok" }))));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("글이 비면 빈 상태 문구, 탭은 대화·코드·이력 셋이고 설명·흐름 탭은 없다", async () => {
  render(ui({ number: 1, text: "" }));
  await act(async () => {});
  expect(screen.getByText(EMPTY)).toBeInTheDocument();
  expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["대화", "코드", "이력"]);
  expect(screen.queryByRole("tab", { name: "설명" })).not.toBeInTheDocument();
  expect(screen.queryByRole("tab", { name: "흐름" })).not.toBeInTheDocument();
  expect(mermaid.renderMermaid).not.toHaveBeenCalled();
});

test("글이 있으면 그림을 그리고 제목에 프로젝트·다이어그램 이름이 있다", async () => {
  render(ui({ number: 1, text: TEXT1 }));
  await flush();
  expect(screen.getByTestId("mermaid-stage")).toBeInTheDocument();
  expect(mermaid.renderMermaid).toHaveBeenCalledWith(TEXT1, "dark");
  expect(screen.getByRole("heading", { name: "주문 흐름" })).toBeInTheDocument();
  expect(screen.getByText("쇼핑몰")).toBeInTheDocument();
});

test("고치던 글이 있을 때 AI 차례가 시작되면 편집 칸이 읽기 전용이다", async () => {
  const { rerender } = render(ui({ number: 1, text: TEXT1 }));
  fireEvent.click(tab("코드"));
  type(`${TEXT1}\n  B->>A: 답`);
  await settle();
  expect(box()).not.toHaveAttribute("readonly");
  hookState.busy = true;
  rerender(ui({ number: 1, text: TEXT1 }));
  expect(box()).toHaveAttribute("readonly");
  expect(box().value).toBe(`${TEXT1}\n  B->>A: 답`);
});

test("코드 탭에서 고친 글이 검사를 통과하면 그림에 미리 보인다", async () => {
  render(ui({ number: 1, text: TEXT1 }));
  fireEvent.click(tab("코드"));
  type(TEXT2);
  await settle();
  await flush();
  expect(mermaid.renderMermaid).toHaveBeenLastCalledWith(TEXT2, "dark");
  // 틀린 글이면 그림은 앞 모습을 둔다.
  mermaid.checkMermaidClient.mockResolvedValueOnce({ ok: false, reason: "syntax", line: 2, message: "x" });
  const calls = mermaid.renderMermaid.mock.calls.length;
  type("sequenceDiagram\n  A-->>>");
  await settle();
  expect(mermaid.renderMermaid.mock.calls.length).toBe(calls);
});

describe("다른 곳에서 버전이 바뀜", () => {
  test("고치던 글이 없으면 조용히 새 글로 바꾼다", async () => {
    const { rerender } = render(ui({ number: 1, text: TEXT1 }));
    await act(async () => {});
    fireEvent.click(tab("코드"));
    head = { ...head, version: 2, mcpVersion: 2 };
    await poll();
    expect(hookState.refresh).toHaveBeenCalled();
    rerender(ui({ number: 2, text: TEXT2 }));
    expect(box().value).toBe(TEXT2);
    expect(screen.queryByText("다른 곳에서 바뀌었어요")).not.toBeInTheDocument();
  });

  test("고치던 글이 있으면 띠와 `최신 불러오기`, 누르면 고치던 글을 버리고 최신을 불러온다", async () => {
    const { rerender } = render(ui({ number: 1, text: TEXT1 }));
    await act(async () => {});
    fireEvent.click(tab("코드"));
    type("내가 고치는 글");
    await settle();
    head = { ...head, version: 2, mcpVersion: 2 };
    await poll();
    expect(hookState.refresh).not.toHaveBeenCalled();
    const band = screen.getByText("다른 곳에서 바뀌었어요").closest("[role=status]") as HTMLElement;
    expect(band).toBeInTheDocument();
    expect(box().value).toBe("내가 고치는 글");
    fireEvent.click(within(band).getByRole("button", { name: "최신 불러오기" }));
    expect(hookState.refresh).toHaveBeenCalled();
    rerender(ui({ number: 2, text: TEXT2 }));
    expect(box().value).toBe(TEXT2);
    expect(screen.queryByText("다른 곳에서 바뀌었어요")).not.toBeInTheDocument();
  });

  test("고치던 글이 있는 채 AI 차례가 새 버전을 저장하면 고치던 글은 두고 띠를 띄운다", async () => {
    render(ui({ number: 1, text: TEXT1 }));
    fireEvent.click(tab("코드"));
    type("내가 고치는 글");
    await settle();
    act(() => hookState.opts!.onSaved(2, TEXT2));
    expect(box().value).toBe("내가 고치는 글");
    expect(screen.getByText("다른 곳에서 바뀌었어요")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "최신 불러오기" }));
    expect(box().value).toBe(TEXT2);
  });
});

test("저장 응답을 기다리는 사이 더 고쳐도 자기 저장이라 띠가 없고, 고치던 글이 남고, 다음 저장은 새 버전 기준이다", async () => {
  const TEXT3 = `${TEXT2}\n  B->>A: 셋`;
  let resolvePut: (r: Response) => void = () => {};
  const puts: RequestInit[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).endsWith("/head")) return Response.json(head);
      if (String(url).endsWith("/text")) {
        puts.push(init!);
        return new Promise<Response>((r) => (resolvePut = r));
      }
      return Response.json({ qwen: "ok", clef: "ok" });
    }),
  );
  render(ui({ number: 1, text: TEXT1 }));
  await act(async () => {});
  fireEvent.click(tab("코드"));
  type(TEXT2);
  await settle();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
  });
  expect(puts).toHaveLength(1);
  // 저장 중: 되돌리기는 꺼져 있고, 그 사이 더 고친다.
  expect(screen.getByRole("button", { name: "되돌리기" })).toBeDisabled();
  type(TEXT3);
  await settle();
  await act(async () => {
    resolvePut(Response.json({ version: 2, text: TEXT2 }));
  });
  await flush();
  expect(screen.queryByText("다른 곳에서 바뀌었어요")).not.toBeInTheDocument();
  expect(box().value).toBe(TEXT3);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
  });
  expect(puts).toHaveLength(2);
  expect(JSON.parse(String(puts[1]!.body))).toEqual({ text: TEXT3, expectedVersion: 2 });
});

test("고치던 글이 있으면 beforeunload 를 걸고, 되돌리면 푼다", async () => {
  const add = vi.spyOn(window, "addEventListener");
  const remove = vi.spyOn(window, "removeEventListener");
  render(ui({ number: 1, text: TEXT1 }));
  fireEvent.click(tab("코드"));
  expect(add.mock.calls.some(([t]) => t === "beforeunload")).toBe(false);
  type("고친 글");
  await settle();
  const handler = add.mock.calls.find(([t]) => t === "beforeunload")?.[1] as (e: Event) => void;
  expect(handler).toBeDefined();
  const ev = new Event("beforeunload", { cancelable: true });
  handler(ev);
  expect(ev.defaultPrevented).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "되돌리기" }));
  expect(remove.mock.calls.some(([t, h]) => t === "beforeunload" && h === handler)).toBe(true);
  add.mockRestore();
  remove.mockRestore();
});

test("고치던 글이 있으면 사이드바 이동(셸 confirmLeave)이 확인을 받는다", async () => {
  let shell!: ReturnType<typeof useShell>;
  const Probe = () => {
    shell = useShell();
    return null;
  };
  const confirm = vi.fn(() => false);
  vi.stubGlobal("confirm", confirm);
  render(
    <ShellProvider>
      {ui({ number: 1, text: TEXT1 })}
      <Probe />
    </ShellProvider>,
  );
  expect(shell.confirmLeave()).toBe(true);
  expect(confirm).not.toHaveBeenCalled();
  fireEvent.click(tab("코드"));
  type("고친 글");
  await settle();
  expect(shell.confirmLeave()).toBe(false);
  expect(confirm).toHaveBeenCalledTimes(1);
});

describe("실패한 답의 `코드 탭에서 열기`", () => {
  const draftError = { line: 2, message: "2번째 줄에서 문법이 맞지 않아요." };
  const failedLine: ChatLine = { id: "a1", kind: "assistant", text: `그려 볼게요.\n${FAILED}`, turn: "a1", meta: { version: null, status: "error", draft: "sequenceDiagram\n  A-->>>", draftError } };

  test("차례에서 받은 초안: 코드 탭으로 옮기고 초안과 오류를 넣는다", async () => {
    hookState.lines = [{ id: "u1", kind: "user", text: "그려 줘" }, failedLine];
    render(ui({ number: 1, text: TEXT1 }));
    fireEvent.click(screen.getByRole("button", { name: "코드 탭에서 열기" }));
    expect(tab("코드")).toHaveAttribute("aria-selected", "true");
    expect(box().value).toBe("sequenceDiagram\n  A-->>>");
    expect(screen.getByText("2번째 줄에서 문법이 맞지 않아요.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled();
  });

  test("새로고침 뒤에도 메시지 메타의 draft 로 열 수 있고, 실패 문구는 한 번만 보인다", async () => {
    const initial = textMessagesToLines([
      { id: "u1", role: "user", content: "그려 줘", meta: {}, createdAt: new Date(0) },
      { id: "a1", role: "assistant", content: `그려 볼게요.\n${FAILED}`, meta: { version: null, status: "error", draft: "bad", draftError }, createdAt: new Date(0) },
    ]);
    hookState.lines = initial;
    render(ui({ number: 1, text: TEXT1 }, initial));
    expect(document.body.textContent!.split(FAILED)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "코드 탭에서 열기" }));
    expect(box().value).toBe("bad");
  });
});

describe("이력", () => {
  const rows = [
    { number: 2, source: "form", status: "complete", restoredFrom: null, createdAt: new Date(0) },
    { number: 1, source: "ai", status: "complete", restoredFrom: null, createdAt: new Date(0) },
  ];

  test("버전을 고르면 그 글을 그림에 미리 보이고 코드 탭은 읽기 전용으로 그 글, 비교 단추는 없다", async () => {
    vi.mocked(listVersionsAction).mockResolvedValue(rows as never);
    vi.mocked(getVersionAction).mockResolvedValue({ format: "mermaid", text: TEXT1 });
    render(ui({ number: 2, text: TEXT2 }));
    fireEvent.click(tab("이력"));
    await act(async () => {});
    fireEvent.click(screen.getByText("v1"));
    expect(screen.queryByRole("button", { name: "현재와 비교" })).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "이 버전 보기" }));
    });
    expect(getVersionAction).toHaveBeenCalledWith("d", 1);
    await flush();
  expect(mermaid.renderMermaid).toHaveBeenLastCalledWith(TEXT1, "dark");
    expect(screen.getByText("v1 보는 중")).toBeInTheDocument();
    fireEvent.click(tab("코드"));
    expect(box().value).toBe(TEXT1);
    expect(box()).toHaveAttribute("readonly");
    fireEvent.click(screen.getByRole("button", { name: "현재로 돌아가기" }));
    expect(box().value).toBe(TEXT2);
    expect(box()).not.toHaveAttribute("readonly");
  });

  test("되돌리기는 restoreVersionAction(id, n) 을 describeChange 없이 부르고 안내를 대화에 남긴다", async () => {
    vi.mocked(listVersionsAction).mockResolvedValue(rows as never);
    vi.mocked(restoreVersionAction).mockResolvedValue({ number: 3, text: "1번 버전으로 되돌렸어요" });
    render(ui({ number: 2, text: TEXT2 }));
    fireEvent.click(tab("이력"));
    await act(async () => {});
    fireEvent.click(screen.getByText("v1"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "이 버전으로 되돌리기" }));
    });
    expect(restoreVersionAction).toHaveBeenCalledWith("d", 1);
    expect(hookState.pushLine).toHaveBeenCalledWith({ kind: "system", text: "1번 버전으로 되돌렸어요" });
  });
});

describe("공유 링크", () => {
  test("내보내기 옆 「공유 링크」 단추가 대화상자를 연다", async () => {
    render(ui({ number: 1, text: TEXT1 }));
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "공유 링크" }));
    expect(screen.getByRole("dialog", { name: "공유 링크" })).toBeInTheDocument();
  });
});

describe("내보내기", () => {
  const openMenu = () => fireEvent.click(screen.getByRole("button", { name: "내보내기" }));

  test("그림이 비어 있으면 꺼져 있다", async () => {
    render(ui({ number: 1, text: "" }));
    await act(async () => {});
    expect(screen.getByRole("button", { name: "내보내기" })).toBeDisabled();
  });

  test("어둡게: 화면에 그린 SVG, 밝게: light 로 다시 그린 SVG 를 넘기고 .mmd 는 그림의 글", async () => {
    render(ui({ number: 1, text: TEXT1 }));
    await flush();
  expect(screen.getByRole("button", { name: "내보내기" })).toBeEnabled();
    openMenu();
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitem", { name: "SVG" }));
    });
    expect(download.downloadText).toHaveBeenLastCalledWith(svgOf(TEXT1, "dark"), TEXT1, "svg", "dark", "쇼핑몰-주문 흐름.svg");

    openMenu();
    fireEvent.click(screen.getByRole("menuitemradio", { name: "밝게" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitem", { name: "PNG" }));
    });
    expect(mermaid.renderMermaid).toHaveBeenCalledWith(TEXT1, "light");
    expect(download.downloadText).toHaveBeenLastCalledWith(svgOf(TEXT1, "light"), TEXT1, "png", "light", "쇼핑몰-주문 흐름.png");

    openMenu();
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Mermaid 글(.mmd)" }));
    });
    expect(download.downloadText).toHaveBeenLastCalledWith(expect.any(String), TEXT1, "mmd", "light", "쇼핑몰-주문 흐름.mmd");
  });

  test("고치던 글이 틀린 동안에도 마지막으로 검사를 통과한 글(그림에 보이는 글)을 내보낸다", async () => {
    render(ui({ number: 1, text: TEXT1 }));
    fireEvent.click(tab("코드"));
    type(TEXT2);
    await settle();
    mermaid.checkMermaidClient.mockResolvedValueOnce({ ok: false, reason: "syntax", message: "x" });
    type("틀린 글");
    await settle();
    await flush();
  expect(screen.getByRole("button", { name: "내보내기" })).toBeEnabled();
    openMenu();
    await act(async () => {
      fireEvent.click(screen.getByRole("menuitem", { name: "Mermaid 글(.mmd)" }));
    });
    expect(download.downloadText).toHaveBeenLastCalledWith(expect.any(String), TEXT2, "mmd", "dark", "쇼핑몰-주문 흐름.mmd");
  });
});

test("대화 세션 삭제 확인은 「다이어그램과 버전 이력은 그대로예요」", async () => {
  const session = { id: "s1", kind: "diagram" as const, nodeId: null, nodeLabel: null, title: "결제 붙이기", updatedAt: new Date().toISOString() };
  render(
    <TextDiagramWorkspace diagramId="d" name="주문 흐름" projectName="쇼핑몰" kind="sequence" latest={{ number: 1, text: TEXT1 }} initialChat={[]} initialSessions={[session]} initialPaging={paging} />,
  );
  await act(async () => {});
  fireEvent.click(screen.getByRole("button", { name: "기본 대화" }));
  fireEvent.click(screen.getByRole("button", { name: "결제 붙이기 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "삭제" }));
  expect(screen.getByRole("alertdialog", { name: "대화 삭제" })).toHaveTextContent("이 대화의 메시지가 모두 지워져요. 다이어그램과 버전 이력은 그대로예요.");
});

test("좁은 화면 아래 탭 줄: 그림·대화·코드·이력", async () => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === NARROW_QUERY, media: q, addEventListener() {}, removeEventListener() {} }));
  render(<ShellProvider>{ui({ number: 1, text: TEXT1 })}</ShellProvider>);
  await act(async () => {});
  const bar = screen.getByRole("tablist", { name: "작업 화면" });
  expect(within(bar).getAllByRole("tab").map((t) => t.textContent)).toEqual(["그림", "대화", "코드", "이력"]);
  fireEvent.click(within(bar).getByRole("tab", { name: "코드" }));
  expect(within(bar).getByRole("tab", { name: "코드" })).toHaveAttribute("aria-selected", "true");
  expect(box()).toBeVisible();
});

describe("학습 중인 글 다이어그램", () => {
  const GUIDE: GuideView = {
    guideId: "shop",
    title: "대형 쇼핑몰",
    stage: "sequence",
    stageTitle: "시퀀스 다이어그램",
    env: null,
    envChoices: [],
    step: 1,
    total: 4,
    status: "active",
    current: { goal: "주문 요청 흐름 그리기", example: "고객이 주문해" },
  };
  const withGuide = (guide?: GuideView | null) => (
    <TextDiagramWorkspace diagramId="d" name="주문 흐름" projectName="쇼핑몰" kind="sequence" latest={{ number: 1, text: TEXT1 }} initialChat={[]} initialSessions={[]} initialPaging={paging} {...(guide !== undefined ? { guide } : {})} />
  );

  test("학습 중이면 진행 카드가 보이고 코드 탭은 읽기 전용이며 안내 줄이 있다", async () => {
    render(withGuide(GUIDE));
    expect(screen.getByRole("region", { name: "학습 단계" })).toBeInTheDocument();
    expect(screen.getByText("주문 요청 흐름 그리기")).toBeInTheDocument();
    fireEvent.click(tab("코드"));
    expect(box()).toHaveAttribute("readonly");
    expect(screen.getByText("학습 중에는 코드를 고칠 수 없어요. 학습을 그만두면 고칠 수 있어요.")).toBeInTheDocument();
  });

  test("학습이 아니면 지금처럼: 진행 카드·안내 없고 코드 탭을 고칠 수 있다", async () => {
    render(withGuide(null));
    expect(screen.queryByRole("region", { name: "학습 단계" })).not.toBeInTheDocument();
    fireEvent.click(tab("코드"));
    expect(box()).not.toHaveAttribute("readonly");
    expect(screen.queryByText(/학습 중에는 코드를 고칠 수 없어요/)).not.toBeInTheDocument();
  });

  test("끝난 학습(done)은 카드를 그리지 않고 코드 탭도 열려 있다", async () => {
    render(withGuide({ ...GUIDE, status: "done", current: null }));
    expect(screen.queryByRole("region", { name: "학습 단계" })).not.toBeInTheDocument();
    fireEvent.click(tab("코드"));
    expect(box()).not.toHaveAttribute("readonly");
  });

  test("학습 차례를 멈추면 지금과 1.5초 뒤 두 번 새로 그리고 저장된 줄로 대화를 바꾼다", () => {
    const { rerender } = render(withGuide(GUIDE));
    hookState.refresh.mockClear();
    hookState.replaceLines.mockClear();
    act(() => (hookState.opts as unknown as { onInterrupted(): void }).onInterrupted());
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    // 서버가 새로 그린 저장된 줄(단계 글·해설 칩)이 오면 대화를 그것으로 바꾼다.
    const saved: ChatLine[] = [{ id: "saved", kind: "assistant", text: "단계를 마쳤어요" }];
    rerender(
      <TextDiagramWorkspace diagramId="d" name="주문 흐름" projectName="쇼핑몰" kind="sequence" latest={{ number: 1, text: TEXT1 }} initialChat={saved} initialSessions={[]} initialPaging={paging} guide={GUIDE} />,
    );
    expect(hookState.replaceLines).toHaveBeenCalledWith(saved);
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(hookState.refresh).toHaveBeenCalledTimes(2);
  });

  test("학습이 아닌 글 다이어그램은 멈춰도 대화를 바꾸지 않고 화면만 새로 그린다", () => {
    render(withGuide(null));
    hookState.replaceLines.mockClear();
    hookState.refresh.mockClear();
    act(() => (hookState.opts as unknown as { onInterrupted(): void }).onInterrupted());
    expect(hookState.refresh).toHaveBeenCalledTimes(1);
    expect(hookState.replaceLines).not.toHaveBeenCalled();
  });

  test("학습 중 빈 그림에는 코드 탭 대신 학습 카드를 따라 말하라는 안내가 뜬다", async () => {
    render(<TextDiagramWorkspace diagramId="d" name="주문 흐름" projectName="쇼핑몰" kind="sequence" latest={{ number: 1, text: "" }} initialChat={[]} initialSessions={[]} initialPaging={paging} guide={GUIDE} />);
    await act(async () => {});
    expect(screen.getByText("오른쪽 학습 카드의 예시처럼 대화로 말해 보세요.")).toBeInTheDocument();
    expect(screen.queryByText(EMPTY)).not.toBeInTheDocument();
  });

  test("AI 차례가 새 버전을 저장하면 커진 그림에 다시 맞춘다", async () => {
    // 그림 칸 548×298(여백을 빼면 500×250). TEXT1 은 1000×500(배율 0.5), TEXT2 는 2000×1000(배율 0.25).
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(548);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(298);
    mermaid.renderMermaid.mockImplementation(async (t: string) => ({ svg: t === TEXT2 ? '<svg viewBox="0 0 2000 1000"></svg>' : '<svg viewBox="0 0 1000 500"></svg>' }));
    try {
      render(withGuide(GUIDE));
      await flush();
      const scale = () => Number(screen.getByTestId("mermaid-stage").getAttribute("data-scale"));
      expect(scale()).toBe(0.5);
      act(() => hookState.opts!.onSaved(2, TEXT2));
      await flush();
      expect(scale()).toBe(0.25);
    } finally {
      vi.restoreAllMocks();
    }
  });

  test("차례의 guide 이벤트가 카드를 다음 단계로 옮긴다", async () => {
    render(withGuide(GUIDE));
    act(() => (hookState.opts as unknown as { onGuide(v: GuideView): void }).onGuide({ ...GUIDE, step: 2, current: { goal: "응답 흐름 그리기", example: "서버가 답해" } }));
    expect(screen.getByText("응답 흐름 그리기")).toBeInTheDocument();
  });
});

describe("샘플 불러오기", () => {
  const LEARNING: GuideView = {
    guideId: "shop",
    title: "대형 쇼핑몰",
    stage: "sequence",
    stageTitle: "시퀀스 다이어그램",
    env: null,
    envChoices: [],
    step: 1,
    total: 4,
    status: "active",
    current: { goal: "주문 요청 흐름 그리기", example: "고객이 주문해" },
  };
  const SAMPLES = [{ id: "shop-sequence", title: "쇼핑몰 결제 주고받는 순서" }];
  const sampleUi = (text: string, extra: { guide?: GuideView | null; samples?: typeof SAMPLES } = {}) => (
    <TextDiagramWorkspace
      diagramId="d"
      name="주문 흐름"
      projectName="쇼핑몰"
      kind="sequence"
      latest={{ number: 1, text }}
      initialChat={[]}
      initialSessions={[]}
      initialPaging={paging}
      samples={extra.samples ?? SAMPLES}
      {...(extra.guide !== undefined ? { guide: extra.guide } : {})}
    />
  );

  test("글이 비어 있으면 단추가 보이고 고르면 가져온 뒤 서버 글을 새로 받는다", async () => {
    vi.mocked(importTextSampleAction).mockResolvedValue({ ok: true, number: 2 });
    render(sampleUi(""));
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "샘플 불러오기" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "쇼핑몰 결제 주고받는 순서" }));
    await flush();
    expect(importTextSampleAction).toHaveBeenCalledWith("d", "shop-sequence");
    expect(hookState.refresh).toHaveBeenCalled();
  });

  test("가져오기에 실패하면 안내를 띄운다", async () => {
    vi.mocked(importTextSampleAction).mockResolvedValue({ ok: false, error: "대화 중이라 넣지 못했어요" });
    render(sampleUi(""));
    await flush();
    fireEvent.click(screen.getByRole("button", { name: "샘플 불러오기" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "쇼핑몰 결제 주고받는 순서" }));
    await flush();
    expect(screen.getByRole("alert")).toHaveTextContent("대화 중이라 넣지 못했어요");
  });

  test("글이 있으면 단추가 없다", async () => {
    render(sampleUi(TEXT1));
    await flush();
    expect(screen.queryByRole("button", { name: "샘플 불러오기" })).toBeNull();
  });

  test("학습 중이면 비어 있어도 단추가 없다", async () => {
    render(sampleUi("", { guide: LEARNING }));
    await flush();
    expect(screen.queryByRole("button", { name: "샘플 불러오기" })).toBeNull();
  });

  test("샘플이 없으면 단추가 없다", async () => {
    render(sampleUi("", { samples: [] }));
    await flush();
    expect(screen.queryByRole("button", { name: "샘플 불러오기" })).toBeNull();
  });
});
