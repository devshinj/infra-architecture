"use client";

import Link from "next/link";

import { Logo } from "@/ui/brand/Logo";
import { buttonClassName } from "@/ui/Button";

import { AuthSubmit } from "../../_components/AuthField";
import { AuthStage } from "../../_components/AuthStage";
import { useAuthForm } from "../../_components/useAuthForm";
import styles from "../../auth.module.css";
import { confirmEmailChangeAction } from "./actions";
import { VERIFY_EMAIL_MESSAGE } from "./messages";

/** newEmail 이 null 이면 쓸 수 없는 링크(만료·이미 씀·멈춘 계정). 있으면 「바꾸기」 단추를 눌러야 바뀐다. */
export function VerifyEmailForm({ token, newEmail }: { token: string; newEmail: string | null }) {
  const { errors, pending, formProps } = useAuthForm(confirmEmailChangeAction);
  const message = newEmail === null ? VERIFY_EMAIL_MESSAGE.invalid : errors.form;
  return (
    <main className={styles.page}>
      <AuthStage />
      <form {...formProps} className={styles.form}>
        <Logo className={styles.logo} />
        <h1 className={styles.title}>이메일 확인</h1>
        {newEmail !== null && (
          <>
            <input type="hidden" name="token" value={token} />
            <p className={styles.notice}>이 주소로 이메일을 바꿀까요?</p>
            <p className={styles.sentTo}>{newEmail}</p>
          </>
        )}
        {message && (
          <p className={styles.alert} role="alert">
            {message}
          </p>
        )}
        {newEmail !== null && !errors.form && <AuthSubmit pending={pending} label="바꾸기" pendingLabel="바꾸는 중…" />}
        {(newEmail === null || errors.form) && (
          <Link href="/account" {...buttonClassName({ variant: "primary", size: "lg", block: true, className: styles.submit })}>
            내 계정으로 가기
          </Link>
        )}
      </form>
    </main>
  );
}
