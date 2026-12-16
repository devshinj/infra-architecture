import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

// 프로젝트·구성도 관리 UX: 만들기·이름 바꾸기·삭제·복제 대화상자와 행 메뉴의 키보드 동작.
const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), params: {} as Record<string, string> }));
const actions = vi.hoisted(() => ({
  createDiagramAction: vi.fn(),
  createProjectAction: vi.fn(),
  deleteDiagramAction: vi.fn(),
  deleteProjectAction: vi.fn(),
  duplicateDiagramAction: vi.fn(),
  logoutAction: vi.fn(),
  renameDiagramAction: vi.fn(),
  renameProjectAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, refresh: nav.refresh }),
  useParams: () => nav.params,
  usePathname: () => "/",
}));
vi.mock("@/app/(app)/actions", () => actions);
const shareActions = vi.hoisted(() => ({
  createShareLinkAction: vi.fn(),
  listShareLinksAction: vi.fn(),
  revokeShareLinkAction: vi.fn(),
}));
vi.mock("@/app/(app)/share-actions", () => shareActions);

import { CreateButton, NARROW_QUERY, ShellProvider } from "@/ui/Shell";
import { GENERIC_ERROR, Sidebar, type SidebarProject } from "@/ui/Sidebar";

const P: SidebarProject[] = [
  { id: "p1", name: "쇼핑몰", diagrams: [{ id: "d1", name: "운영" }, { id: "d2", name: "개발" }] },
  { id: "p2", name: "빈 프로젝트", diagrams: [] },
];
const view = (projects = P) =>
  render(
    <ShellProvider>
      <Sidebar projects={projects} userName="재석" />
    </ShellProvider>,
  );
const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
};
const flush = () => act(() => new Promise((r) => setTimeout(r, 0)));

beforeEach(() => {
  window.localStorage.clear();
  nav.params = {};
  for (const f of [nav.push, nav.refresh, ...Object.values(actions), ...Object.values(shareActions)]) f.mockReset();
});
afterEach(cleanup);

test("새 프로젝트: 안내를 보이고 Enter 로 만든 뒤 첫 구성도로 간다, 진행 중엔 버튼이 바뀐다", async () => {
  const d = deferred<{ ok: true; id: string; diagramId: string }>();
  actions.createProjectAction.mockReturnValue(d.promise);
  view();
  fireEvent.click(screen.getByRole("button", { name: "새 프로젝트" }));
  const dialog = screen.getByRole("dialog", { name: "새 프로젝트" });
  const input = within(dialog).getByLabelText("이름");
  expect(document.activeElement).toBe(input);
  expect(input).toHaveAccessibleDescription(/빈 구성도/);
  expect(input).toHaveAttribute("placeholder", "예: 쇼핑몰");
  // 주 동작(보내기와 같다). 이름이 비면 비활성 — 비활성 주 동작은 button.module.css 가 무채색으로 그린다.
  const make = within(dialog).getByRole("button", { name: "만들기" });
  expect(make).toHaveAttribute("data-variant", "primary");
  expect(make).toBeDisabled();
  fireEvent.change(input, { target: { value: "  예약 서비스 " } });
  expect(make).toBeEnabled();
  fireEvent.submit(dialog);
  const busy = await within(dialog).findByRole("button", { name: "만드는 중…" });
  expect(busy).toHaveAttribute("data-variant", "primary");
  expect(busy).toBeDisabled();
  // 진행 중에는 두 번 보내지 않고, Esc·취소로도 닫히지 않는다.
  fireEvent.submit(dialog);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(within(dialog).getByRole("button", { name: "취소" })).toBeDisabled();
  expect(actions.createProjectAction).toHaveBeenCalledTimes(1);
  expect(actions.createProjectAction).toHaveBeenCalledWith("  예약 서비스 ");
  await act(async () => d.resolve({ ok: true, id: "p9", diagramId: "d9" }));
  expect(nav.push).toHaveBeenCalledWith("/p/p9/d/d9");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(actions.createDiagramAction).not.toHaveBeenCalled();
});

