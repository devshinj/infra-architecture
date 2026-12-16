import { createHash, randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";
import { and, eq, gt, isNull, ne, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { emailChangeTokens, users } from "@/db/schema";
import { env } from "@/env";
import { countActiveAdmins } from "@/server/admin/users";

import { sendMail } from "./mailer";
import { revokePendingLinks } from "./links";
import { compareAgainstFakeHash, hashPassword } from "./password";
import { attemptKey, claimAttempt, LIMITS } from "./rateLimit";
import type { Defer, MailOutcome } from "./reset";
import { checkEmail, checkNewPassword, EMAIL_CHANGE_TTL_HOURS, MESSAGES, normalizeEmail, normalizeUsername } from "./rules";

/** 내 계정 화면의 오류. field 는 오류를 보일 칸이다. */
export type AccountError = { ok: false; field: "current" | "password" | "email" | "confirm" | "form"; message: string };

const ACCOUNT_MESSAGES = {
  setPasswordFirst: "메일의 링크로 비밀번호를 먼저 정해 주세요",
  wrongPassword: "비밀번호가 맞지 않아요",
  sameEmail: "지금 쓰는 이메일이에요",
  emailUnavailable: "쓸 수 없는 주소예요",
  confirmMismatch: "아이디가 맞지 않아요",
  lastAdmin: "다른 관리자를 먼저 지정해 주세요",
} as const;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

type Self = { id: string; username: string; email: string; passwordHash: string | null };

async function loadSelf(userId: string): Promise<Self | null> {
  const [row] = await db
    .select({ id: users.id, username: users.username, email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row ?? null;
}

/** 내 계정 화면에 보일 값. 비밀번호가 없는 계정(초대만 받은 계정)은 hasPassword=false. */
export async function getAccount(userId: string): Promise<{ username: string; email: string; hasPassword: boolean } | null> {
  const user = await loadSelf(userId);
  return user ? { username: user.username, email: user.email, hasPassword: user.passwordHash !== null } : null;
}

/**
 * 지금 비밀번호 확인. 로그인과 같은 아이디 실패 한도(loginUser)를 함께 센다: 시도를 먼저 기록하고,
 * 한도를 넘으면 비밀번호를 확인하지 않는다. 맞으면 이번 기록을 지워 실패로 세지 않는다.
 */
async function checkOwnPassword(user: Self, password: string): Promise<"ok" | "wrong" | "limited"> {
  const claim = await claimAttempt({ key: attemptKey.loginUser(normalizeUsername(user.username)), limit: LIMITS.loginUser });
  if (claim.limited) return "limited";
  let ok: boolean;
  try {
    ok = user.passwordHash === null ? await compareAgainstFakeHash(password) : await bcrypt.compare(password, user.passwordHash);
  } catch (e) {
    await claim.release(); // 확인하지 못한 시도는 실패로 세지 않는다.
    throw e;
  }
  if (!ok) return "wrong";
  await claim.release();
  return "ok";
}

const fail = (field: AccountError["field"], message: string): AccountError => ({ ok: false, field, message });

/** 지금 비밀번호를 확인해 새 비밀번호로 바꾼다. 세션 번호를 올려 다른 기기의 로그인을 끊는다(MCP 키는 그대로). */
export async function changePassword(
  userId: string,
  current: string,
  next: string,
): Promise<{ ok: true; username: string } | AccountError> {
  const user = await loadSelf(userId);
  if (!user) return fail("form", MESSAGES.loginFailed);
  if (user.passwordHash === null) return fail("form", ACCOUNT_MESSAGES.setPasswordFirst);
  const nextError = checkNewPassword(next);
  if (nextError) return fail("password", nextError);

  const check = await checkOwnPassword(user, current);
  if (check === "limited") return fail("form", MESSAGES.tooManyAttempts);
  if (check === "wrong") return fail("current", ACCOUNT_MESSAGES.wrongPassword);

  const passwordHash = await hashPassword(next);
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, userId));
    // 비밀번호를 바꾼 것은 계정을 지키려는 일이다. 그 전에 나간 이메일 확인 링크로 주소를 바꿔 되가져가지 못하게 한다.
    await revokePendingLinks(tx, userId, ["email"]);
  });
  return { ok: true, username: user.username };
}

