import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test, vi } from "vitest";

import { db } from "@/db/client";
import { adminActions, authAttempts, diagrams, passwordResetTokens, projects, turnLogs, users } from "@/db/schema";
import {
  ADMIN_MESSAGES,
  countActiveAdmins,
  createAccount,
  deleteInvitedAccount,
  grantAdminByUsername,
  isActiveAdmin,
  listAdminActions,
  listUsers,
  requireAdmin,
  sendPasswordMail,
  setAdmin,
  setSuspended,
  unlockUser,
  type AdminActor,
} from "@/server/admin/users";
import * as rateLimit from "@/server/auth/rateLimit";
import { attemptKey, LIMITS } from "@/server/auth/rateLimit";
import { MESSAGES } from "@/server/auth/rules";
import { signup } from "@/server/auth/signup";
import { NotFoundError, ValidationError } from "@/server/projects";

afterEach(() => vi.restoreAllMocks());

async function makeUser(username: string, opts: { admin?: boolean; suspended?: boolean } = {}) {
  const r = await signup({ username, password: "password1", email: `${username}@b.co` });
  if (!r.ok) throw new Error("signup failed");
  if (opts.admin || opts.suspended) {
    await db
      .update(users)
      .set({ isAdmin: opts.admin ?? false, suspendedAt: opts.suspended ? new Date() : null })
      .where(eq(users.id, r.userId));
  }
  return r.userId;
}

const actorOf = (id: string | null, name: string): AdminActor => ({ id, name });
const actions = () => db.select().from(adminActions);
const quiet = () => vi.spyOn(console, "info").mockImplementation(() => {});

describe("requireAdmin", () => {
  test("관리자가 아니거나 멈춘 관리자는 NotFoundError, 활성 관리자는 {id, name}", async () => {
    const plain = await makeUser("plain");
    const frozen = await makeUser("frozen", { admin: true, suspended: true });
    const boss = await makeUser("boss", { admin: true });
    await expect(requireAdmin(plain)).rejects.toBeInstanceOf(NotFoundError);
    await expect(requireAdmin(frozen)).rejects.toBeInstanceOf(NotFoundError);
    await expect(requireAdmin("not-a-uuid")).rejects.toBeInstanceOf(NotFoundError);
    expect(await requireAdmin(boss)).toEqual({ id: boss, name: "boss" });
    expect(await isActiveAdmin(boss)).toBe(true);
    expect(await isActiveAdmin(plain)).toBe(false);
    expect(await isActiveAdmin(frozen)).toBe(false);
    expect(await isActiveAdmin("not-a-uuid")).toBe(false);
  });
});

