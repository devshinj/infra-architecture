"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { confirmEmailChange } from "@/server/auth/account";
import type { FormState } from "@/server/auth/actions";

import { VERIFY_EMAIL_MESSAGE } from "./messages";

/**
 * 「바꾸기」 단추를 눌렀을 때만 이메일을 바꾼다(링크를 여는 것만으로는 바뀌지 않는다 — 메일 미리보기·링크 검사기가 대신 열어도 안전하게).
 * 지금 로그인한 사람이 링크 주인이면 내 계정으로, 아니면 로그인 화면으로 보낸다.
 */
export async function confirmEmailChangeAction(_prev: FormState, data: FormData): Promise<FormState> {
  const result = await confirmEmailChange(String(data.get("token") ?? ""), (task) => after(task));
  if (result.status !== "ok") return { errors: { form: VERIFY_EMAIL_MESSAGE[result.status] } };
  const session = await auth();
  redirect(session?.user?.id === result.userId ? "/account?notice=email" : "/login?notice=email");
}
