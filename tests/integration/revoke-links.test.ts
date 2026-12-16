import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { users } from "@/db/schema";
import { setSuspended } from "@/server/admin/users";
import { changePassword, confirmEmailChange, requestEmailChange } from "@/server/auth/account";
import { getPasswordLink, issuePasswordLink, resetPassword } from "@/server/auth/reset";
import { signup } from "@/server/auth/signup";

afterEach(() => vi.restoreAllMocks());

async function makeUser(username: string, email: string) {
  const r = await signup({ username, password: "password1", email });
  if (!r.ok) throw new Error("signup failed");
  return r.userId;
}

/** 로그에 남은 링크에서 토큰을 꺼낸다(SMTP 없음). */
async function emailLink(userId: string, to: string) {
  const spy = vi.spyOn(console, "info").mockImplementation(() => {});
  const r = await requestEmailChange(userId, to, "password1");
  const link = String(spy.mock.calls.at(-1)?.[1]);
  spy.mockRestore();
  if (!r.ok) throw new Error("request failed");
  return link.split("/verify-email/")[1];
}

async function passwordLink(userId: string, email: string) {
  const spy = vi.spyOn(console, "info").mockImplementation(() => {});
  await issuePasswordLink(userId, email, "reset");
  const link = String(spy.mock.calls.at(-1)?.[1]);
  spy.mockRestore();
  return link.split("/reset/")[1];
}

const status = async (token: string) => (await confirmEmailChange(token)).status;

describe("떠도는 링크 폐기(계정을 되찾은 뒤 옛 링크로 다시 빼앗기지 않게)", () => {
  test("비밀번호 재설정은 대기 중인 이메일 확인 링크를 못 쓰게 한다", async () => {
    const id = await makeUser("jae", "a@b.co");
    const email = await emailLink(id, "evil@b.co");
    const reset = await passwordLink(id, "a@b.co");
    expect((await resetPassword(reset, "password2")).ok).toBe(true);
    expect(await status(email)).toBe("invalid");
    const [u] = await db.select().from(users).where(eq(users.id, id));
    expect(u.email).toBe("a@b.co");
  });

  test("비밀번호 바꾸기는 대기 중인 이메일 확인 링크를 못 쓰게 한다", async () => {
    const id = await makeUser("jae", "a@b.co");
    const email = await emailLink(id, "evil@b.co");
    expect((await changePassword(id, "password1", "password2")).ok).toBe(true);
    expect(await status(email)).toBe("invalid");
  });

  test("계정 멈추기는 대기 중인 이메일 확인 링크를 못 쓰게 하고, 풀어도 되살아나지 않는다", async () => {
    const id = await makeUser("jae", "a@b.co");
    const boss = await makeUser("boss", "boss@b.co");
    await db.update(users).set({ isAdmin: true }).where(eq(users.id, boss));
    const email = await emailLink(id, "evil@b.co");
    await setSuspended({ id: boss, name: "boss" }, id, true);
    await setSuspended({ id: boss, name: "boss" }, id, false);
    expect(await status(email)).toBe("invalid");
  });

  test("멈춘 계정은 (멈춤 뒤에 새로 받은 링크라도) 이메일을 바꿀 수 없다", async () => {
    const id = await makeUser("jae", "a@b.co");
    const email = await emailLink(id, "n@b.co");
    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, id));
    expect(await status(email)).toBe("invalid");
    const [u] = await db.select().from(users).where(eq(users.id, id));
    expect(u.email).toBe("a@b.co");
  });

  test("이메일이 바뀌면 옛 주소로 나간 재설정 링크도 못 쓴다", async () => {
    const id = await makeUser("jae", "a@b.co");
    const reset = await passwordLink(id, "a@b.co");
    const email = await emailLink(id, "n@b.co");
    expect(await status(email)).toBe("ok");
    expect(await getPasswordLink(reset)).toBeNull();
    expect((await resetPassword(reset, "password2")).ok).toBe(false);
  });
});
