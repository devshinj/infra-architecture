import { beforeEach, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signIn: vi.fn(), redirect: vi.fn(), signup: vi.fn()}));
const requestPasswordReset = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<"ok" | "limited">>(async () => "ok"));
vi.mock("@/server/auth/reset", () => ({ requestPasswordReset, resetPassword: vi.fn() }));
vi.mock("@/server/auth/signup", () => ({ signup: mocks.signup }));
vi.mock("@/auth", () => ({ signIn: mocks.signIn, LoginRateLimited: class LoginRateLimited extends Error {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("next-auth", () => ({ AuthError: class AuthError extends Error {} }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { AuthError } from "next-auth";

import { loginAction, requestResetAction, signupAction } from "@/server/auth/actions";
import { MESSAGES } from "@/server/auth/rules";

const form = (email: string) => {
  const data = new FormData();
  data.set("email", email);
  return data;
};

beforeEach(() => requestPasswordReset.mockClear());

test("a malformed email is a field error and nothing is looked up", async () => {
  expect(await requestResetAction({}, form("nope"))).toEqual({ errors: { email: MESSAGES.emailInvalid } });
  expect(requestPasswordReset).not.toHaveBeenCalled();
});

test("a valid email is normalized, requested, and echoed back for the done screen", async () => {
  expect(await requestResetAction({}, form("  A@B.co "))).toEqual({ done: true, email: "a@b.co" });
  expect(requestPasswordReset).toHaveBeenCalledWith("a@b.co", expect.any(Function));
});

test("too many requests for one address is a form error, and the address stays filled in", async () => {
  requestPasswordReset.mockResolvedValueOnce("limited");
  expect(await requestResetAction({}, form("a@b.co"))).toEqual({ errors: { form: MESSAGES.tooManyAttempts }, email: "a@b.co" });
});

const TOKEN = "A".repeat(43);
const loginForm = (next?: string) => {
  const data = new FormData();
  data.set("username", "jae");
  data.set("password", "password1");
  if (next !== undefined) data.set("next", next);
  return data;
};

test("login redirects to a safe share link, otherwise to /", async () => {
  mocks.signIn.mockReset();
  await loginAction({}, loginForm(`/share/${TOKEN}`));
  expect(mocks.signIn).toHaveBeenLastCalledWith("credentials", expect.objectContaining({ redirectTo: `/share/${TOKEN}` }));
  await loginAction({}, loginForm("https://evil.example"));
  expect(mocks.signIn).toHaveBeenLastCalledWith("credentials", expect.objectContaining({ redirectTo: "/" }));
  await loginAction({}, loginForm());
  expect(mocks.signIn).toHaveBeenLastCalledWith("credentials", expect.objectContaining({ redirectTo: "/" }));
});

test("signup auto-login uses next; a failed auto-login keeps it on the login notice", async () => {
  mocks.signIn.mockReset();
  mocks.redirect.mockReset();
  mocks.signup.mockResolvedValue({ ok: true });
  const data = loginForm(`/share/${TOKEN}`);
  data.set("email", "a@b.co");
  await signupAction({}, data);
  expect(mocks.signIn).toHaveBeenLastCalledWith("credentials", expect.objectContaining({ redirectTo: `/share/${TOKEN}` }));
  mocks.signIn.mockImplementationOnce(async () => { throw new AuthError(); });
  mocks.redirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
  await expect(signupAction({}, data)).rejects.toThrow("NEXT_REDIRECT");
  expect(mocks.redirect).toHaveBeenCalledWith(`/login?notice=signup&next=%2Fshare%2F${TOKEN}`);
  mocks.signIn.mockImplementationOnce(async () => { throw new AuthError(); });
  await expect(signupAction({}, loginForm("/admin"))).rejects.toThrow("NEXT_REDIRECT");
  expect(mocks.redirect).toHaveBeenLastCalledWith("/login?notice=signup");
});