test("서버가 돌려준 오류는 입력칸과 이어 보이고, 고치기 시작하면 사라진다", async () => {
  actions.createProjectAction.mockResolvedValue({ ok: false, error: "같은 이름의 프로젝트가 이미 있어요. 다른 이름을 써 주세요" });
  view();
  fireEvent.click(screen.getByRole("button", { name: "새 프로젝트" }));
  const dialog = screen.getByRole("dialog", { name: "새 프로젝트" });
  const input = within(dialog).getByLabelText("이름");
  fireEvent.change(input, { target: { value: "쇼핑몰" } });
  fireEvent.submit(dialog);
  expect(await within(dialog).findByRole("alert")).toHaveTextContent("같은 이름의 프로젝트가 이미 있어요");
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription(/같은 이름/);
  fireEvent.change(input, { target: { value: "쇼핑몰2" } });
  expect(within(dialog).queryByRole("alert")).not.toBeInTheDocument();
  expect(input).not.toHaveAttribute("aria-invalid");
});

test("던진 오류는 서버 문구 대신 한국어 안내로 보인다", async () => {
  actions.createProjectAction.mockRejectedValue(new Error("An error occurred in the Server Components render"));
  view();
  fireEvent.click(screen.getByRole("button", { name: "새 프로젝트" }));
  const dialog = screen.getByRole("dialog", { name: "새 프로젝트" });
  fireEvent.change(within(dialog).getByLabelText("이름"), { target: { value: "x" } });
  fireEvent.submit(dialog);
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(GENERIC_ERROR);
});

test("Esc 로 닫으면 연 버튼으로 포커스가 돌아온다, Tab 은 대화상자 안을 돈다", async () => {
  view();
  const open = screen.getByRole("button", { name: "새 프로젝트" });
  open.focus();
  fireEvent.click(open);
  const dialog = screen.getByRole("dialog", { name: "새 프로젝트" });
  const input = within(dialog).getByLabelText("이름");
  fireEvent.change(input, { target: { value: "x" } });
  const make = within(dialog).getByRole("button", { name: "만들기" });
  make.focus();
  fireEvent.keyDown(make, { key: "Tab" });
  expect(document.activeElement).toBe(input);
  fireEvent.keyDown(input, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(make);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await flush();
  expect(document.activeElement).toBe(open);
});

test("행 메뉴: 열면 첫 항목, 방향키로 옮기고 Esc 는 ⋯ 로 돌아간다, 바깥을 누르면 닫힌다", () => {
  view();
  const btn = screen.getByRole("button", { name: "쇼핑몰 메뉴" });
  fireEvent.click(btn);
  expect(btn).toHaveAttribute("aria-expanded", "true");
  const menu = screen.getByRole("menu", { name: "쇼핑몰 메뉴" });
  expect(btn).toHaveAttribute("aria-controls", menu.id);
  const items = within(menu).getAllByRole("menuitem");
  expect(items.map((i) => i.textContent)).toEqual(["새 다이어그램", "이름 바꾸기", "삭제"]);
  expect(document.activeElement).toBe(items[0]);
  fireEvent.keyDown(items[0], { key: "ArrowDown" });
  expect(document.activeElement).toBe(items[1]);
  fireEvent.keyDown(items[1], { key: "ArrowUp" });
  fireEvent.keyDown(items[0], { key: "ArrowUp" });
  expect(document.activeElement).toBe(items[2]);
  fireEvent.keyDown(items[2], { key: "Escape" });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(document.activeElement).toBe(btn);
  fireEvent.click(btn);
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  // 다른 행의 메뉴를 누르면 먼저 연 메뉴는 닫힌다(한 번에 하나).
  fireEvent.click(btn);
  fireEvent.pointerDown(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  expect(screen.getAllByRole("menu")).toHaveLength(1);
  expect(screen.getByRole("menu", { name: "운영 메뉴" })).toBeInTheDocument();
});

// 서버 액션의 redirect() 가 클라이언트에 닿는 모양.
const redirectError = (to: string) => Object.assign(new Error("NEXT_REDIRECT"), { digest: `NEXT_REDIRECT;push;${to};307;` });

test("보던 구성도를 지우면 무엇이 지워지는지 알리고, 서버가 다음 화면으로 보낸다(클라이언트는 옮기지 않는다)", async () => {
  nav.params = { projectId: "p1", diagramId: "d1" };
  actions.deleteDiagramAction.mockRejectedValue(redirectError("/p/p1/d/d2"));
  view();
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "삭제" }));
  const dialog = screen.getByRole("alertdialog", { name: "다이어그램 삭제" });
  expect(dialog).toHaveAccessibleDescription(/‘운영’ 다이어그램을 삭제할까요\? .*버전 이력·대화.*되돌릴 수 없어요/);
  // 실수로 Enter 를 눌러도 지워지지 않게 취소에 포커스.
  expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "취소" }));
  fireEvent.click(within(dialog).getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(actions.deleteDiagramAction).toHaveBeenCalledWith("d1", true);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(nav.push).not.toHaveBeenCalled();
  // 곧 사라질 지운 행의 ⋯ 대신 그 프로젝트의 ⋯ 로 포커스가 돌아온다.
  await flush();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
});

