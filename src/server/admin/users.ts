import { and, asc, count, desc, eq, gt, ilike, inArray, isNull, or, sql } from "drizzle-orm";

import { db, type Tx } from "@/db/client";
import { adminActions, authAttempts, users, type AdminActionKind } from "@/db/schema";
import { attemptKey, claimAttempt, clearAttempts, LIMITS } from "@/server/auth/rateLimit";
import { revokePendingLinks } from "@/server/auth/links";
import { issuePasswordLink, type Defer, type MailOutcome } from "@/server/auth/reset";
import { checkEmail, checkUsername, MESSAGES, normalizeEmail, normalizeUsername } from "@/server/auth/rules";
import { assertUuid, NotFoundError, ValidationError } from "@/server/projects";

/** 관리 일을 한 쪽. 화면에서는 관리자 계정, 명령(scripts/admin-grant.ts)에서는 `{ id: null, name: "명령" }`. */
export type AdminActor = { id: string | null; name: string };

export const ADMIN_MESSAGES = {
  self: "자기 계정은 멈추거나 관리자에서 뺄 수 없어요",
  lastAdmin: "활성 관리자가 한 명은 있어야 해요",
  hasPassword: "이미 비밀번호를 정한 계정이라 지울 수 없어요",
} as const;

const COMMAND_ACTOR: AdminActor = { id: null, name: "명령" };
const LIST_MAX = 200;
const AI_TURN_DAYS = 90;

/** 지금 이 사용자가 활성 관리자(관리자이고 멈추지 않음)면 id·이름을 돌려주고, 아니면 NotFoundError(관리 화면이 있다는 것도 알리지 않는다). */
export async function requireAdmin(userId: string): Promise<AdminActor & { id: string }> {
  assertUuid(userId);
  const [row] = await db
    .select({ id: users.id, name: users.username })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.isAdmin, true), isNull(users.suspendedAt)))
    .limit(1);
  if (!row) throw new NotFoundError();
  return row;
}

/** 던지지 않고 묻는 꼴(사이드바에서 관리 메뉴를 보일지 정할 때). */
export async function isActiveAdmin(userId: string): Promise<boolean> {
  try {
    await requireAdmin(userId);
    return true;
  } catch {
    return false;
  }
}

/** 활성 관리자 행을 잠그고(id 순으로 — 서로 기다리다 멈추지 않게) id 를 돌려준다. 호출한 트랜잭션이 끝날 때까지 다른 변경은 기다린다. */
async function lockActiveAdmins(tx: Tx): Promise<string[]> {
  const rows = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.isAdmin, true), isNull(users.suspendedAt)))
    .orderBy(asc(users.id))
    .for("update");
  return rows.map((r) => r.id);
}

/** 활성 관리자 수(행을 잠근다). 탈퇴처럼 관리자를 줄일 수 있는 일이 같은 트랜잭션에서 부른다. */
export async function countActiveAdmins(tx: Tx): Promise<number> {
  return (await lockActiveAdmins(tx)).length;
}

/** UUID 는 대소문자를 가리지 않고 받아 주지만 DB 가 돌려주는 id 는 소문자다. 비교하는 곳이 어긋나지 않게 소문자로 맞춘다. */
function canonicalId(id: string): string {
  assertUuid(id);
  return id.toLowerCase();
}

type Target = { id: string; username: string; isAdmin: boolean; suspendedAt: Date | null };

async function findTarget(tx: Tx, targetId: string): Promise<Target> {
  const [row] = await tx
    .select({ id: users.id, username: users.username, isAdmin: users.isAdmin, suspendedAt: users.suspendedAt })
    .from(users)
    .where(eq(users.id, targetId))
    .limit(1);
  if (!row) throw new NotFoundError();
  return row;
}

async function record(
  tx: Tx,
  actor: AdminActor,
  target: { id: string | null; name: string },
  action: AdminActionKind,
  detail?: Record<string, unknown>,
): Promise<void> {
  await tx.insert(adminActions).values({
    adminId: actor.id,
    adminName: actor.name,
    targetId: target.id,
    targetName: target.name,
    action,
    detail: detail ?? null,
  });
}

