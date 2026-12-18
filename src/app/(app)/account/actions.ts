"use server";

import { AuthError } from "next-auth";
import { after } from "next/server";
import { redirect } from "next/navigation";

import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth, signIn, signOut } from "@/auth";
import { changePassword, deleteAccount, requestEmailChange } from "@/server/auth/account";
import type { FormState } from "@/server/auth/actions";
import { checkNewPassword, normalizeEmail } from "@/server/auth/rules";

const text = (data: FormData, key: string) => String(data.get(key) ?? "");

/** 입구마다 자기 세션으로 사용자 id 를 얻는다. 없으면 로그인 화면으로. */
async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) return redirectToLogin();
  return session.user.id;
}

export async function changePasswordAction(_prev: FormState, data: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const next = text(data, "password");
  // 화면에서도 먼저 확인하지만 서버도 다시 확인한다.
  if (next !== text(data, "confirm")) return { errors: { password: "새 비밀번호가 서로 달라요" } };
  const nextError = checkNewPassword(next);
  if (nextError) return { errors: { password: nextError } };

  const result = await changePassword(userId, text(data, "current"), next);
  if (!result.ok) return { errors: { [result.field]: result.message } };
  // 세션 번호가 올라가 지금 화면의 토큰도 끊겼다 — 새 비밀번호로 다시 받아 이 화면은 로그인을 유지한다.
  try {
    await signIn("credentials", { username: result.username, password: next, redirect: false });
  } catch (e) {
    if (e instanceof AuthError) redirect("/login?notice=password_changed");
    throw e;
  }
  // 액션 응답의 화면 다시 그리기는 새 쿠키가 아닌 옛 요청 쿠키로 로그인을 확인해 로그인 화면으로 보낸다.
  // 같은 주소로 redirect 하면 새 쿠키로 다시 그려 이 화면에 머문다(알림은 ?notice=password).
  redirect("/account?notice=password");
}

export async function requestEmailChangeAction(_prev: FormState, data: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const email = text(data, "email");
  const result = await requestEmailChange(userId, email, text(data, "password"), (task) => after(task));
  if (!result.ok) return { errors: { [result.field]: result.message } };
  return { done: true, email: normalizeEmail(email), mail: result.mail };
}

export async function deleteAccountAction(_prev: FormState, data: FormData): Promise<FormState> {
  const userId = await requireUserId();
  const result = await deleteAccount(userId, text(data, "confirm"), text(data, "password"));
  if (!result.ok) return { errors: { [result.field]: result.message } };
  await signOut({ redirectTo: "/login?notice=deleted" });
  return {};
}