test("프로젝트 삭제는 구성도 개수를 알리고, 보던 프로젝트면 서버가 홈으로 보내고, 아니면 목록만 새로 고친다", async () => {
  actions.deleteProjectAction.mockRejectedValueOnce(redirectError("/")).mockResolvedValue(undefined);
  nav.params = { projectId: "p1", diagramId: "d1" };
  view();
  fireEvent.click(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "삭제" }));
  const dialog = screen.getByRole("alertdialog", { name: "프로젝트 삭제" });
  expect(dialog).toHaveAccessibleDescription(/‘쇼핑몰’ 프로젝트를 삭제할까요\? 안에 있는 다이어그램 2개와/);
  fireEvent.click(within(dialog).getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(actions.deleteProjectAction).toHaveBeenLastCalledWith("p1", true);
  expect(nav.refresh).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "빈 프로젝트 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "삭제" }));
  expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(/안에 다이어그램은 없어요/);
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "삭제" }));
  await waitFor(() => expect(nav.refresh).toHaveBeenCalled());
  expect(actions.deleteProjectAction).toHaveBeenLastCalledWith("p2", false);
  expect(nav.push).not.toHaveBeenCalled();
  await flush();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "새 프로젝트" }));
});

test("삭제가 실패하면 대화상자에 남아 한국어 안내를 보인다", async () => {
  actions.deleteDiagramAction.mockRejectedValue(new Error("boom"));
  view();
  fireEvent.click(screen.getByRole("button", { name: "개발 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "삭제" }));
  const dialog = screen.getByRole("alertdialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "삭제" }));
  expect(await within(dialog).findByRole("alert")).toHaveTextContent(GENERIC_ERROR);
});

test("이름 바꾸기: 기존 이름을 골라 두고, 그대로면 바꾸기를 막는다", async () => {
  actions.renameDiagramAction.mockResolvedValue({ ok: true });
  view();
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "이름 바꾸기" }));
  const dialog = screen.getByRole("dialog", { name: "다이어그램 이름 바꾸기" });
  const input = within(dialog).getByLabelText<HTMLInputElement>("이름");
  expect(input.value).toBe("운영");
  expect([input.selectionStart, input.selectionEnd]).toEqual([0, 2]);
  const ok = within(dialog).getByRole("button", { name: "바꾸기" });
  expect(ok).toBeDisabled();
  fireEvent.change(input, { target: { value: "운영 환경" } });
  fireEvent.click(ok);
  await waitFor(() => expect(nav.refresh).toHaveBeenCalled());
  expect(actions.renameDiagramAction).toHaveBeenCalledWith("d1", "운영 환경");
  await flush();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "운영 메뉴" }));
});

