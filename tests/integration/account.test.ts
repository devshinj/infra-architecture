import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { authAttempts, diagrams, emailChangeTokens, guideRuns, mcpKeys, projects, turnLogs, users } from "@/db/schema";
import { attemptLogin } from "@/server/auth/password";
import { attemptKey, LIMITS } from "@/server/auth/rateLimit";
import { EMAIL_CHANGE_TTL_HOURS, MESSAGES } from "@/server/auth/rules";
import { signup } from "@/server/auth/signup";
import bcrypt from "bcryptjs";

import { FAKE_HASH } from "@/server/auth/password";
import { changePassword, confirmEmailChange, deleteAccount, getEmailChangeLink, requestEmailChange } from "@/server/auth/account";

afterEach(() => vi.restoreAllMocks());

async function makeUser(username = "jae", email = "a@b.co") {
  const r = await signup({ username, password: "password1", email });
  if (!r.ok) throw new Error("signup failed");
  return r.userId;
}

/** 이메일 바꾸기를 요청하고(SMTP 없음) 로그에 남은 토큰을 꺼낸다. */
async function request(userId: string, email: string, password = "password1") {
  const spy = vi.spyOn(console, "info").mockImplementation(() => {});
  const result = await requestEmailChange(userId, email, password);
  const link = spy.mock.calls.at(-1)?.[1];
  spy.mockRestore();
  return { result, token: typeof link === "string" ? link.split("/verify-email/")[1] : "" };
}

describe("changePassword", () => {
  test("틀린 지금 비밀번호는 current, 맞으면 세션 번호 +1·새 비밀번호로 로그인·MCP 키 그대로", async () => {
    const id = await makeUser();
    await db.insert(mcpKeys).values({ userId: id, name: "k", prefix: "p", hash: "h1" });
    const [before] = await db.select().from(users).where(eq(users.id, id));

    expect(await changePassword(id, "wrong-pass", "password2")).toMatchObject({ ok: false, field: "current" });
    expect(await changePassword(id, "password1", "short")).toMatchObject({ ok: false, field: "password" });

    expect(await changePassword(id, "password1", "password2")).toEqual({ ok: true, username: "jae" });
    const [after] = await db.select().from(users).where(eq(users.id, id));
    expect(after.sessionVersion).toBe(before.sessionVersion + 1);
    expect((await attemptLogin("jae", "password2", "unknown")).ok).toBe(true);
    expect((await attemptLogin("jae", "password1", "unknown")).ok).toBe(false);
    expect(await db.select().from(mcpKeys).where(eq(mcpKeys.userId, id))).toHaveLength(1);
  });

  test("지금 비밀번호 확인도 아이디 실패 한도를 센다", async () => {
    const id = await makeUser();
    for (let i = 0; i < LIMITS.loginUser.max; i++) {
      expect(await changePassword(id, "wrong-pass", "password2")).toMatchObject({ field: "current" });
    }
    // 한도를 넘으면 맞는 비밀번호도 확인하지 않는다.
    expect(await changePassword(id, "password1", "password2")).toEqual({ ok: false, field: "form", message: MESSAGES.tooManyAttempts });
    expect((await attemptLogin("jae", "password1", "unknown")).ok).toBe(false);
  });

  test("비밀번호가 없는 계정은 링크로 먼저 정하라는 안내", async () => {
    const id = await makeUser();
    await db.update(users).set({ passwordHash: null }).where(eq(users.id, id));
    expect(await changePassword(id, "anything", "password2")).toEqual({
      ok: false,
      field: "form",
      message: "메일의 링크로 비밀번호를 먼저 정해 주세요",
    });
  });
});

