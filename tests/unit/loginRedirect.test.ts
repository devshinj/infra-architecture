import { beforeEach, expect, test, vi } from "vitest";

const hdrs = vi.hoisted(() => ({ value: null as string | null }));
const redirect = vi.hoisted(() => vi.fn((url: string): never => { throw new Error(`REDIRECT:${url}`); }));

vi.mock("next/headers", () => ({
  headers: async () => ({ get: (k: string) => (k === "x-pathname" ? hdrs.value : null) }),
}));
vi.mock("next/navigation", () => ({ redirect }));

import { redirectToLogin } from "@/server/auth/loginRedirect";

const D = "/p/0b1c2d3e-0000-4000-8000-123456789abc/d/ABCDEF01-0000-4000-8000-123456789abc";

beforeEach(() => { hdrs.value = null; redirect.mockClear(); });

test("diagram 경로면 next 를 붙여 로그인으로", async () => {
  hdrs.value = D;
  await expect(redirectToLogin()).rejects.toThrow(`REDIRECT:/login?next=${encodeURIComponent(D)}`);
});
test.each(["//evil.com", "/admin", ""])("안전하지 않은 %s 는 /login", async (v) => {
  hdrs.value = v;
  await expect(redirectToLogin()).rejects.toThrow("REDIRECT:/login");
  expect(redirect).toHaveBeenCalledWith("/login");
});
test("헤더가 없으면 /login", async () => {
  await expect(redirectToLogin()).rejects.toThrow("REDIRECT:/login");
});
