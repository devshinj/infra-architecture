import { expect, test } from "vitest";

import { isPublicPath } from "@/middleware-paths";

test("이메일 확인 링크는 로그인 없이 열린다", () => {
  expect(isPublicPath("/verify-email/abc")).toBe(true);
});

test("/verify-email 과 더 깊은 경로는 공개가 아니다", () => {
  expect(isPublicPath("/verify-email")).toBe(false);
  expect(isPublicPath("/verify-email/a/b")).toBe(false);
});
