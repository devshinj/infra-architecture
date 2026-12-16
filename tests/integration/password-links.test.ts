import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { passwordResetTokens, users } from "@/db/schema";
import { attemptLogin } from "@/server/auth/password";
import { getPasswordLink, issuePasswordLink, requestPasswordReset, resetPassword } from "@/server/auth/reset";
import { INVITE_TTL_HOURS, RESET_TTL_HOURS } from "@/server/auth/rules";
import { signup } from "@/server/auth/signup";

afterEach(() => vi.restoreAllMocks());

async function makeUser(username = "jae", email = "a@b.co") {
  const r = await signup({ username, password: "password1", email });
  if (!r.ok) throw new Error("signup failed");
  return r.userId;
}

/** 링크를 만들고(SMTP 없음) 로그에 남은 토큰을 꺼낸다. */
async function issue(userId: string, purpose: "reset" | "invite", email = "a@b.co") {
  const spy = vi.spyOn(console, "info").mockImplementation(() => {});
  const outcome = await issuePasswordLink(userId, email, purpose);
  const link = String(spy.mock.calls.at(-1)?.[1]);
  spy.mockRestore();
  return { outcome, token: link.split("/reset/")[1] };
}

const hoursLeft = async (userId: string) => {
  const [row] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
  return (row.expiresAt.getTime() - Date.now()) / 3_600_000;
};

describe("비밀번호 링크", () => {
  test("초대 링크는 72시간, 재설정 링크는 1시간 유효", async () => {
    expect(INVITE_TTL_HOURS).toBe(72);
    const a = await makeUser("jae", "a@b.co");
    await issue(a, "invite");
    expect(Math.abs((await hoursLeft(a)) - 72)).toBeLessThan(1 / 60);
    const b = await makeUser("kim", "k@b.co");
    await issue(b, "reset", "k@b.co");
    expect(Math.abs((await hoursLeft(b)) - RESET_TTL_HOURS)).toBeLessThan(1 / 60);
  });

  test("getPasswordLink 는 purpose 를 돌려주고, 쓴 링크·만료 링크·계정을 지운 뒤의 링크는 null", async () => {
    const id = await makeUser();
    const inv = await issue(id, "invite");
    expect(await getPasswordLink(inv.token)).toEqual({ purpose: "invite" });
    expect(await getPasswordLink("nope")).toBeNull();
    expect((await resetPassword(inv.token, "password2")).ok).toBe(true);
    expect(await getPasswordLink(inv.token)).toBeNull(); // 쓴 링크

    const rst = await issue(id, "reset");
    expect(await getPasswordLink(rst.token)).toEqual({ purpose: "reset" });
    await db.update(passwordResetTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(passwordResetTokens.userId, id));
    expect(await getPasswordLink(rst.token)).toBeNull(); // 만료

    const other = await makeUser("kim", "k@b.co");
    const t = await issue(other, "invite", "k@b.co");
    await db.delete(users).where(eq(users.id, other));
    expect(await getPasswordLink(t.token)).toBeNull(); // 계정 삭제
  });

  test("초대 링크로 비밀번호를 정하면 로그인된다(한 번만)", async () => {
    const id = await makeUser();
    await db.update(users).set({ passwordHash: null }).where(eq(users.id, id));
    const { token } = await issue(id, "invite");
    expect((await resetPassword(token, "password1")).ok).toBe(true);
    expect((await attemptLogin("jae", "password1", "unknown")).ok).toBe(true);
    expect(await resetPassword(token, "password3")).toMatchObject({ ok: false, reason: "token" });
  });

  test("SMTP 가 없으면 no_mail_server 이고 링크는 [reset-link] 로그에만", async () => {
    const id = await makeUser();
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    expect(await issuePasswordLink(id, "a@b.co", "invite")).toBe("no_mail_server");
    expect(spy.mock.calls.at(-1)?.[0]).toBe("[reset-link]");
    expect(String(spy.mock.calls.at(-1)?.[1])).toContain("/reset/");
  });

  test("defer 가 있고 SMTP 가 없으면 미루지 않고 바로 no_mail_server", async () => {
    const id = await makeUser();
    vi.spyOn(console, "info").mockImplementation(() => {});
    const defer = vi.fn();
    expect(await issuePasswordLink(id, "a@b.co", "reset", defer)).toBe("no_mail_server");
    expect(defer).not.toHaveBeenCalled();
  });

  test("멈춘 계정은 재설정을 요청해도 링크가 만들어지지 않는다", async () => {
    const id = await makeUser();
    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, id));
    expect(await requestPasswordReset("a@b.co")).toBe("ok");
    expect(await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, id))).toHaveLength(0);
  });
});

describe("메일 서버가 있을 때", () => {
  async function setup(sendMail: ReturnType<typeof vi.fn>) {
    vi.resetModules();
    vi.doMock("@/env", async (orig) => ({ env: { ...(await orig<typeof import("@/env")>()).env, SMTP_HOST: "smtp.invalid" } }));
    vi.doMock("@/server/auth/mailer", () => ({ sendMail }));
    const { signup: su } = await import("@/server/auth/signup");
    const mod = await import("@/server/auth/reset");
    const r = await su({ username: "jae", password: "password1", email: "a@b.co" });
    if (!r.ok) throw new Error("signup failed");
    return { userId: r.userId, issue: mod.issuePasswordLink };
  }
  afterEach(() => {
    vi.doUnmock("@/env");
    vi.doUnmock("@/server/auth/mailer");
  });

  test("defer: 발송은 미뤄지고 sent, 작업을 돌리면 재설정 제목으로 보낸다", async () => {
    const sendMail = vi.fn().mockResolvedValue(undefined);
    const { userId, issue } = await setup(sendMail);
    const tasks: Array<() => Promise<void>> = [];
    expect(await issue(userId, "a@b.co", "reset", (t) => tasks.push(t))).toBe("sent");
    expect(tasks).toHaveLength(1);
    expect(sendMail).not.toHaveBeenCalled();
    await tasks[0]();
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][1]).toBe("InfraSketch 비밀번호 재설정");
  });

  test("초대 메일: 제목, 아이디, 72시간", async () => {
    const sendMail = vi.fn().mockResolvedValue(undefined);
    const { userId, issue } = await setup(sendMail);
    expect(await issue(userId, "a@b.co", "invite")).toBe("sent");
    const [to, subject, body] = sendMail.mock.calls[0];
    expect(to).toBe("a@b.co");
    expect(subject).toBe("InfraSketch 계정이 만들어졌어요");
    expect(body).toContain("jae");
    expect(body).toContain("72시간");
  });

  test("sendMail 이 실패하면 failed 이고 오류 로그에 링크가 없다", async () => {
    const sendMail = vi.fn().mockRejectedValue(new Error("smtp down"));
    const { userId, issue } = await setup(sendMail);
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await issue(userId, "a@b.co", "invite")).toBe("failed");
    expect(errSpy).toHaveBeenCalled();
    expect(JSON.stringify(errSpy.mock.calls)).not.toContain("/reset/");
  });
});
