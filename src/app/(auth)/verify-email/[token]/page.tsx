import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { confirmEmailChange } from "@/server/auth/account";
import { Logo } from "@/ui/brand/Logo";
import { buttonClassName } from "@/ui/Button";

import { AuthStage } from "../../_components/AuthStage";
import styles from "../../auth.module.css";

const MESSAGE = {
  invalid: "만료됐거나 이미 쓴 링크예요",
  taken: "그 주소는 쓸 수 없어요. 다른 주소로 다시 바꿔 주세요",
} as const;

/**
 * 이메일 확인 링크. 열면 바로 바뀐다(GET 이 상태를 바꾸는 것은 설계대로 — 링크 주인만 바뀐다).
 * 로그인 여부와 상관없이 링크에 묶인 계정만 바뀌므로 서버 컴포넌트로 둔다.
 */
export default async function VerifyEmailPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await confirmEmailChange(token);
  if (result === "ok") {
    const session = await auth();
    redirect(session?.user?.id ? "/account?notice=email" : "/login?notice=email");
  }
  return (
    <main className={styles.page}>
      <AuthStage />
      <div className={styles.form}>
        <Logo className={styles.logo} />
        <h1 className={styles.title}>이메일 확인</h1>
        <p className={styles.alert} role="alert">
          {MESSAGE[result]}
        </p>
        <Link href="/account" {...buttonClassName({ variant: "primary", size: "lg", block: true, className: styles.submit })}>
          내 계정으로 가기
        </Link>
      </div>
    </main>
  );
}
