import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { passwordResetTokens, users } from "@/db/schema";
import { attemptLogin, currentSessionVersion } from "@/server/auth/password";
import { requestPasswordReset } from "@/server/auth/reset";
import { MESSAGES } from "@/server/auth/rules";
import { signup } from "@/server/auth/signup";
import { createMcpKey, verifyMcpKey } from "@/server/mcpKeys";

afterEach(() => vi.restoreAllMocks());

async function makeUser(username = "jae", email = "a@b.co") {
  const r = await signup({ username, password: "password1", email });
  if (!r.ok) throw new Error("signup failed");
  return r.userId;
}

const setUser = (id: string, patch: Partial<typeof users.$inferInsert>) =>
  db.update(users).set(patch).where(eq(users.id, id));

describe("멈춘 계정과 마지막 로그인", () => {
  test("문구", () => {
    expect(MESSAGES.accountSuspended).toBe("이 계정은 멈춰 있어요. 관리자에게 문의해 주세요");
  });

  test("멈춘 계정: 맞는 비밀번호면 suspended, 틀리면 credentials", async () => {
    const id = await makeUser();
    await setUser(id, { suspendedAt: new Date() });
    expect(await attemptLogin("jae", "password1", "unknown")).toEqual({ ok: false, reason: "suspended" });
    expect(await attemptLogin("jae", "wrong-pass", "unknown")).toEqual({ ok: false, reason: "credentials" });
  });

  test("비밀번호가 없는 계정은 늘 credentials", async () => {
    const id = await makeUser();
    await setUser(id, { passwordHash: null });
    expect(await attemptLogin("jae", "password1", "unknown")).toEqual({ ok: false, reason: "credentials" });
  });

  test("로그인 성공 때 last_login_at 을 기록한다", async () => {
    const id = await makeUser();
    const [before] = await db.select({ t: users.lastLoginAt }).from(users).where(eq(users.id, id));
    expect(before.t).toBeNull();
    expect((await attemptLogin("jae", "password1", "unknown")).ok).toBe(true);
    const [after] = await db.select({ t: users.lastLoginAt }).from(users).where(eq(users.id, id));
    expect(after.t).toBeInstanceOf(Date);
  });

  test("멈춘 계정은 last_login_at 을 바꾸지 않는다", async () => {
    const id = await makeUser();
    await setUser(id, { suspendedAt: new Date() });
    await attemptLogin("jae", "password1", "unknown");
    const [row] = await db.select({ t: users.lastLoginAt }).from(users).where(eq(users.id, id));
    expect(row.t).toBeNull();
  });

  test("멈춘 계정의 세션 번호는 null(열린 로그인이 끊긴다)", async () => {
    const id = await makeUser();
    expect(await currentSessionVersion(id)).toBe(0);
    await setUser(id, { suspendedAt: new Date() });
    expect(await currentSessionVersion(id)).toBeNull();
    await setUser(id, { suspendedAt: null });
    expect(await currentSessionVersion(id)).toBe(0);
  });

  test("멈춘 계정의 MCP 키는 null, 풀면 같은 키가 다시 된다", async () => {
    const id = await makeUser();
    const { key } = await createMcpKey(id, "k");
    expect(await verifyMcpKey(key)).toBe(id);
    await setUser(id, { suspendedAt: new Date() });
    expect(await verifyMcpKey(key)).toBeNull();
    await setUser(id, { suspendedAt: null });
    expect(await verifyMcpKey(key)).toBe(id);
  });

  test("멈춘 계정의 비밀번호 찾기는 ok 지만 링크를 만들지 않는다", async () => {
    const id = await makeUser();
    await setUser(id, { suspendedAt: new Date() });
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    expect(await requestPasswordReset("a@b.co")).toBe("ok");
    expect(spy).not.toHaveBeenCalled();
    expect(await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, id))).toHaveLength(0);
  });
});
