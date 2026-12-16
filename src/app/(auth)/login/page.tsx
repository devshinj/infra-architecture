import { safeNext } from "@/server/auth/next";

import { LoginForm } from "./LoginForm";

const NOTICES: Record<string, string> = {
  reset: "비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.",
  reset_keys: "비밀번호를 바꿨어요. MCP 연결 키는 모두 지웠으니, 로그인한 뒤 다시 만들어 주세요.",
  password_changed: "비밀번호를 바꿨어요. 새 비밀번호로 다시 로그인해 주세요",
  invite: "비밀번호를 정했어요. 로그인해 주세요",
  deleted: "탈퇴했어요. 그동안 써 주셔서 고마워요",
  email: "이메일이 바뀌었어요",
  signup: "가입이 끝났어요. 아이디와 비밀번호로 로그인해 주세요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ notice?: string | string[]; next?: string | string[] }> }) {
  const { notice, next } = await searchParams;
  return (
    <LoginForm
      notice={typeof notice === "string" && Object.hasOwn(NOTICES, notice) ? NOTICES[notice] : undefined}
      next={safeNext(next) ?? undefined}
    />
  );
}
