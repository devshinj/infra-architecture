"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { after } from "next/server";
import { redirect } from "next/navigation";

import { LoginRateLimited, LoginSuspended, signIn } from "@/auth";

import { safeNext, withNext } from "./next";
import { clientIp } from "./rateLimit";
import { getPasswordLink, requestPasswordReset, resetPassword, type MailOutcome } from "./reset";
import { checkEmail, MESSAGES, normalizeEmail } from "./rules";
import { signup } from "./signup";

export type FormState = {
  errors?: Partial<Record<"username" | "email" | "password" | "current" | "confirm" | "form", string>>;
  done?: boolean;
  /** 재설정 링크를 보낸 주소(사용자가 입력한 값을 맞춘 것 — 계정이 있는지는 담지 않는다) */
  email?: string;
  /** 재설정 링크가 만료됐거나 이미 쓰였다 — 새 링크를 받아야 한다. */
  expired?: boolean;
  /** 이메일 바꾸기: 확인 메일을 어떻게 보냈는지(email 은 보낸 새 주소) */
  mail?: MailOutcome;
};

const text = (data: FormData, key: string) => String(data.get(key) ?? "");

export async function loginAction(_prev: FormState, data: FormData): Promise<FormState> {
  try {
    await signIn("credentials", {
      username: text(data, "username"),
      password: text(data, "password"),
      redirectTo: safeNext(data.get("next")) ?? "/",
    });
  } catch (e) {
    if (e instanceof AuthError) {
      const code = (e as { code?: string }).code;
      const limited = e instanceof LoginRateLimited || code === "rate_limited";
      const suspended = e instanceof LoginSuspended || code === "suspended";
      return {
        errors: {
          form: limited ? MESSAGES.tooManyAttempts : suspended ? MESSAGES.accountSuspended : MESSAGES.loginFailed,
        },
      };
    }
    throw e; // signIn 성공 시의 redirect 도 여기로 온다.
  }
  return {};
}

export async function signupAction(_prev: FormState, data: FormData): Promise<FormState> {
  const username = text(data, "username");
  const password = text(data, "password");
  const result = await signup({ username, password, email: text(data, "email") }, { ip: clientIp(await headers()) });
  if (!result.ok) return { errors: { [result.field]: result.message } };
  try {
    await signIn("credentials", { username, password, redirectTo: safeNext(data.get("next")) ?? "/" });
  } catch (e) {
    // 가입은 끝났으니 로그인 화면에서 그렇다고 알려 준다.
    if (e instanceof AuthError) redirect(withNext("/login?notice=signup", data.get("next")));
    throw e;
  }
  return {};
}

export async function requestResetAction(_prev: FormState, data: FormData): Promise<FormState> {
  // 형식 오류는 계정 유무와 상관없으므로 칸 오류로 돌려줘도 된다.
  const emailError = checkEmail(text(data, "email"));
  if (emailError) return { errors: { email: emailError } };
  const email = normalizeEmail(text(data, "email"));
  // 메일은 응답 뒤에 보낸다(after) — 계정이 있을 때만 느려지면 응답 시간으로 가입 여부가 드러난다.
  const result = await requestPasswordReset(email, (task) => after(task));
  if (result === "limited") return { errors: { form: MESSAGES.tooManyAttempts }, email };
  return { done: true, email };
}

export async function resetPasswordAction(_prev: FormState, data: FormData): Promise<FormState> {
  const token = text(data, "token");
  // 쓰기 전에 링크 종류를 본다(쓰고 나면 알 수 없다). 초대 링크면 「정했어요」, 재설정이면 「바꿨어요」.
  const purpose = (await getPasswordLink(token))?.purpose;
  const result = await resetPassword(token, text(data, "password"));
  if (!result.ok) {
    return result.reason === "token"
      ? { errors: { form: result.message }, expired: true }
      : { errors: { password: result.message } };
  }
  redirect(purpose === "invite" ? "/login?notice=invite" : result.revokedKeys > 0 ? "/login?notice=reset_keys" : "/login?notice=reset");
}