describe("listUsers", () => {
  test("숫자·배지·최신순·거르기", async () => {
    const a = await makeUser("alpha", { admin: true });
    const b = await makeUser("bravo", { suspended: true });
    const c = await makeUser("charlie");
    await db.update(users).set({ passwordHash: null }).where(eq(users.id, c));
    await db.update(users).set({ createdAt: new Date("2026-01-01") }).where(eq(users.id, a));
    await db.update(users).set({ createdAt: new Date("2026-02-01") }).where(eq(users.id, b));
    await db.update(users).set({ createdAt: new Date("2026-03-01") }).where(eq(users.id, c));

    const [p1, p2] = await db.insert(projects).values([{ ownerId: a, name: "p1" }, { ownerId: a, name: "p2" }]).returning({ id: projects.id });
    await db.insert(diagrams).values([
      { projectId: p1.id, name: "d1" },
      { projectId: p1.id, name: "d2" },
      { projectId: p2.id, name: "d3" },
    ]);
    const turn = { userId: a, kind: "chat", route: "draw", status: "complete", totalMs: 1 } as const;
    await db.insert(turnLogs).values([
      turn,
      turn,
      { ...turn, createdAt: new Date(Date.now() - 100 * 86_400_000) }, // 90일 밖
      { ...turn, userId: b },
    ]);
    // 잠김: 아이디 실패 기록이 한도 이상
    await db.insert(authAttempts).values(Array.from({ length: LIMITS.loginUser.max }, () => ({ key: attemptKey.loginUser("bravo") })));
    await db.insert(authAttempts).values(Array.from({ length: LIMITS.loginUser.max - 1 }, () => ({ key: attemptKey.loginUser("alpha") })));

    const { rows, total } = await listUsers();
    expect(total).toBe(3);
    expect(rows.map((r) => r.username)).toEqual(["charlie", "bravo", "alpha"]); // 최신순
    const by = Object.fromEntries(rows.map((r) => [r.username, r]));
    expect(by.alpha).toMatchObject({ isAdmin: true, suspended: false, locked: false, hasPassword: true, projects: 2, diagrams: 3, aiTurns90d: 2, email: "alpha@b.co" });
    expect(by.bravo).toMatchObject({ isAdmin: false, suspended: true, locked: true, projects: 0, diagrams: 0, aiTurns90d: 1 });
    expect(by.charlie).toMatchObject({ hasPassword: false, locked: false, lastLoginAt: null });

    const filtered = await listUsers("  BRAV");
    expect(filtered.rows.map((r) => r.username)).toEqual(["bravo"]);
    expect(filtered.total).toBe(1);
    expect((await listUsers("@B.CO")).total).toBe(3); // 이메일 일부, 대소문자 무시
    expect((await listUsers("%")).total).toBe(0); // 와일드카드 문자는 글자 그대로
  });

  test("최대 200줄이고 total 은 전체 수", async () => {
    await db.insert(users).values(Array.from({ length: 205 }, (_, i) => ({ username: `bulk${i}`, email: `bulk${i}@b.co`, passwordHash: "x" })));
    const { rows, total } = await listUsers();
    expect(rows).toHaveLength(200);
    expect(total).toBe(205);
  });
});