/**
 * 활성 관리자를 줄이는 변경(멈추기·관리자에서 빼기)이 끝난 뒤에도 한 명 이상 남는지 본다.
 * 활성 관리자 행을 잠근 뒤에 세므로, 둘이 동시에 서로를 빼려 해도 늦게 온 쪽은 앞선 쪽의 결과를 보고 거절된다.
 */
async function assertAnotherActiveAdmin(tx: Tx, targetId: string): Promise<void> {
  const locked = await lockActiveAdmins(tx);
  if (locked.includes(targetId) && locked.length <= 1) throw new ValidationError(ADMIN_MESSAGES.lastAdmin);
}

export async function setSuspended(actor: AdminActor, rawId: string, suspended: boolean): Promise<void> {
  const targetId = canonicalId(rawId);
  if (suspended && actor.id?.toLowerCase() === targetId) throw new ValidationError(ADMIN_MESSAGES.self);
  await db.transaction(async (tx) => {
    // 잠금 순서를 하나로 맞춘다: 활성 관리자 행 → 대상 행.
    if (suspended) await assertAnotherActiveAdmin(tx, targetId);
    const target = await findTarget(tx, targetId);
    if ((target.suspendedAt !== null) === suspended) return; // 이미 그 상태
    await tx
      .update(users)
      .set(
        suspended
          ? { suspendedAt: new Date(), sessionVersion: sql`${users.sessionVersion} + 1` } // 열려 있는 로그인을 끊는다
          : { suspendedAt: null },
      )
      .where(eq(users.id, target.id));
    // 멈추는 동안 나가 있던 이메일 확인 링크로 주소를 바꿔 계정을 가로채지 못하게 한다.
    if (suspended) await revokePendingLinks(tx, target.id, ["email"]);
    await record(tx, actor, { id: target.id, name: target.username }, suspended ? "suspend" : "unsuspend");
  });
}

export async function setAdmin(actor: AdminActor, rawId: string, isAdmin: boolean): Promise<void> {
  const targetId = canonicalId(rawId);
  if (!isAdmin && actor.id?.toLowerCase() === targetId) throw new ValidationError(ADMIN_MESSAGES.self);
  await db.transaction(async (tx) => {
    if (!isAdmin) await assertAnotherActiveAdmin(tx, targetId);
    const target = await findTarget(tx, targetId);
    if (target.isAdmin === isAdmin) return;
    await tx.update(users).set({ isAdmin }).where(eq(users.id, target.id));
    await record(tx, actor, { id: target.id, name: target.username }, isAdmin ? "grant_admin" : "revoke_admin");
  });
}

/** 로그인 실패로 잠긴 계정을 푼다(그 아이디의 실패 기록만 지운다 — IP 기록은 그대로). */
export async function unlockUser(actor: AdminActor, rawId: string): Promise<void> {
  const targetId = canonicalId(rawId);
  const target = await db.transaction(async (tx) => {
    const t = await findTarget(tx, targetId);
    await record(tx, actor, { id: t.id, name: t.username }, "unlock");
    return t;
  });
  await clearAttempts(attemptKey.loginUser(target.username));
}

/**
 * 그 계정에 비밀번호 링크 메일을 보낸다. 비밀번호가 아직 없으면 초대, 있으면 재설정.
 * 링크는 돌려주지 않는다(메일 서버가 없으면 앱 로그에만 남는다).
 */
export async function sendPasswordMail(actor: AdminActor, rawId: string, defer?: Defer): Promise<MailOutcome> {
  const targetId = canonicalId(rawId);
  const [target] = await db
    .select({ id: users.id, username: users.username, email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, targetId))
    .limit(1);
  if (!target) throw new NotFoundError();

  const claim = await claimAttempt({ key: attemptKey.adminMail(target.id), limit: LIMITS.adminMail });
  if (claim.limited) throw new ValidationError(MESSAGES.tooManyAttempts);

  const invite = target.passwordHash === null;
  const outcome = await issuePasswordLink(target.id, target.email, invite ? "invite" : "reset", defer);
  await db.transaction((tx) => record(tx, actor, { id: target.id, name: target.username }, invite ? "send_invite" : "send_reset"));
  return outcome;
}