/**
 * 새 주소로 확인 링크를 보낸다(24시간). 같은 계정의 이전 확인 링크는 모두 쓴 것으로 돌린다.
 * 요청은 계정마다 1시간 3번(주소 중복으로 거절되는 요청도 센다 — 이 길로 가입 여부를 캐지 못하게).
 */
export async function requestEmailChange(
  userId: string,
  newEmail: string,
  password: string,
  defer?: Defer,
): Promise<{ ok: true; mail: MailOutcome } | AccountError> {
  const user = await loadSelf(userId);
  if (!user) return fail("form", MESSAGES.loginFailed);
  const email = normalizeEmail(newEmail);
  const emailError = checkEmail(email);
  if (emailError) return fail("email", emailError);
  if (email === user.email) return fail("email", ACCOUNT_MESSAGES.sameEmail);

  const check = await checkOwnPassword(user, password);
  if (check === "limited") return fail("form", MESSAGES.tooManyAttempts);
  if (check === "wrong") return fail("password", ACCOUNT_MESSAGES.wrongPassword);

  const claim = await claimAttempt({ key: attemptKey.emailChange(userId), limit: LIMITS.emailChange });
  if (claim.limited) return fail("form", MESSAGES.tooManyAttempts);

  const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (taken) return fail("email", ACCOUNT_MESSAGES.emailUnavailable);

  const token = randomBytes(32).toString("base64url");
  await db.transaction(async (tx) => {
    await tx
      .update(emailChangeTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(emailChangeTokens.userId, userId), isNull(emailChangeTokens.usedAt)));
    await tx.insert(emailChangeTokens).values({
      tokenHash: sha256(token),
      userId,
      newEmail: email,
      expiresAt: new Date(Date.now() + EMAIL_CHANGE_TTL_HOURS * 60 * 60 * 1000),
    });
  });
  const link = `${env.APP_URL}/verify-email/${token}`;

  if (!env.SMTP_HOST) {
    // 재설정 링크와 같은 규칙: 운영 로그에는 링크를 남기지 않고, 개발·RESET_LINK_LOG 일 때만 찍는다.
    if (process.env.NODE_ENV !== "production" || env.RESET_LINK_LOG) console.info("[email-link]", link);
    else console.error("[email-mail] SMTP 설정이 없어 메일을 보내지 못했습니다. 메일 서버 없이 쓰려면 RESET_LINK_LOG=1 을 넣으세요.");
    return { ok: true, mail: "no_mail_server" };
  }
  if (defer) {
    defer(async () => {
      await sendConfirmMail(email, link);
    });
    return { ok: true, mail: "sent" };
  }
  return { ok: true, mail: await sendConfirmMail(email, link) };
}

async function sendConfirmMail(to: string, link: string): Promise<MailOutcome> {
  try {
    await sendMail(to, "InfraSketch 이메일 확인", `아래 링크를 열면 이 주소로 이메일이 바뀌어요. 링크는 ${EMAIL_CHANGE_TTL_HOURS}시간 동안 쓸 수 있어요.\n${link}`);
    return "sent";
  } catch (e) {
    console.error("[email-mail] 발송 실패:", e instanceof Error ? e.message : "unknown");
    return "failed";
  }
}

const isUniqueViolation = (e: unknown) =>
  ((e as { code?: string }).code ?? (e as { cause?: { code?: string } }).cause?.code) === "23505";

/**
 * 확인 링크를 한 번 쓰고 이메일을 바꾼다. 저장해 둔 새 주소만 쓴다(링크를 연 쪽이 주소를 정하지 못한다).
 * 그 사이 다른 계정이 그 주소를 쓰게 됐으면 "taken". 바뀐 뒤 옛 주소로 알림을 보낸다(실패는 삼킨다).
 */
