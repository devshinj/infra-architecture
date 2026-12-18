import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), redirectToLogin: vi.fn(), notFound: vi.fn() }));
vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/auth/loginRedirect", () => ({ redirectToLogin: mocks.redirectToLogin }));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));

import { requireUserId, resultOf, notFoundTo404 } from "@/server/actionResult";
import { NotFoundError, ValidationError } from "@/server/projects";

class Busy extends Error {}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.notFound.mockImplementation(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
  mocks.redirectToLogin.mockImplementation(async () => {
    throw new Error("NEXT_REDIRECT");
  });
});

describe("requireUserId", () => {
  it("세션이 있으면 id", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1" } });
    await expect(requireUserId()).resolves.toBe("u1");
  });
  it("없으면 redirectToLogin 의 던짐이 그대로 나간다", async () => {
    mocks.auth.mockResolvedValue(null);
    await expect(requireUserId()).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirectToLogin).toHaveBeenCalled();
  });
});

describe("resultOf", () => {
  it("성공은 ok:true 와 펼친 값", async () => {
    await expect(resultOf(async () => ({ id: "a" }))).resolves.toEqual({ ok: true, id: "a" });
  });
  it("ValidationError 는 데이터", async () => {
    await expect(resultOf(async () => { throw new ValidationError("안돼요"); })).resolves.toEqual({ ok: false, error: "안돼요" });
  });
  it("NotFoundError 는 404", async () => {
    await expect(resultOf(async () => { throw new NotFoundError(); })).rejects.toThrow("NEXT_NOT_FOUND");
  });
  it("옵션이 없으면 Busy 는 그대로 던진다, 있으면 데이터", async () => {
    await expect(resultOf(async () => { throw new Busy("바빠요"); })).rejects.toThrow("바빠요");
    await expect(resultOf(async () => { throw new Busy("바빠요"); }, { alsoData: [Busy] })).resolves.toEqual({ ok: false, error: "바빠요" });
  });
  it("다른 오류는 다시 던진다", async () => {
    await expect(resultOf(async () => { throw new Error("boom"); })).rejects.toThrow("boom");
  });
});

describe("notFoundTo404", () => {
  it("NotFoundError 만 404 로, 값은 그대로", async () => {
    await expect(notFoundTo404(async () => 5)).resolves.toBe(5);
    await expect(notFoundTo404(async () => { throw new NotFoundError(); })).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(notFoundTo404(async () => { throw new ValidationError("v"); })).rejects.toThrow("v");
  });
});