const errorCode = (e: unknown): { code?: string; constraint?: string } => {
  const err = e as { code?: string; constraint_name?: string; cause?: { code?: string; constraint_name?: string } };
  return { code: err.code ?? err.cause?.code, constraint: err.constraint_name ?? err.cause?.constraint_name };
};

/** 비밀번호 없는 계정을 만들고 초대 링크를 보낸다. 이름·주소 규칙과 문구는 가입과 같다(가입 IP 한도는 세지 않는다). */
export async function createAccount(
  actor: AdminActor,
  input: { username: string; email: string },
  defer?: Defer,
): Promise<{ userId: string; mail: MailOutcome }> {
  const username = normalizeUsername(input.username);
  const email = normalizeEmail(input.email);
  const problem = checkUsername(username) ?? checkEmail(email);
  if (problem) throw new ValidationError(problem);

  const [sameName] = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1);
  if (sameName) throw new ValidationError(MESSAGES.usernameTaken);
  const [sameEmail] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (sameEmail) throw new ValidationError(MESSAGES.emailTaken);

  let userId: string;
  try {
    userId = await db.transaction(async (tx) => {
      const [row] = await tx.insert(users).values({ username, email, passwordHash: null }).returning({ id: users.id });
      await record(tx, actor, { id: row.id, name: username }, "create_account");
      return row.id;
    });
  } catch (e) {
    // 동시에 같은 아이디·주소로 만들다 unique 제약에 걸린 경우.
    const { code, constraint } = errorCode(e);
    if (code === "23505") throw new ValidationError(constraint?.includes("email") ? MESSAGES.emailTaken : MESSAGES.usernameTaken);
    throw e;
  }
  return { userId, mail: await issuePasswordLink(userId, email, "invite", defer) };
}

/** 아직 비밀번호를 정하지 않은(초대만 받은) 계정을 지운다. 조건을 DELETE 에 넣어, 그 사이 비밀번호를 정했다면 지우지 않는다. */
export async function deleteInvitedAccount(actor: AdminActor, rawId: string): Promise<void> {
  const targetId = canonicalId(rawId);
  await db.transaction(async (tx) => {
    // 초대만 받은 계정도 관리자일 수 있다(admin:grant). 활성 관리자를 지워 0명이 되지 않게 같은 잠금 아래에서 본다.
    const locked = await lockActiveAdmins(tx);
    if (locked.includes(targetId) && locked.length <= 1) {
      const [t] = await tx.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, targetId)).limit(1);
      if (t && t.passwordHash === null) throw new ValidationError(ADMIN_MESSAGES.lastAdmin);
    }
    const [deleted] = await tx
      .delete(users)
      .where(and(eq(users.id, targetId), isNull(users.passwordHash)))
      .returning({ username: users.username });
    if (!deleted) {
      const [exists] = await tx.select({ id: users.id }).from(users).where(eq(users.id, targetId)).limit(1);
      throw exists ? new ValidationError(ADMIN_MESSAGES.hasPassword) : new NotFoundError();
    }
    await record(tx, actor, { id: null, name: deleted.username }, "delete_invited"); // 지운 계정이라 id 는 비운다
  });
}

export type AdminUserRow = {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
  lastLoginAt: Date | null;
  isAdmin: boolean;
  suspended: boolean;
  locked: boolean;
  hasPassword: boolean;
  projects: number;
  diagrams: number;
  aiTurns90d: number;
};