describe("멈춤·관리자 변경", () => {
  test("멈추면 세션 번호가 오르고 기록이 남는다, 풀면 unsuspend 기록", async () => {
    const boss = await makeUser("boss", { admin: true });
    const target = await makeUser("target");
    const actor = actorOf(boss, "boss");
    await setSuspended(actor, target, true);
    const [after] = await db.select().from(users).where(eq(users.id, target));
    expect(after.suspendedAt).not.toBeNull();
    expect(after.sessionVersion).toBe(1);
    await setSuspended(actor, target, false);
    const [freed] = await db.select().from(users).where(eq(users.id, target));
    expect(freed.suspendedAt).toBeNull();
    const rows = await actions();
    expect(rows.map((r) => r.action).sort()).toEqual(["suspend", "unsuspend"]);
    expect(rows[0]).toMatchObject({ adminId: boss, adminName: "boss", targetId: target, targetName: "target" });
  });

  test("setAdmin 은 grant_admin·revoke_admin 기록", async () => {
    const boss = await makeUser("boss", { admin: true });
    const target = await makeUser("target");
    const actor = actorOf(boss, "boss");
    await setAdmin(actor, target, true);
    expect((await db.select().from(users).where(eq(users.id, target)))[0].isAdmin).toBe(true);
    await setAdmin(actor, target, false);
    expect((await db.select().from(users).where(eq(users.id, target)))[0].isAdmin).toBe(false);
    expect((await actions()).map((r) => r.action).sort()).toEqual(["grant_admin", "revoke_admin"]);
  });

  test("자기 자신은 멈추거나 관리자에서 뺄 수 없다", async () => {
    const boss = await makeUser("boss", { admin: true });
    await makeUser("other", { admin: true });
    const actor = actorOf(boss, "boss");
    await expect(setSuspended(actor, boss, true)).rejects.toThrow(ADMIN_MESSAGES.self);
    await expect(setAdmin(actor, boss, false)).rejects.toThrow(ValidationError);
    expect(await actions()).toHaveLength(0);
  });

  test("대문자로 바꾼 자기 id 로도 자기 자신을 멈추거나 뺄 수 없다", async () => {
    const boss = await makeUser("boss", { admin: true });
    const actor = actorOf(boss, "boss");
    await expect(setSuspended(actor, boss.toUpperCase(), true)).rejects.toThrow(ADMIN_MESSAGES.self);
    await expect(setAdmin(actor, boss.toUpperCase(), false)).rejects.toThrow(ADMIN_MESSAGES.self);
    // 명령(actor.id null)도 대문자 id 로 마지막 관리자를 뺄 수 없다
    const cli = actorOf(null, "명령");
    await expect(setAdmin(cli, boss.toUpperCase(), false)).rejects.toThrow(ADMIN_MESSAGES.lastAdmin);
    await expect(setSuspended(cli, boss.toUpperCase(), true)).rejects.toThrow(ADMIN_MESSAGES.lastAdmin);
    expect((await db.select().from(users).where(eq(users.id, boss)))[0]).toMatchObject({ isAdmin: true, suspendedAt: null });
  });

  test("마지막 활성 관리자는 해제·멈춤 거절", async () => {
    const boss = await makeUser("boss", { admin: true });
    const frozen = await makeUser("frozen", { admin: true, suspended: true }); // 멈춘 관리자는 세지 않는다
    const actor = actorOf(boss, "boss");
    await expect(setAdmin(actor, frozen, false)).resolves.toBeUndefined(); // 멈춘 사람은 활성이 아니니 빼도 된다
    // 명령(actor.id null)이 마지막 관리자를 해제하려는 경우
    const cli = actorOf(null, "명령");
    await expect(setAdmin(cli, boss, false)).rejects.toThrow(ADMIN_MESSAGES.lastAdmin);
    await expect(setSuspended(cli, boss, true)).rejects.toThrow(ADMIN_MESSAGES.lastAdmin);
    expect((await db.select().from(users).where(eq(users.id, boss)))[0]).toMatchObject({ isAdmin: true, suspendedAt: null });
  });

  test("관리자 둘이 서로를 동시에 해제해도 한 명은 남는다", async () => {
    for (let round = 0; round < 5; round++) {
      await db.delete(users);
      const a = await makeUser("aaa", { admin: true });
      const b = await makeUser("bbb", { admin: true });
      const results = await Promise.allSettled([setAdmin(actorOf(a, "aaa"), b, false), setAdmin(actorOf(b, "bbb"), a, false)]);
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
      expect(rejected.reason).toBeInstanceOf(ValidationError);
      expect(await db.transaction((tx) => countActiveAdmins(tx))).toBe(1);
    }
  });

  test("서로를 동시에 멈춰도 한 명은 남는다", async () => {
    const a = await makeUser("aaa", { admin: true });
    const b = await makeUser("bbb", { admin: true });
    await Promise.allSettled([setSuspended(actorOf(a, "aaa"), b, true), setSuspended(actorOf(b, "bbb"), a, true)]);
    expect(await db.transaction((tx) => countActiveAdmins(tx))).toBe(1);
  });

  test("없는 대상은 NotFoundError", async () => {
    const boss = await makeUser("boss", { admin: true });
    await expect(setSuspended(actorOf(boss, "boss"), "00000000-0000-4000-8000-000000000000", true)).rejects.toBeInstanceOf(NotFoundError);
    await expect(setAdmin(actorOf(boss, "boss"), "nope", true)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("잠김 풀기", () => {
  test("아이디 실패 기록만 지운다(IP 기록은 남음)", async () => {
    const boss = await makeUser("boss", { admin: true });
    const target = await makeUser("target");
    await db.insert(authAttempts).values([
      { key: attemptKey.loginUser("target") },
      { key: attemptKey.loginUser("target") },
      { key: attemptKey.loginIp("1.2.3.4") },
    ]);
    await unlockUser(actorOf(boss, "boss"), target);
    const left = await db.select().from(authAttempts);
    expect(left.map((r) => r.key)).toEqual([attemptKey.loginIp("1.2.3.4")]);
    expect((await actions())[0]).toMatchObject({ action: "unlock", targetName: "target" });
    expect(await actions()).toHaveLength(1);
  });

  test("기록 지우기가 실패하면 unlock 관리 기록도 남지 않는다", async () => {
    const boss = await makeUser("boss", { admin: true });
    const target = await makeUser("target");
    await db.insert(authAttempts).values({ key: attemptKey.loginUser("target") });
    vi.spyOn(rateLimit, "clearAttempts").mockRejectedValue(new Error("boom"));
    await expect(unlockUser(actorOf(boss, "boss"), target)).rejects.toThrow("boom");
    expect(await actions()).toHaveLength(0);
    expect(await db.select().from(authAttempts)).toHaveLength(1);
  });
});

describe("비밀번호 메일", () => {
  test("비밀번호 없으면 invite·있으면 reset, 6번째는 tooManyAttempts, 본인 reset:email 한도와 따로", async () => {
    const boss = await makeUser("boss", { admin: true });
    const invited = await makeUser("invited");
    const normal = await makeUser("normal");
    await db.update(users).set({ passwordHash: null }).where(eq(users.id, invited));
    const actor = actorOf(boss, "boss");
    quiet();

    expect(await sendPasswordMail(actor, invited)).toBe("no_mail_server");
    expect(await sendPasswordMail(actor, normal)).toBe("no_mail_server");
    const purposes = async (id: string) => (await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, id))).map((r) => r.purpose);
    expect(await purposes(invited)).toEqual(["invite"]);
    expect(await purposes(normal)).toEqual(["reset"]);
    expect((await actions()).map((r) => r.action).sort()).toEqual(["send_invite", "send_reset"]);

    for (let i = 0; i < LIMITS.adminMail.max - 1; i++) await sendPasswordMail(actor, normal);
    await expect(sendPasswordMail(actor, normal)).rejects.toThrow(MESSAGES.tooManyAttempts);
    // 다른 대상은 따로 센다
    expect(await sendPasswordMail(actor, invited)).toBe("no_mail_server");
    // 본인 재설정 요청 한도(reset:email)와 섞이지 않는다
    expect(await db.select().from(authAttempts).where(eq(authAttempts.key, attemptKey.resetEmail("normal@b.co")))).toHaveLength(0);
    expect(await db.select().from(authAttempts).where(eq(authAttempts.key, attemptKey.adminMail(normal)))).toHaveLength(LIMITS.adminMail.max);
  });

  test("멈춘 계정에도 보낼 수 있다(관리자 판단) — 없는 대상만 NotFoundError", async () => {
    const boss = await makeUser("boss", { admin: true });
    await expect(sendPasswordMail(actorOf(boss, "boss"), "00000000-0000-4000-8000-000000000000")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("계정 만들기·지우기", () => {
  test("' Jae ' → jae, 비밀번호 없음, 초대 링크 72시간, 중복은 가입과 같은 문구", async () => {
    const boss = await makeUser("boss", { admin: true });
    const actor = actorOf(boss, "boss");
    quiet();
    const { userId, mail } = await createAccount(actor, { username: " Jae ", email: " Jae@B.co " });
    expect(mail).toBe("no_mail_server");
    const [row] = await db.select().from(users).where(eq(users.id, userId));
    expect(row).toMatchObject({ username: "jae", email: "jae@b.co", passwordHash: null });
    const [token] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, userId));
    expect(token.purpose).toBe("invite");
    expect(Math.abs((token.expiresAt.getTime() - Date.now()) / 3_600_000 - 72)).toBeLessThan(1 / 60);
    expect((await actions()).find((r) => r.action === "create_account")).toMatchObject({ targetName: "jae", targetId: userId });

    await expect(createAccount(actor, { username: "JAE", email: "other@b.co" })).rejects.toThrow(MESSAGES.usernameTaken);
    await expect(createAccount(actor, { username: "other", email: "jae@b.co" })).rejects.toThrow(MESSAGES.emailTaken);
    await expect(createAccount(actor, { username: "x", email: "other@b.co" })).rejects.toThrow(ValidationError);
    await expect(createAccount(actor, { username: "okname", email: "bad" })).rejects.toThrow(ValidationError);
  });

  test("동시에 같은 아이디로 만들면 한 쪽만 만들어지고 다른 쪽은 ValidationError", async () => {
    const boss = await makeUser("boss", { admin: true });
    quiet();
    const results = await Promise.allSettled([
      createAccount(actorOf(boss, "boss"), { username: "dup", email: "dup1@b.co" }),
      createAccount(actorOf(boss, "boss"), { username: "dup", email: "dup2@b.co" }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((results.find((r) => r.status === "rejected") as PromiseRejectedResult).reason).toBeInstanceOf(ValidationError);
  });

  test("deleteInvitedAccount: 비밀번호 없는 계정만 지우고 초대 링크도 사라진다", async () => {
    const boss = await makeUser("boss", { admin: true });
    const actor = actorOf(boss, "boss");
    quiet();
    const { userId } = await createAccount(actor, { username: "guest", email: "guest@b.co" });
    await deleteInvitedAccount(actor, userId);
    expect(await db.select().from(users).where(eq(users.id, userId))).toHaveLength(0);
    expect(await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.userId, userId))).toHaveLength(0);
    expect((await actions()).find((r) => r.action === "delete_invited")).toMatchObject({ targetName: "guest", targetId: null });

    // 초대만 받은 유일한 활성 관리자는 지울 수 없다(대문자 id 로도)
    quiet();
    const { userId: invitedAdmin } = await createAccount(actor, { username: "invadmin", email: "inv@b.co" });
    await grantAdminByUsername("invadmin");
    await db.update(users).set({ isAdmin: false }).where(eq(users.id, boss));
    await expect(deleteInvitedAccount(actor, invitedAdmin.toUpperCase())).rejects.toThrow(ADMIN_MESSAGES.lastAdmin);
    expect(await db.select().from(users).where(eq(users.id, invitedAdmin))).toHaveLength(1);
    await db.update(users).set({ isAdmin: true }).where(eq(users.id, boss)); // 다른 활성 관리자가 있으면 지울 수 있다
    await deleteInvitedAccount(actor, invitedAdmin);
    expect(await db.select().from(users).where(eq(users.id, invitedAdmin))).toHaveLength(0);

    const normal = await makeUser("normal");
    await expect(deleteInvitedAccount(actor, normal)).rejects.toThrow(ADMIN_MESSAGES.hasPassword);
    expect(await db.select().from(users).where(eq(users.id, normal))).toHaveLength(1);
    await expect(deleteInvitedAccount(actor, "00000000-0000-4000-8000-000000000000")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("관리 기록", () => {
  test("최근 50개, 최신순, 관리자가 지워져도 이름이 남는다", async () => {
    const boss = await makeUser("boss", { admin: true });
    const target = await makeUser("target");
    const actor = actorOf(boss, "boss");
    for (let i = 0; i < 52; i++) await unlockUser(actor, target);
    const list = await listAdminActions();
    expect(list).toHaveLength(50);
    expect(list[0].at.getTime()).toBeGreaterThanOrEqual(list[49].at.getTime());
    expect(await listAdminActions(3)).toHaveLength(3);

    await db.delete(users).where(eq(users.id, boss));
    const after = await listAdminActions();
    expect(after[0]).toMatchObject({ adminName: "boss", targetName: "target", action: "unlock" });
  });
});

describe("grantAdminByUsername", () => {
  test("관리자로 만들고 멈춤도 풀며 기록은 '명령', 없는 아이디는 NotFoundError", async () => {
    const frozen = await makeUser("frozen", { suspended: true });
    expect(await grantAdminByUsername(" Frozen ")).toEqual({ unsuspended: true });
    const [row] = await db.select().from(users).where(eq(users.id, frozen));
    expect(row).toMatchObject({ isAdmin: true, suspendedAt: null });
    const log = await actions();
    expect(log.map((r) => r.action).sort()).toEqual(["grant_admin", "unsuspend"]);
    expect(log.every((r) => r.adminName === "명령" && r.adminId === null)).toBe(true);

    const plain = await makeUser("plain");
    expect(await grantAdminByUsername("plain")).toEqual({ unsuspended: false });
    expect((await db.select().from(users).where(eq(users.id, plain)))[0].isAdmin).toBe(true);
    await expect(grantAdminByUsername("ghost")).rejects.toBeInstanceOf(NotFoundError);
  });
});