test("목록: 구성도 개수·긴 이름 툴팁·지금 연 구성도 표시, 빈 프로젝트는 바로 구성도를 추가할 수 있다", () => {
  nav.params = { projectId: "p1", diagramId: "d2" };
  view();
  const project = screen.getByRole("button", { name: "쇼핑몰, 다이어그램 2개" });
  expect(project).toHaveAttribute("aria-expanded", "true");
  // 툴팁은 포커스되지 않는 안쪽 글자에만: 버튼 이름을 설명으로 한 번 더 읽지 않는다.
  expect(project).not.toHaveAttribute("title");
  expect(project).not.toHaveAccessibleDescription();
  expect(within(project).getByText("쇼핑몰")).toHaveAttribute("title", "쇼핑몰");
  const current = screen.getByRole("button", { name: "구성도, 개발" });
  expect(current).toHaveAttribute("aria-current", "page");
  expect(current).not.toHaveAccessibleDescription();
  expect(within(current).getByText("개발")).toHaveAttribute("title", "개발");
  const more = screen.getByRole("button", { name: "개발 메뉴" });
  expect(more).not.toHaveAttribute("title"); // aria-label 이 이름이므로 같은 툴팁을 또 읽지 않게 둔다
  expect(more).not.toHaveAccessibleDescription();
  expect(screen.getByRole("button", { name: "구성도, 운영" })).not.toHaveAttribute("aria-current");
  fireEvent.click(screen.getByRole("button", { name: "+ 다이어그램 추가" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  expect(within(dialog).getByLabelText("이름")).toHaveAccessibleDescription(/‘빈 프로젝트’ 프로젝트 안에/);
});

test("프로젝트가 하나도 없으면 목록 자리엔 짧게만 알린다(자세한 안내는 홈 화면이 한다)", () => {
  view([]);
  expect(screen.getByText("아직 프로젝트가 없어요")).toBeInTheDocument();
  expect(screen.queryByText(/새 프로젝트’로/)).not.toBeInTheDocument();
});

test("복제 상태 알림 영역은 처음부터 있어 내용이 바뀌면 읽힌다", () => {
  view();
  const status = screen.getByRole("status");
  expect(status).toBeEmptyDOMElement();
  expect(status).toBeVisible();
});

test("대화상자를 열면 계정 팝오버는 닫히고, Esc 한 번은 대화상자만 닫는다", async () => {
  window.localStorage.setItem("infrasketch.sidebarCollapsed", "1");
  render(
    <ShellProvider>
      <Sidebar projects={P} userName="재석" />
      <CreateButton>첫 프로젝트 만들기</CreateButton>
    </ShellProvider>,
  );
  const account = screen.getByRole("button", { name: "계정" });
  fireEvent.click(account);
  expect(screen.getByRole("button", { name: "로그아웃" })).toBeInTheDocument();
  const start = screen.getByRole("button", { name: "첫 프로젝트 만들기" });
  start.focus();
  fireEvent.click(start);
  expect(screen.queryByRole("button", { name: "로그아웃" })).not.toBeInTheDocument();
  const input = within(screen.getByRole("dialog")).getByLabelText("이름");
  expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false); // preventDefault 됨
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await flush();
  expect(document.activeElement).toBe(start);
  expect(account).toHaveAttribute("aria-expanded", "false");
});

test("바탕을 눌러도 포커스가 대화상자 밖으로 새지 않는다", () => {
  view();
  fireEvent.click(screen.getByRole("button", { name: "새 프로젝트" }));
  const dialog = screen.getByRole("dialog");
  expect(fireEvent.mouseDown(dialog.parentElement!)).toBe(false);
  // 그래도 밖으로 나가면(스크립트 등) 안으로 데려온다.
  act(() => screen.getByRole("button", { name: "쇼핑몰 메뉴" }).focus());
  expect(dialog.contains(document.activeElement)).toBe(true);
});

test("⋯ 메뉴는 목록 아래쪽에 자리가 모자라면 위로 열린다", () => {
  const rects: Record<string, { top: number; bottom: number }> = {
    tree: { top: 0, bottom: 300 },
    btn: { top: 270, bottom: 290 },
    menu: { top: 290, bottom: 400 },
  };
  const orig = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const key = this.hasAttribute("data-scroll-root") ? "tree" : this.getAttribute("role") === "menu" ? "menu" : this.hasAttribute("aria-haspopup") ? "btn" : null;
    return (key ? rects[key] : { top: 0, bottom: 0 }) as DOMRect;
  };
  try {
    view();
    fireEvent.click(screen.getByRole("button", { name: "개발 메뉴" }));
    const menu = screen.getByRole("menu");
    expect(menu.className).toMatch(/menuUp/);
    expect(document.activeElement).toBe(within(menu).getAllByRole("menuitem")[0]);
    fireEvent.keyDown(menu, { key: "Escape" });
    rects.btn = { top: 20, bottom: 40 };
    rects.menu = { top: 40, bottom: 150 };
    fireEvent.click(screen.getByRole("button", { name: "개발 메뉴" }));
    expect(screen.getByRole("menu").className).not.toMatch(/menuUp/);
  } finally {
    HTMLElement.prototype.getBoundingClientRect = orig;
  }
});

test("복제: 진행 중에는 다시 누를 수 없고 상태를 알린다, 끝나면 사본으로 간다", async () => {
  const d = deferred<{ ok: true; id: string; name: string; projectId: string }>();
  actions.duplicateDiagramAction.mockReturnValue(d.promise);
  view();
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "복제" }));
  expect(await screen.findByRole("status")).toHaveTextContent("복제하는 중…");
  fireEvent.click(screen.getByRole("button", { name: "개발 메뉴" }));
  expect(screen.getByRole("menuitem", { name: "복제" })).toBeDisabled();
  await act(async () => d.resolve({ ok: true, id: "d3", name: "운영 사본", projectId: "p1" }));
  expect(nav.push).toHaveBeenCalledWith("/p/p1/d/d3");
  expect(actions.duplicateDiagramAction).toHaveBeenCalledTimes(1);
});

