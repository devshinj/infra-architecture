import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("@/app/(app)/account/actions", () => {
  const idle = async () => ({});
  return { changePasswordAction: idle, requestEmailChangeAction: idle, deleteAccountAction: idle };
});

import { AccountPage } from "@/ui/account/AccountPage";

afterEach(cleanup);

test("비밀번호·이메일·탈퇴 세 절이 보이고 지금 이메일을 알려 준다", () => {
  render(<AccountPage username="jaeseok" email="a@b.kr" hasPassword />);
  expect(screen.getByRole("heading", { name: "내 계정" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "비밀번호 바꾸기" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "이메일 바꾸기" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "탈퇴" })).toBeInTheDocument();
  expect(screen.getByText("a@b.kr")).toBeInTheDocument();
  expect(screen.getByLabelText("지금 비밀번호", { selector: "#pw-current" })).toBeInTheDocument();
  expect(screen.getByLabelText("새 비밀번호 확인")).toBeInTheDocument();
});

test("새 비밀번호가 서로 다르면 보내기 전에 화면에서 알린다", async () => {
  const user = userEvent.setup();
  render(<AccountPage username="jaeseok" email="a@b.kr" hasPassword />);
  await user.type(screen.getByLabelText("지금 비밀번호", { selector: "#pw-current" }), "old-password-1");
  await user.type(screen.getByLabelText("새 비밀번호", { exact: true }), "new-password-12");
  await user.type(screen.getByLabelText("새 비밀번호 확인"), "new-password-13");
  await user.click(screen.getByRole("button", { name: "비밀번호 바꾸기" }));
  expect(screen.getByText("새 비밀번호가 서로 달라요")).toBeInTheDocument();
});

test("탈퇴 단추는 아이디를 정확히 입력하기 전에는 눌리지 않는다", async () => {
  const user = userEvent.setup();
  render(<AccountPage username="jaeseok" email="a@b.kr" hasPassword />);
  const button = screen.getByRole("button", { name: "탈퇴하기" });
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText("아이디를 그대로 입력"), "jaeseo");
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText("아이디를 그대로 입력"), "k");
  expect(button).toBeEnabled();
});

test("비밀번호가 없는 계정은 비밀번호 절 대신 안내 문구를 보인다", () => {
  render(<AccountPage username="jaeseok" email="a@b.kr" hasPassword={false} />);
  expect(screen.queryByRole("heading", { name: "비밀번호 바꾸기" })).toBeNull();
  expect(screen.getByText(/메일의 링크로 비밀번호를 먼저 정해 주세요/)).toBeInTheDocument();
});