/** LIKE 의 특별한 글자(% _ \)는 글자 그대로 찾는다. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** 가입일 최신순으로 최대 200명. `query` 는 아이디·이메일 부분 일치(대소문자 무시). total 은 거른 뒤 전체 수. */
export async function listUsers(query = ""): Promise<{ rows: AdminUserRow[]; total: number }> {
  const needle = query.trim();
  const where = needle
    ? or(ilike(users.username, `%${escapeLike(needle)}%`), ilike(users.email, `%${escapeLike(needle)}%`))
    : undefined;

  const [{ total }] = await db.select({ total: count() }).from(users).where(where);
  const since = new Date(Date.now() - AI_TURN_DAYS * 86_400_000);
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
      isAdmin: users.isAdmin,
      suspendedAt: users.suspendedAt,
      passwordHash: users.passwordHash,
      projects: sql<number>`(select count(*)::int from projects p where p.owner_id = users.id)`,
      diagrams: sql<number>`(select count(*)::int from diagrams d join projects p on p.id = d.project_id where p.owner_id = users.id)`,
      aiTurns90d: sql<number>`(select count(*)::int from turn_logs t where t.user_id = users.id and t.created_at > ${since.toISOString()}::timestamptz)`,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(LIST_MAX);

  // 잠김: 보이는 사용자들의 아이디 실패 기록을 한 번에 센다.
  const failures = new Map<string, number>();
  if (rows.length > 0) {
    const windowStart = new Date(Date.now() - LIMITS.loginUser.windowMs);
    const counted = await db
      .select({ key: authAttempts.key, n: count() })
      .from(authAttempts)
      .where(and(inArray(authAttempts.key, rows.map((r) => attemptKey.loginUser(r.username))), gt(authAttempts.at, windowStart)))
      .groupBy(authAttempts.key);
    for (const c of counted) failures.set(c.key, c.n);
  }

  return {
    total,
    rows: rows.map((r) => ({
      id: r.id,
      username: r.username,
      email: r.email,
      createdAt: r.createdAt,
      lastLoginAt: r.lastLoginAt,
      isAdmin: r.isAdmin,
      suspended: r.suspendedAt !== null,
      locked: (failures.get(attemptKey.loginUser(r.username)) ?? 0) >= LIMITS.loginUser.max,
      hasPassword: r.passwordHash !== null,
      projects: r.projects,
      diagrams: r.diagrams,
      aiTurns90d: r.aiTurns90d,
    })),
  };
}

export type AdminActionRow = { at: Date; adminName: string; targetName: string; action: AdminActionKind };

/** 최근 관리 기록(최신순). 이름은 그때 값이라 계정이 지워져도 남는다. */
export async function listAdminActions(limit = 50): Promise<AdminActionRow[]> {
  return db
    .select({ at: adminActions.at, adminName: adminActions.adminName, targetName: adminActions.targetName, action: adminActions.action })
    .from(adminActions)
    .orderBy(desc(adminActions.at), desc(adminActions.id))
    .limit(limit);
}

/**
 * 첫 관리자를 만드는 명령(scripts/admin-grant.ts)이 쓴다. 아이디를 관리자로 올리고, 멈춰 있으면 풀기도 한다.
 * 화면 밖 길이라 한 사람을 지정해 쓰는 운영자의 도구이며, 기록에는 "명령" 으로 남는다.
 */
export async function grantAdminByUsername(username: string): Promise<{ unsuspended: boolean }> {
  const name = normalizeUsername(username);
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: users.id, username: users.username, isAdmin: users.isAdmin, suspendedAt: users.suspendedAt })
      .from(users)
      .where(eq(users.username, name))
      .limit(1)
      .for("update");
    if (!target) throw new NotFoundError();
    const unsuspended = target.suspendedAt !== null;
    await tx.update(users).set({ isAdmin: true, suspendedAt: null }).where(eq(users.id, target.id));
    const who = { id: target.id, name: target.username };
    if (!target.isAdmin) await record(tx, COMMAND_ACTOR, who, "grant_admin");
    if (unsuspended) await record(tx, COMMAND_ACTOR, who, "unsuspend");
    return { unsuspended };
  });
}