describe("requestEmailChange / confirmEmailChange", () => {
  test("requestEmailChange: 새 주소로 링크(24시간), 이전 링크는 못 씀, 1시간 4번째는 tooManyAttempts", async () => {
    expect(EMAIL_CHANGE_TTL_HOURS).toBe(24);
    const id = await makeUser();
    const first = await request(id, "n1@b.co");
    expect(first.result).toEqual({ ok: true, mail: "no_mail_server" });
    const [row] = await db.select().from(emailChangeTokens).where(eq(emailChangeTokens.userId, id));
    expect(Math.abs((row.expiresAt.getTime() - Date.now()) / 3_600_000 - 24)).toBeLessThan(1 / 60);
    expect(row.newEmail).toBe("n1@b.co");

    const second = await request(id, " N2@b.co ");
    expect(second.result.ok).toBe(true);
    expect((await confirmEmailChange(first.token)).status).toBe("invalid"); // 이전 링크
    expect((await confirmEmailChange(second.token)).status).toBe("ok");
    const [u] = await db.select().from(users).where(eq(users.id, id));
    expect(u.email).toBe("n2@b.co");

    expect((await request(id, "n3@b.co")).result.ok).toBe(true);
    expect((await request(id, "n4@b.co")).result).toEqual({ ok: false, field: "form", message: MESSAGES.tooManyAttempts });
  });

  test("requestEmailChange: 형식·같은 주소·중복·틀린 비밀번호", async () => {
    const id = await makeUser();
    await makeUser("kim", "k@b.co");
    expect(await requestEmailChange(id, "nope", "password1")).toMatchObject({ ok: false, field: "email" });
    expect(await requestEmailChange(id, "A@b.co", "password1")).toEqual({ ok: false, field: "email", message: "지금 쓰는 이메일이에요" });
    expect(await requestEmailChange(id, "k@b.co", "password1")).toEqual({ ok: false, field: "email", message: "쓸 수 없는 주소예요" });
    expect(await requestEmailChange(id, "n@b.co", "wrong-pass")).toMatchObject({ ok: false, field: "password" });
    expect(await db.select().from(emailChangeTokens).where(eq(emailChangeTokens.userId, id))).toHaveLength(0);
  });

  test("confirmEmailChange: 한 번만 ok, 만료·쓴 링크는 invalid, 그사이 남이 그 주소로 가입했으면 taken", async () => {
    const id = await makeUser();
    const a = await request(id, "n1@b.co");
    expect((await confirmEmailChange(a.token)).status).toBe("ok");
    expect((await confirmEmailChange(a.token)).status).toBe("invalid");
    expect((await confirmEmailChange("nope")).status).toBe("invalid");

    const b = await request(id, "n2@b.co");
    await db.update(emailChangeTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(emailChangeTokens.userId, id));
    expect((await confirmEmailChange(b.token)).status).toBe("invalid");

    const c = await request(id, "n3@b.co");
    await makeUser("kim", "n3@b.co");
    expect((await confirmEmailChange(c.token)).status).toBe("taken");
    const [u] = await db.select().from(users).where(eq(users.id, id));
    expect(u.email).toBe("n1@b.co");
  });

  test("confirmEmailChange 는 링크 주인 계정만 바꾼다(다른 계정 무관)", async () => {
    const a = await makeUser("jae", "a@b.co");
    const b = await makeUser("kim", "k@b.co");
    const t = await request(a, "new@b.co");
    expect((await confirmEmailChange(t.token)).status).toBe("ok");
    const [ua] = await db.select().from(users).where(eq(users.id, a));
    const [ub] = await db.select().from(users).where(eq(users.id, b));
    expect(ua.email).toBe("new@b.co");
    expect(ub.email).toBe("k@b.co");
  });
});

describe("getEmailChangeLink (열기만 해서는 바뀌지 않는다)", () => {
  test("쓸 수 있는 링크면 새 주소를 보여 주고 쓰지 않는다. 쓴 링크·만료·없는 링크·멈춘 계정은 null", async () => {
    const id = await makeUser();
    const t = await request(id, "n@b.co");
    expect(await getEmailChangeLink(t.token)).toEqual({ newEmail: "n@b.co" });
    expect(await getEmailChangeLink(t.token)).toEqual({ newEmail: "n@b.co" }); // 몇 번을 봐도 그대로
    const [still] = await db.select().from(users).where(eq(users.id, id));
    expect(still.email).toBe("a@b.co");
    expect(await getEmailChangeLink("nope")).toBeNull();

    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, id));
    expect(await getEmailChangeLink(t.token)).toBeNull();
    await db.update(users).set({ suspendedAt: null }).where(eq(users.id, id));

    expect(await confirmEmailChange(t.token)).toEqual({ status: "ok", userId: id });
    expect(await getEmailChangeLink(t.token)).toBeNull();

    const u = await request(id, "m@b.co");
    await db.update(emailChangeTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(emailChangeTokens.userId, id));
    expect(await getEmailChangeLink(u.token)).toBeNull();
  });
});

test("가짜 비밀번호 해시는 cost 12 이고 아무 비밀번호와도 맞지 않는다", async () => {
  expect(bcrypt.getRounds(FAKE_HASH)).toBe(12);
  expect(await bcrypt.compare("password1", FAKE_HASH)).toBe(false);
});