test("복제가 실패하면 안내를 보이고, 다음 메뉴 동작에서 지운다", async () => {
  actions.duplicateDiagramAction.mockRejectedValue(new Error("x"));
  view();
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "복제" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("복제하지 못했어요");
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "이름 바꾸기" }));
  expect(screen.queryByText(/복제하지 못했어요/)).not.toBeInTheDocument();
});

test("복제가 이름 충돌로 실패하면 서버가 돌려준 안내를 그대로 보인다", async () => {
  const error = "이 프로젝트에 같은 이름의 다이어그램이 이미 있어요. 다른 이름을 써 주세요";
  actions.duplicateDiagramAction.mockResolvedValue({ ok: false, error });
  view();
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "복제" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(error);
  expect(nav.push).not.toHaveBeenCalled();
});

test("빈 홈 화면의 시작 버튼은 사이드바와 같은 대화상자를 연다(접힌 레일에서도)", () => {
  window.localStorage.setItem("infrasketch.sidebarCollapsed", "1");
  render(
    <ShellProvider>
      <Sidebar projects={P} userName="재석" />
      <CreateButton>첫 프로젝트 만들기</CreateButton>
      <CreateButton projectId="p2">구성도 만들기</CreateButton>
    </ShellProvider>,
  );
  expect(screen.getByRole("button", { name: "프로젝트 영역 펼치기" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "첫 프로젝트 만들기" }));
  expect(screen.getByRole("dialog", { name: "새 프로젝트" })).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "취소" }));
  fireEvent.click(screen.getByRole("button", { name: "구성도 만들기" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  expect(within(dialog).getByLabelText("이름")).toHaveAccessibleDescription(/‘빈 프로젝트’/);
});

test("좁은 화면은 서랍(☰)이고, 저장값이 없으면 접힌 채로 시작해 넓히면 레일, 저장값이 있으면 그것을 따른다", () => {
  // 좁은 화면에서 시작해 창을 넓힌다(change 이벤트).
  let narrow = true;
  const listeners = new Set<() => void>();
  const mm = vi.fn((q: string) => ({
    get matches() {
      return (q === NARROW_QUERY || q === "(max-width: 900px)") && narrow;
    },
    media: q,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  vi.stubGlobal("matchMedia", mm);
  const widen = () =>
    act(() => {
      narrow = false;
      listeners.forEach((fn) => fn());
    });
  try {
    view();
    expect(screen.getByRole("button", { name: "프로젝트 목록 열기" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "프로젝트" })).toBeNull();
    widen();
    expect(screen.getByRole("button", { name: "프로젝트 영역 펼치기" })).toBeInTheDocument();
    cleanup();
    narrow = true;
    window.localStorage.setItem("infrasketch.sidebarCollapsed", "0");
    view();
    widen();
    expect(screen.getByRole("button", { name: "프로젝트 영역 접기" })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

// ── 좁은 화면 서랍: 위 막대 ☰ 로 열고, 바탕·Esc·닫기로 닫으며 포커스를 가두고 돌려준다 ──
const stubNarrow = () =>
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === NARROW_QUERY, media: q, addEventListener() {}, removeEventListener() {} }));

test("narrow top bar names the open project / diagram, and the drawer is a modal dialog with focus trap, Esc and focus return", () => {
  stubNarrow();
  nav.params = { projectId: "p1", diagramId: "d2" };
  try {
    view();
    const banner = screen.getByRole("banner");
    expect(banner).toHaveTextContent("쇼핑몰/개발");
    const open = screen.getByRole("button", { name: "프로젝트 목록 열기" });
    expect(open).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(open);
    const drawer = screen.getByRole("dialog", { name: "프로젝트 목록" });
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(open).toHaveAttribute("aria-expanded", "true");
    const close = within(drawer).getByRole("button", { name: "프로젝트 목록 닫기" });
    expect(close).toHaveFocus();
    // 처음에서 Shift+Tab → 마지막(로그아웃), 마지막에서 Tab → 처음
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    const logout = within(drawer).getByRole("button", { name: "로그아웃" });
    expect(logout).toHaveFocus();
    fireEvent.keyDown(logout, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "프로젝트 목록" })).toBeNull();
    expect(open).toHaveFocus();
    // 닫기 버튼으로도 닫고 ☰ 로 돌아온다
    fireEvent.click(open);
    fireEvent.click(screen.getByRole("button", { name: "프로젝트 목록 닫기" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(open).toHaveFocus();
  } finally {
    nav.params = {};
    vi.unstubAllGlobals();
  }
});

test("narrow drawer: a row menu's Esc closes only the menu; choosing a diagram navigates; the current one just closes", () => {
  stubNarrow();
  nav.params = { projectId: "p1", diagramId: "d1" };
  nav.push.mockClear();
  try {
    view();
    fireEvent.click(screen.getByRole("button", { name: "프로젝트 목록 열기" }));
    const drawer = screen.getByRole("dialog", { name: "프로젝트 목록" });
    fireEvent.click(within(drawer).getByRole("button", { name: "개발 메뉴" }));
    fireEvent.keyDown(within(drawer).getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("dialog", { name: "프로젝트 목록" })).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole("button", { name: "구성도, 개발" }));
    expect(nav.push).toHaveBeenCalledWith("/p/p1/d/d2");
    fireEvent.click(within(drawer).getByRole("button", { name: "구성도, 운영" }));
    expect(screen.queryByRole("dialog", { name: "프로젝트 목록" })).toBeNull();
  } finally {
    nav.params = {};
    vi.unstubAllGlobals();
  }
});

test("narrow: the empty-home start button still opens the create dialog without the drawer", () => {
  stubNarrow();
  try {
    render(
      <ShellProvider>
        <Sidebar projects={[]} userName="재석" />
        <CreateButton>첫 프로젝트 만들기</CreateButton>
      </ShellProvider>,
    );
    expect(screen.getByRole("banner")).toHaveTextContent("InfraSketch");
    fireEvent.click(screen.getByRole("button", { name: "첫 프로젝트 만들기" }));
    expect(screen.getByRole("dialog", { name: "새 프로젝트" })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("641–900px starts with the sidebar collapsed to the rail unless a preference is saved", () => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === "(max-width: 900px)", media: q, addEventListener() {}, removeEventListener() {} }));
  try {
    window.localStorage.removeItem("infrasketch.sidebarCollapsed");
    view();
    expect(screen.getByRole("button", { name: "프로젝트 영역 펼치기" })).toBeInTheDocument();
    expect(screen.queryByRole("banner")).toBeNull(); // 위 막대·서랍은 휴대폰 너비에서만
    cleanup();
    window.localStorage.setItem("infrasketch.sidebarCollapsed", "0");
    view();
    expect(screen.getByRole("button", { name: "프로젝트 영역 접기" })).toBeInTheDocument();
  } finally {
    window.localStorage.removeItem("infrasketch.sidebarCollapsed");
    vi.unstubAllGlobals();
  }
});

test("narrow drawer makes the background inert while open and skips tabindex=-1 items in the focus trap", () => {
  stubNarrow();
  nav.params = { projectId: "p1", diagramId: "d1" };
  try {
    render(
      <ShellProvider>
        <Sidebar projects={P} userName="재석" />
        <main data-testid="main"><button type="button">캔버스 버튼</button></main>
      </ShellProvider>,
    );
    const open = screen.getByRole("button", { name: "프로젝트 목록 열기" });
    fireEvent.click(open);
    const drawer = screen.getByRole("dialog", { name: "프로젝트 목록" });
    expect(screen.getByTestId("main")).toHaveAttribute("inert");
    expect(document.querySelector("header")).toHaveAttribute("inert");
    expect(drawer).not.toHaveAttribute("inert");
    // 행 메뉴를 연 채 마지막(로그아웃)에서 Tab → 메뉴 항목(tabindex=-1)이 아니라 처음(닫기)으로
    fireEvent.click(within(drawer).getByRole("button", { name: "운영 메뉴" }));
    const logout = within(drawer).getByRole("button", { name: "로그아웃" });
    logout.focus();
    fireEvent.keyDown(logout, { key: "Tab" });
    expect(within(drawer).getByRole("button", { name: "프로젝트 목록 닫기" })).toHaveFocus();
    fireEvent.click(within(drawer).getByRole("button", { name: "프로젝트 목록 닫기" }));
    expect(screen.getByTestId("main")).not.toHaveAttribute("inert");
    expect(document.querySelector("header")).not.toHaveAttribute("inert");
    expect(open).toHaveFocus();
  } finally {
    nav.params = {};
    vi.unstubAllGlobals();
  }
});

// ── 다이어그램 종류(Task 13) ──
const kindProjects: SidebarProject[] = [
  { id: "p1", name: "쇼핑몰", diagrams: [{ id: "d1", name: "운영", kind: "infra" }, { id: "d2", name: "주문 흐름", kind: "sequence" }] },
  { id: "p2", name: "빈 프로젝트", diagrams: [] },
];

test("목록: 항목 앞에 종류가 보이고 보조기기에는 '종류, 이름' 으로 읽힌다", () => {
  view(kindProjects);
  const seq = screen.getByRole("button", { name: "시퀀스, 주문 흐름" });
  expect(within(seq).getByText("시퀀스")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "구성도, 운영" })).toBeInTheDocument();
});

test("+ 다이어그램 추가: 종류 여섯 개가 보이고 기본은 구성도, ER 을 고르면 이름이 '새 ER' 로 따라가 만든다", async () => {
  actions.createDiagramAction.mockResolvedValue({ ok: true, id: "d9" });
  view(kindProjects);
  fireEvent.click(screen.getByRole("button", { name: "+ 다이어그램 추가" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  expect(within(dialog).getByLabelText("이름")).toHaveAccessibleDescription("‘빈 프로젝트’ 프로젝트 안에 빈 다이어그램을 만들어요.");
  const group = within(dialog).getByRole("radiogroup");
  const radios = within(group).getAllByRole("radio");
  expect(radios.map((r) => (r as HTMLInputElement).value)).toEqual(["infra", "sequence", "flowchart", "class", "state", "er"]);
  expect(within(group).getByRole("radio", { name: "구성도" })).toBeChecked();
  const input = within(dialog).getByLabelText("이름") as HTMLInputElement;
  expect(input.value).toBe("새 구성도");
  fireEvent.click(within(group).getByRole("radio", { name: "ER" }));
  expect(input.value).toBe("새 ER");
  fireEvent.submit(dialog);
  await waitFor(() => expect(actions.createDiagramAction).toHaveBeenCalledWith("p2", "새 ER", "er"));
  expect(nav.push).toHaveBeenCalledWith("/p/p2/d/d9");
});

test("종류를 고르지 않고 만들면 kind 는 infra", async () => {
  actions.createDiagramAction.mockResolvedValue({ ok: true, id: "d9" });
  view(kindProjects);
  fireEvent.click(screen.getByRole("button", { name: "+ 다이어그램 추가" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  fireEvent.change(within(dialog).getByLabelText("이름"), { target: { value: "운영 환경" } });
  fireEvent.submit(dialog);
  await waitFor(() => expect(actions.createDiagramAction).toHaveBeenCalledWith("p2", "운영 환경", "infra"));
});

test("이름을 고친 뒤에는 종류를 바꿔도 이름을 건드리지 않는다", () => {
  view(kindProjects);
  fireEvent.click(screen.getByRole("button", { name: "+ 다이어그램 추가" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  const input = within(dialog).getByLabelText("이름") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "내 이름" } });
  fireEvent.click(within(dialog).getByRole("radio", { name: "상태" }));
  expect(input.value).toBe("내 이름");
});

test("기본 이름이 프로젝트에 이미 있으면 비어 있는 이름(… 2, … 3)을 채우고, 종류를 바꿀 때도 그렇다", async () => {
  actions.createDiagramAction.mockResolvedValue({ ok: true, id: "d9" });
  const taken: SidebarProject[] = [
    { id: "p1", name: "쇼핑몰", diagrams: [{ id: "d1", name: "새 구성도", kind: "infra" }, { id: "d2", name: "새 시퀀스", kind: "sequence" }, { id: "d3", name: "새 시퀀스 2", kind: "sequence" }] },
  ];
  view(taken);
  fireEvent.click(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "새 다이어그램" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  const input = within(dialog).getByLabelText("이름") as HTMLInputElement;
  expect(input.value).toBe("새 구성도 2");
  fireEvent.click(within(dialog).getByRole("radio", { name: "시퀀스" }));
  expect(input.value).toBe("새 시퀀스 3");
  fireEvent.click(within(dialog).getByRole("radio", { name: "ER" }));
  expect(input.value).toBe("새 ER");
  fireEvent.click(within(dialog).getByRole("radio", { name: "구성도" }));
  expect(input.value).toBe("새 구성도 2");
  fireEvent.click(within(dialog).getByRole("radio", { name: "시퀀스" }));
  fireEvent.submit(dialog);
  await waitFor(() => expect(actions.createDiagramAction).toHaveBeenCalledWith("p1", "새 시퀀스 3", "sequence"));
});

test("채운 이름을 고친 뒤에는 종류를 바꿔도 건드리지 않는다(겹침을 피해 채운 이름이어도)", () => {
  view([{ id: "p1", name: "쇼핑몰", diagrams: [{ id: "d1", name: "새 구성도", kind: "infra" }] }]);
  fireEvent.click(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "새 다이어그램" }));
  const dialog = screen.getByRole("dialog", { name: "새 다이어그램" });
  const input = within(dialog).getByLabelText("이름") as HTMLInputElement;
  expect(input.value).toBe("새 구성도 2");
  fireEvent.change(input, { target: { value: "새 구성도" } });
  fireEvent.click(within(dialog).getByRole("radio", { name: "상태" }));
  expect(input.value).toBe("새 구성도");
});

test("프로젝트 메뉴의 새 다이어그램 대화상자도 종류를 고른다(프로젝트·이름 바꾸기 대화상자에는 종류가 없다)", () => {
  view(kindProjects);
  fireEvent.click(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "새 다이어그램" }));
  expect(within(screen.getByRole("dialog", { name: "새 다이어그램" })).getByRole("radiogroup")).toBeInTheDocument();
  fireEvent.keyDown(document, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "새 프로젝트" }));
  expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
});

test("구성도 줄 메뉴에는 「복제」 아래 「공유 링크」가 있고, 프로젝트 줄에는 없다. 누르면 대화상자가 열린다", async () => {
  shareActions.listShareLinksAction.mockResolvedValue({ ok: true, links: [] });
  view();
  fireEvent.click(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
  expect(within(screen.getByRole("menu", { name: "쇼핑몰 메뉴" })).queryByRole("menuitem", { name: "공유 링크" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "쇼핑몰 메뉴" }));
  fireEvent.click(screen.getByRole("button", { name: "운영 메뉴" }));
  const names = within(screen.getByRole("menu", { name: "운영 메뉴" })).getAllByRole("menuitem").map((e) => e.textContent);
  expect(names).toEqual(["이름 바꾸기", "복제", "공유 링크", "삭제"]);
  fireEvent.click(screen.getByRole("menuitem", { name: "공유 링크" }));
  expect(screen.getByRole("dialog", { name: "공유 링크" })).toBeInTheDocument();
  await waitFor(() => expect(shareActions.listShareLinksAction).toHaveBeenCalledWith("d1"));
});
