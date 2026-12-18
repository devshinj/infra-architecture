import { expect, test } from "vitest";

import { isPublicPath, loginRedirectPath } from "@/middleware-paths";

test("이메일 확인 링크는 로그인 없이 열린다", () => {
  expect(isPublicPath("/verify-email/abc")).toBe(true);
});

test("/verify-email 과 더 깊은 경로는 공개가 아니다", () => {
  expect(isPublicPath("/verify-email")).toBe(false);
  expect(isPublicPath("/verify-email/a/b")).toBe(false);
});

test("구성도 화면은 로그인 뒤 돌아올 곳을 붙인다", () => {
  const p = "/p/0b1c2d3e-0000-4000-8000-123456789abc/d/0b1c2d3e-0000-4000-8000-123456789abd";
  expect(loginRedirectPath(p)).toBe(`/login?next=${encodeURIComponent(p)}`);
});