describe("메일 서버가 있을 때", () => {
  afterEach(() => {
    vi.doUnmock("@/env");
    vi.doUnmock("@/server/auth/mailer");
  });

  test("확인 메일은 새 주소로, 확인되면 옛 주소로 알림을 보낸다(실패는 삼킨다)", async () => {
    const sendMail = vi.fn().mockResolvedValue(undefined);
    vi.resetModules();
    vi.doMock("@/env", async (orig) => ({ env: { ...(await orig<typeof import("@/env")>()).env, SMTP_HOST: "smtp.invalid" } }));
    vi.doMock("@/server/auth/mailer", () => ({ sendMail }));
    const { signup: su } = await import("@/server/auth/signup");
    const mod = await import("@/server/auth/account");
    const r = await su({ username: "jae", password: "password1", email: "a@b.co" });
    if (!r.ok) throw new Error("signup failed");

    const tasks: Array<() => Promise<void>> = [];
    expect(await mod.requestEmailChange(r.userId, "n@b.co", "password1", (t) => tasks.push(t))).toEqual({ ok: true, mail: "sent" });
    expect(sendMail).not.toHaveBeenCalled();
    await tasks[0]();
    const [to, subject, body] = sendMail.mock.calls[0];
    expect(to).toBe("n@b.co");
    expect(subject).toBe("InfraSketch 이메일 확인");
    expect(body).toContain("/verify-email/");
    const token = String(body).split("/verify-email/")[1].split(/\s/)[0];

    sendMail.mockRejectedValueOnce(new Error("smtp down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const notices: Array<() => Promise<void>> = [];
    expect((await mod.confirmEmailChange(token, (t) => notices.push(t))).status).toBe("ok");
    expect(sendMail).toHaveBeenCalledTimes(1); // 옛 주소 알림은 응답 뒤로 미뤄진다
    await notices[0]();
    expect(sendMail.mock.calls[1][0]).toBe("a@b.co");
    expect(sendMail.mock.calls[1][1]).toBe("InfraSketch 이메일이 바뀌었어요");
  });
});

describe("deleteAccount", () => {
  test("' JAE ' 입력도 일치로 본다, 지운 뒤 projects·diagrams·mcp_keys·guide_runs·turn_logs 에 그 계정 행 0", async () => {
    const id = await makeUser();
    const other = await makeUser("kim", "k@b.co");
    const [p] = await db.insert(projects).values({ ownerId: id, name: "p" }).returning({ id: projects.id });
    const [d] = await db.insert(diagrams).values({ projectId: p.id, name: "d" }).returning({ id: diagrams.id });
    await db.insert(guideRuns).values({ diagramId: d.id, guideId: "g" });
    await db.insert(mcpKeys).values({ userId: id, name: "k", prefix: "p", hash: "h2" });
    await db.insert(turnLogs).values([id, other].map((userId) => ({ userId, kind: "chat", route: "draw", status: "complete", totalMs: 1 }) as const));
    await db.insert(projects).values({ ownerId: other, name: "keep" });

    expect(await deleteAccount(id, "kim", "password1")).toEqual({ ok: false, field: "confirm", message: "아이디가 맞지 않아요" });
    expect(await deleteAccount(id, " JAE ", "wrong-pass")).toMatchObject({ ok: false, field: "password" });
    expect(await deleteAccount(id, " JAE ", "password1")).toEqual({ ok: true });

    expect(await db.select().from(users).where(eq(users.id, id))).toHaveLength(0);
    expect(await db.select().from(projects).where(eq(projects.ownerId, id))).toHaveLength(0);
    expect(await db.select().from(diagrams).where(eq(diagrams.id, d.id))).toHaveLength(0);
    expect(await db.select().from(guideRuns).where(eq(guideRuns.diagramId, d.id))).toHaveLength(0);
    expect(await db.select().from(mcpKeys).where(eq(mcpKeys.userId, id))).toHaveLength(0);
    expect(await db.select().from(turnLogs).where(eq(turnLogs.userId, id))).toHaveLength(0);
    expect(await db.select().from(turnLogs).where(eq(turnLogs.userId, other))).toHaveLength(1);
    expect(await db.select().from(projects).where(eq(projects.ownerId, other))).toHaveLength(1);
  });

  test("마지막 활성 관리자는 거절, 다른 활성 관리자가 있으면 탈퇴된다", async () => {
    const id = await makeUser();
    await db.update(users).set({ isAdmin: true }).where(eq(users.id, id));
    expect(await deleteAccount(id, "jae", "password1")).toEqual({ ok: false, field: "form", message: "다른 관리자를 먼저 지정해 주세요" });
    expect(await db.select().from(users).where(eq(users.id, id))).toHaveLength(1);

    const other = await makeUser("kim", "k@b.co");
    await db.update(users).set({ isAdmin: true }).where(eq(users.id, other));
    expect(await deleteAccount(id, "jae", "password1")).toEqual({ ok: true });
  });

  test("비밀번호 확인 실패는 아이디 실패 한도를 센다", async () => {
    const id = await makeUser();
    await deleteAccount(id, "jae", "wrong-pass");
    const rows = await db.select().from(authAttempts).where(eq(authAttempts.key, attemptKey.loginUser("jae")));
    expect(rows).toHaveLength(1);
  });
});