/** 확인 링크를 열었을 때 쓸 수 있는 링크인지 미리 본다(쓰지 않는다). 쓸 수 있으면 바뀔 새 주소. 멈춘 계정의 링크는 쓸 수 없다. */
export async function getEmailChangeLink(token: string): Promise<{ newEmail: string } | null> {
  const [row] = await db
    .select({ newEmail: emailChangeTokens.newEmail })
    .from(emailChangeTokens)
    .innerJoin(users, eq(users.id, emailChangeTokens.userId))
    .where(
      and(
        eq(emailChangeTokens.tokenHash, sha256(token)),
        isNull(emailChangeTokens.usedAt),
        gt(emailChangeTokens.expiresAt, new Date()),
        isNull(users.suspendedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

export type ConfirmEmailResult = { status: "ok"; userId: string } | { status: "invalid" } | { status: "taken" };

export async function confirmEmailChange(token: string, defer?: Defer): Promise<ConfirmEmailResult> {
  const outcome = await db.transaction(async (tx) => {
    const [claimed] = await tx
      .update(emailChangeTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(emailChangeTokens.tokenHash, sha256(token)),
          isNull(emailChangeTokens.usedAt),
          gt(emailChangeTokens.expiresAt, new Date()),
          // 멈춘 계정은 이메일을 바꿀 수 없다(멈춤 전에 나간 링크도 못 쓴다).
          sql`exists (select 1 from ${users} where ${users.id} = ${emailChangeTokens.userId} and ${users.suspendedAt} is null)`,
        ),
      )
      .returning({ userId: emailChangeTokens.userId, newEmail: emailChangeTokens.newEmail });
    if (!claimed) return { result: "invalid" as const };

    const [current] = await tx.select({ email: users.email }).from(users).where(eq(users.id, claimed.userId)).limit(1);
    if (!current) return { result: "invalid" as const };
    const [dup] = await tx
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, claimed.newEmail), ne(users.id, claimed.userId)))
      .limit(1);
    if (dup) return { result: "taken" as const };
    try {
      // 실패해도 바깥 트랜잭션이 깨지지 않게 세이브포인트 안에서 바꾼다(동시 가입으로 23505).
      await tx.transaction(async (inner) => {
        await inner.update(users).set({ email: claimed.newEmail }).where(eq(users.id, claimed.userId));
      });
    } catch (e) {
      if (isUniqueViolation(e)) return { result: "taken" as const };
      throw e;
    }
    // 같은 계정의 다른 확인 링크와, 옛 주소로 나간 비밀번호 재설정 링크도 못 쓰게 한다.
    await revokePendingLinks(tx, claimed.userId, ["email", "password"]);
    return { result: "ok" as const, oldEmail: current.email, userId: claimed.userId };
  });

  if (outcome.result !== "ok") return { status: outcome.result };
  if (env.SMTP_HOST) {
    // 알림은 응답 뒤로 미룰 수 있다(defer). 실패는 삼킨다.
    const notify = async () => {
      try {
        await sendMail(outcome.oldEmail, "InfraSketch 이메일이 바뀌었어요", "이 계정의 이메일이 바뀌었어요. 본인이 한 일이 아니라면 바로 관리자에게 알려 주세요.");
      } catch (e) {
        console.error("[email-mail] 알림 발송 실패:", e instanceof Error ? e.message : "unknown");
      }
    };
    if (defer) defer(notify);
    else await notify();
  }
  return { status: "ok", userId: outcome.userId };
}

/**
 * 탈퇴. 아이디를 그대로 입력하고 지금 비밀번호를 확인한다. 계정 한 줄을 지우면 딸린 데이터는 FK cascade 로 함께 지워진다.
 * 마지막 활성 관리자는 거절한다. 활성 관리자 잠금을 먼저 잡고(countActiveAdmins) 그다음 자기 행을 본다 — 잠금 순서를 관리 쪽과 맞춘다.
 */
export async function deleteAccount(userId: string, typedUsername: string, password: string): Promise<{ ok: true } | AccountError> {
  const user = await loadSelf(userId);
  if (!user) return fail("form", MESSAGES.loginFailed);
  if (normalizeUsername(typedUsername) !== user.username) return fail("confirm", ACCOUNT_MESSAGES.confirmMismatch);

  const check = await checkOwnPassword(user, password);
  if (check === "limited") return fail("form", MESSAGES.tooManyAttempts);
  if (check === "wrong") return fail("password", ACCOUNT_MESSAGES.wrongPassword);

  return db.transaction(async (tx) => {
    const activeAdmins = await countActiveAdmins(tx);
    const [me] = await tx
      .select({ isAdmin: users.isAdmin, suspendedAt: users.suspendedAt })
      .from(users)
      .where(eq(users.id, userId))
      .for("update");
    if (!me) return { ok: true as const }; // 그 사이 이미 지워졌다.
    if (me.isAdmin && me.suspendedAt === null && activeAdmins <= 1) return fail("form", ACCOUNT_MESSAGES.lastAdmin);
    await tx.delete(users).where(eq(users.id, userId));
    return { ok: true as const };
  });
}
