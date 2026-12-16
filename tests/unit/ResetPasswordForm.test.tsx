import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("@/server/auth/actions", () => ({ resetPasswordAction: vi.fn() }));

import { ResetPasswordForm } from "@/app/(auth)/reset/[token]/ResetPasswordForm";

afterEach(cleanup);

describe("ResetPasswordForm 제목", () => {
  test("초대 링크는 「비밀번호 정하기」", () => {
    render(<ResetPasswordForm token="t" usable purpose="invite" />);
    expect(screen.getByRole("heading", { level: 1, name: "비밀번호 정하기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "비밀번호 정하기" })).toBeInTheDocument();
  });

  test("재설정 링크는 지금 제목", () => {
    render(<ResetPasswordForm token="t" usable purpose="reset" />);
    expect(screen.getByRole("heading", { level: 1, name: "새 비밀번호 설정" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "비밀번호 바꾸기" })).toBeInTheDocument();
  });
});
