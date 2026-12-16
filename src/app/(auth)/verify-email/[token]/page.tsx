import { getEmailChangeLink } from "@/server/auth/account";

import { VerifyEmailForm } from "./VerifyEmailForm";

/**
 * 이메일 확인 링크. 열기만 해서는 아무것도 바뀌지 않는다(사용자 결정 2026-12-16) —
 * 쓸 수 있는 링크인지만 보고(쓰지 않는다) 「바꾸기」 단추를 보여 준다. 로그인 없이 열린다.
 */
export default async function VerifyEmailPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await getEmailChangeLink(token);
  return <VerifyEmailForm token={token} newEmail={link?.newEmail ?? null} />;
}
