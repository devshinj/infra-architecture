import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

import { db } from "@/db/client";
import { users } from "@/db/schema";

import { attemptKey, claimAttempt, clearAttempts, LIMITS, UNKNOWN_IP, type Limit } from "./rateLimit";
import { normalizeUsername } from "./rules";

const COST = 12;

/**
 * 비밀번호가 없는 계정도 같은 비용(cost 12)의 bcrypt 비교를 하게 하는 가짜 해시(미리 만들어 둔 값 — 가져올 때 계산하지 않는다).
 * 어떤 비밀번호와도 맞지 않는다. COST 를 바꾸면 이 값도 같은 cost 로 다시 만든다.
 */
export const FAKE_HASH = "$2b$12$YiHJuBSAr6s/3bzGKdHnmeEXWRx6OAf5LYBIcFb3O9evMnQMEt7J2";

/** 비밀번호를 모르는 계정의 로그인·확인을 같은 시간이 걸리게 하는 가짜 비교. 항상 false. */
export async function compareAgainstFakeHash(password: string): Promise<false> {
  await bcrypt.compare(password, FAKE_HASH);
  return false;
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, COST);
}

export async function verifyCredentials(
  username: string,
  password: string,
): Promise<VerifiedUser | null> {
  // 가입 때와 같이 맞춘다(" Jae" 로 입력해도 jae 로 로그인).
  const [user] = await db.select().from(users).where(eq(users.username, normalizeUsername(username))).limit(1);
  if (!user) return null;
  // 비밀번호를 아직 안 정한(초대만 받은) 계정도 같은 시간이 걸리게 가짜 해시와 비교한 뒤 실패시킨다.
  if (user.passwordHash === null) {
    await compareAgainstFakeHash(password);
    return null;
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) return null;
  return {
    id: user.id,
    username: user.username,
    sessionVersion: user.sessionVersion,
    suspended: user.suspendedAt !== null,
  };
}

export type VerifiedUser = { id: string; username: string; sessionVersion: number; suspended: boolean };
export type LoginResult =
  | { ok: true; user: VerifiedUser }
  | { ok: false; reason: "credentials" | "rate_limited" | "suspended" };

/**
 * 로그인 한 번(횟수 제한 포함). 막혀 있으면 비밀번호를 확인하지 않는다(bcrypt 를 아끼고, 맞는지도 알려 주지 않는다).
 * 실패는 아이디·IP 둘 다에 세고, 성공하면 그 아이디의 실패 기록만 지운다(IP 는 같은 곳의 다른 아이디 대입을 막으려 남긴다).
 * 기록을 먼저 넣고 세므로(claimAttempt) 한꺼번에 보내도 한도를 넘겨 확인받지 못한다. IP 를 모르면 IP 한도는 세지 않는다.
 */
export async function attemptLogin(username: string, password: string, ip: string): Promise<LoginResult> {
  const userKey = attemptKey.loginUser(normalizeUsername(username));
  const entries: { key: string; limit: Limit }[] = [{ key: userKey, limit: LIMITS.loginUser }];
  if (ip !== UNKNOWN_IP) entries.push({ key: attemptKey.loginIp(ip), limit: LIMITS.loginIp });
  const claim = await claimAttempt(...entries);
  if (claim.limited) return { ok: false, reason: "rate_limited" };

  let user: VerifiedUser | null;
  try {
    user = await verifyCredentials(username, password);
  } catch (e) {
    await claim.release(); // 확인하지 못한 시도는 실패로 세지 않는다.
    throw e;
  }
  if (!user) return { ok: false, reason: "credentials" }; // 넣어 둔 기록이 실패 기록으로 남는다.
  // 비밀번호는 맞지만 멈춘 계정. 실패 기록은 그대로 둔다(맞는 비밀번호를 대입해도 한도가 풀리지 않게).
  if (user.suspended) return { ok: false, reason: "suspended" };
  await claim.release();
  await clearAttempts(userKey);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  return { ok: true, user };
}

/** 지금 계정의 세션 번호. 계정이 지워졌거나 멈췄으면 null(열린 로그인이 끊긴다). */
export async function currentSessionVersion(userId: string): Promise<number | null> {
  const [row] = await db
    .select({ v: users.sessionVersion, suspendedAt: users.suspendedAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row && row.suspendedAt === null ? row.v : null;
}
