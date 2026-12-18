"use server";

import { after } from "next/server";
import { notFound } from "next/navigation";

import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import type { AdminActionKind } from "@/db/schema";
import {
  createAccount,
  deleteInvitedAccount,
  listAdminActions,
  listUsers,
  requireAdmin,
  sendPasswordMail,
  setAdmin,
  setSuspended,
  unlockUser,
  type AdminActor,
} from "@/server/admin/users";
import type { MailOutcome } from "@/server/auth/reset";
import { NotFoundError, ValidationError } from "@/server/projects";

/** 서버 액션의 결과: 예상한 실패는 데이터로 돌려준다(운영에서는 던진 오류의 문구가 가려진다). */
export type AdminResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

/** 화면으로 넘기는 사용자 줄(날짜는 ISO 글자). */
export type AdminUserDto = {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  lastLoginAt: string | null;
  isAdmin: boolean;
  suspended: boolean;
  locked: boolean;
  hasPassword: boolean;
  projects: number;
  diagrams: number;
  aiTurns90d: number;
};

export type AdminActionDto = { at: string; adminName: string; targetName: string; action: AdminActionKind };

/**
 * 관리 입구마다: 자기 세션으로 id 를 얻고 requireAdmin 을 먼저 한다.
 * 관리자가 아니면(NotFoundError) 404 — 관리 기능이 있다는 것도 알리지 않는다.
 */
async function adminRun<T extends object>(fn: (admin: AdminActor & { id: string }) => Promise<T>): Promise<AdminResult<T>> {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return redirectToLogin();
  try {
    const admin = await requireAdmin(uid);
    return { ok: true as const, ...(await fn({ id: admin.id, name: admin.name })) };
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    if (e instanceof ValidationError) return { ok: false as const, error: e.message };
    throw e;
  }
}

const defer = (task: () => Promise<void>) => after(task);

export async function listUsersAction(query: string): Promise<AdminResult<{ rows: AdminUserDto[]; total: number }>> {
  return adminRun(async () => {
    const { rows, total } = await listUsers(String(query ?? ""));
    return {
      total,
      rows: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), lastLoginAt: r.lastLoginAt ? r.lastLoginAt.toISOString() : null })),
    };
  });
}

export async function listAdminActionsAction(): Promise<AdminResult<{ actions: AdminActionDto[] }>> {
  return adminRun(async () => ({
    actions: (await listAdminActions()).map((a) => ({ ...a, at: a.at.toISOString() })),
  }));
}

export async function setSuspendedAction(id: string, suspended: boolean): Promise<AdminResult> {
  return adminRun(async (admin) => {
    await setSuspended(admin, String(id ?? ""), suspended === true);
    return {};
  });
}

export async function setAdminAction(id: string, isAdmin: boolean): Promise<AdminResult> {
  return adminRun(async (admin) => {
    await setAdmin(admin, String(id ?? ""), isAdmin === true);
    return {};
  });
}

export async function unlockUserAction(id: string): Promise<AdminResult> {
  return adminRun(async (admin) => {
    await unlockUser(admin, String(id ?? ""));
    return {};
  });
}

export async function sendPasswordMailAction(id: string): Promise<AdminResult<{ mail: MailOutcome }>> {
  return adminRun(async (admin) => ({ mail: await sendPasswordMail(admin, String(id ?? ""), defer) }));
}

export async function createAccountAction(username: string, email: string): Promise<AdminResult<{ mail: MailOutcome }>> {
  return adminRun(async (admin) => {
    const { mail } = await createAccount(admin, { username: String(username ?? ""), email: String(email ?? "") }, defer);
    return { mail };
  });
}

export async function deleteInvitedAction(id: string): Promise<AdminResult> {
  return adminRun(async (admin) => {
    await deleteInvitedAccount(admin, String(id ?? ""));
    return {};
  });
}
