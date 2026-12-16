import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({
  listUsersAction: vi.fn(),
  listAdminActionsAction: vi.fn(),
  setSuspendedAction: vi.fn(),
  setAdminAction: vi.fn(),
  unlockUserAction: vi.fn(),
  sendPasswordMailAction: vi.fn(),
  createAccountAction: vi.fn(),
  deleteInvitedAction: vi.fn(),
}));
vi.mock("@/app/(app)/admin/actions", () => actions);

import type { AdminUserDto } from "@/app/(app)/admin/actions";
import { AdminPage } from "@/ui/admin/AdminPage";

const user = (over: Partial<AdminUserDto> & { id: string; username: string }): AdminUserDto => ({
  email: `${over.username}@b.kr`,
  createdAt: "2026-12-01T00:00:00.000Z",
  lastLoginAt: null,
  isAdmin: false,
  suspended: false,
  locked: false,
  hasPassword: true,
  projects: 1,
  diagrams: 2,
  aiTurns90d: 3,
  ...over,
});

const ME = user({ id: "me", username: "boss", isAdmin: true });
const LOCKED = user({ id: "u1", username: "locked", locked: true });
const INVITED = user({ id: "u2", username: "invited", hasPassword: false });
const PLAIN = user({ id: "u3", username: "plain" });

beforeEach(() => {
  actions.listUsersAction.mockResolvedValue({ ok: true, rows: [ME, LOCKED, INVITED, PLAIN], total: 4 });
  actions.listAdminActionsAction.mockResolvedValue({ ok: true, actions: [] });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const renderPage = (over: Partial<React.ComponentProps<typeof AdminPage>> = {}) =>
  render(<AdminPage selfId="me" initialUsers={[ME, LOCKED, INVITED, PLAIN]} initialTotal={4} initialActions={[]} {...over} />);

async function openMenu(u: ReturnType<typeof userEvent.setup>, name: string) {
  await u.click(screen.getByRole("button", { name: `${name} 메뉴` }));
  return within(screen.getByRole("menu"));
}
const items = (menu: ReturnType<typeof within>) => menu.getAllByRole("menuitem").map((i: HTMLElement) => i.textContent);

test("잠긴 줄에만 「잠김 풀기」가 있다", async () => {
  const u = userEvent.setup();
  renderPage();
  expect(items(await openMenu(u, "locked"))).toContain("잠김 풀기");
  await u.keyboard("{Escape}");
  expect(items(await openMenu(u, "plain"))).not.toContain("잠김 풀기");
});

test("비밀번호가 없는 줄은 「초대 메일 다시 보내기」·「지우기」가 있고 「재설정 메일 보내기」는 없다", async () => {
  const u = userEvent.setup();
  renderPage();
  const list = items(await openMenu(u, "invited"));
  expect(list).toContain("초대 메일 다시 보내기");
  expect(list).toContain("지우기");
  expect(list).not.toContain("재설정 메일 보내기");
  await u.keyboard("{Escape}");
  const other = items(await openMenu(u, "plain"));
  expect(other).toContain("재설정 메일 보내기");
  expect(other).not.toContain("지우기");
  expect(other).not.toContain("초대 메일 다시 보내기");
});

test("자기 줄에는 「멈추기」·「관리자 해제」가 없다", async () => {
  const u = userEvent.setup();
  renderPage();
  const mine = items(await openMenu(u, "boss"));
  expect(mine).not.toContain("멈추기");
  expect(mine).not.toContain("관리자 해제");
  await u.keyboard("{Escape}");
  expect(items(await openMenu(u, "plain"))).toContain("멈추기");
});

test("200명 넘게 있으면 앞 200명만 보인다고 알린다", () => {
  renderPage({ initialTotal: 450 });
  expect(screen.getByText("앞 200명만 보여요. 아이디나 이메일로 걸러 주세요")).toBeInTheDocument();
  cleanup();
  renderPage();
  expect(screen.queryByText(/앞 200명만/)).toBeNull();
});

test("서버 액션이 {ok:false,error} 를 주면 그 문구를 보인다", async () => {
  const u = userEvent.setup();
  actions.unlockUserAction.mockResolvedValue({ ok: false, error: "처리하지 못했어요 테스트" });
  renderPage();
  const menu = await openMenu(u, "locked");
  await u.click(menu.getByRole("menuitem", { name: "잠김 풀기" }));
  expect(await screen.findByText("처리하지 못했어요 테스트")).toBeInTheDocument();
});

test("멈추기는 확인 창을 거치고, 확인하면 목록을 다시 읽는다", async () => {
  const u = userEvent.setup();
  actions.setSuspendedAction.mockResolvedValue({ ok: true });
  renderPage();
  await u.click((await openMenu(u, "plain")).getByRole("menuitem", { name: "멈추기" }));
  expect(actions.setSuspendedAction).not.toHaveBeenCalled();
  await u.click(screen.getByRole("button", { name: "멈추기" }));
  expect(actions.setSuspendedAction).toHaveBeenCalledWith("u3", true);
  await vi.waitFor(() => expect(actions.listUsersAction).toHaveBeenCalled());
  expect(actions.listAdminActionsAction).toHaveBeenCalled();
});

test("메일을 보낸 결과 문구를 보인다", async () => {
  const u = userEvent.setup();
  actions.sendPasswordMailAction.mockResolvedValue({ ok: true, mail: "no_mail_server" });
  renderPage();
  await u.click((await openMenu(u, "plain")).getByRole("menuitem", { name: "재설정 메일 보내기" }));
  expect(await screen.findByText("메일 서버가 없어 보내지 못했어요")).toBeInTheDocument();
});

test("계정 만들기: 성공하면 안내하고 입력칸을 비운다", async () => {
  const u = userEvent.setup();
  actions.createAccountAction.mockResolvedValue({ ok: true, mail: "sent" });
  renderPage();
  await u.type(screen.getByLabelText("아이디"), "newbie");
  await u.type(screen.getByLabelText("이메일"), "n@b.kr");
  await u.click(screen.getByRole("button", { name: "계정 만들기" }));
  expect(actions.createAccountAction).toHaveBeenCalledWith("newbie", "n@b.kr");
  expect(await screen.findByText("계정을 만들었어요. 메일을 보냈어요")).toBeInTheDocument();
  expect(screen.getByLabelText("아이디")).toHaveValue("");
});
