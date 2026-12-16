"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

import { changePasswordAction, deleteAccountAction, requestEmailChangeAction } from "@/app/(app)/account/actions";
import { useAuthForm, type FieldErrors } from "@/app/(auth)/_components/useAuthForm";
import { checkEmail, checkNewPassword, HINTS } from "@/server/auth/rules";
import { Button } from "@/ui/Button";

import styles from "./AccountPage.module.css";

const MAIL_NOTE = {
  no_mail_server: "메일 서버가 없어 보내지 못했어요",
  failed: "메일을 보내지 못했어요. 잠시 후 다시 해 주세요",
} as const;

type FieldProps = {
  id: string;
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  autoComplete: string;
  hint?: string;
  error?: string;
  value?: string;
  onChange?: (value: string) => void;
};

/** 라벨·입력칸·안내·오류. 오류와 안내는 aria-describedby 로 잇는다. */
function Field({ id, label, name, type = "text", autoComplete, hint, error, value, onChange }: FieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : {})}
      />
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

const alertOf = (message?: string) =>
  message ? (
    <p className={styles.alert} role="alert">
      {message}
    </p>
  ) : null;

function validatePassword(data: FormData): FieldErrors {
  const next = String(data.get("password") ?? "");
  const found = checkNewPassword(next);
  if (found) return { password: found };
  if (next !== String(data.get("confirm") ?? "")) return { password: "새 비밀번호가 서로 달라요" };
  return {};
}

function PasswordSection() {
  const ids = useId();
  const { state, errors, pending, formProps } = useAuthForm(changePasswordAction, { validate: validatePassword });
  // 바꾸고 나면 입력칸을 비운다(비밀번호가 화면에 남지 않게).
  useEffect(() => {
    if (state.done) formProps.ref.current?.reset();
  }, [state, formProps.ref]);
  return (
    <Section id={`${ids}-pw`} title="비밀번호 바꾸기">
      <form {...formProps} className={styles.form}>
        <Field id="pw-current" label="지금 비밀번호" name="current" type="password" autoComplete="current-password" error={errors.current} />
        <Field id="pw-new" label="새 비밀번호" name="password" type="password" autoComplete="new-password" hint={HINTS.password} error={errors.password} />
        <Field id="pw-confirm" label="새 비밀번호 확인" name="confirm" type="password" autoComplete="new-password" error={errors.confirm} />
        {alertOf(errors.form)}
        {state.done && !errors.form && (
          <p className={styles.done} role="status">
            비밀번호를 바꿨어요. 다른 기기의 로그인은 끊었어요
          </p>
        )}
        <div className={styles.actions}>
          <Button type="submit" variant="primary" disabled={pending} aria-busy={pending || undefined}>
            {pending ? "바꾸는 중…" : "비밀번호 바꾸기"}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function validateEmail(data: FormData): FieldErrors {
  const found = checkEmail(String(data.get("email") ?? "").trim());
  return found ? { email: found } : {};
}

function EmailSection({ email }: { email: string }) {
  const ids = useId();
  const { state, errors, pending, formProps } = useAuthForm(requestEmailChangeAction, { validate: validateEmail });
  return (
    <Section id={`${ids}-email`} title="이메일 바꾸기">
      <p className={styles.meta}>
        지금 이메일: <b>{email}</b>
      </p>
      <form {...formProps} className={styles.form}>
        <Field id="email-new" label="새 이메일" name="email" type="email" autoComplete="email" error={errors.email} />
        <Field id="email-password" label="지금 비밀번호" name="password" type="password" autoComplete="current-password" error={errors.password} />
        {alertOf(errors.form)}
        {state.done && !errors.form && (
          <p className={styles.done} role="status">
            {state.mail && state.mail !== "sent" ? MAIL_NOTE[state.mail] : `확인 메일을 보냈어요. ${state.email}의 메일에서 링크를 눌러 주세요`}
          </p>
        )}
        <div className={styles.actions}>
          <Button type="submit" variant="primary" disabled={pending} aria-busy={pending || undefined}>
            {pending ? "보내는 중…" : "확인 메일 보내기"}
          </Button>
        </div>
      </form>
    </Section>
  );
}

function DeleteSection({ username }: { username: string }) {
  const ids = useId();
  const [typed, setTyped] = useState("");
  const { errors, pending, formProps } = useAuthForm(deleteAccountAction);
  return (
    <Section id={`${ids}-delete`} title="탈퇴">
      <p className={styles.meta}>탈퇴하면 내 프로젝트와 구성도, MCP 연결 키가 모두 지워지고 되돌릴 수 없어요.</p>
      <form {...formProps} className={styles.form}>
        <Field id="delete-confirm" label="아이디를 그대로 입력" name="confirm" autoComplete="off" hint={`${username} 을(를) 입력해 주세요`} error={errors.confirm} value={typed} onChange={setTyped} />
        <Field id="delete-password" label="지금 비밀번호" name="password" type="password" autoComplete="current-password" error={errors.password} />
        {alertOf(errors.form)}
        <div className={styles.actions}>
          <Button type="submit" variant="danger" disabled={pending || typed.trim().toLowerCase() !== username}>
            {pending ? "탈퇴하는 중…" : "탈퇴하기"}
          </Button>
        </div>
      </form>
    </Section>
  );
}

export function AccountPage({ username, email, hasPassword, notice }: { username: string; email: string; hasPassword: boolean; notice?: string }) {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>내 계정</h1>
      <p className={styles.lead}>
        아이디 <b>{username}</b>
      </p>
      {notice && (
        <p className={styles.done} role="status">
          {notice}
        </p>
      )}
      {hasPassword ? (
        <PasswordSection />
      ) : (
        <Section id="account-pw-none" title="비밀번호">
          <p className={styles.meta}>메일의 링크로 비밀번호를 먼저 정해 주세요. 비밀번호를 정하면 여기서 바꿀 수 있어요.</p>
        </Section>
      )}
      <EmailSection email={email} />
      <DeleteSection username={username} />
    </div>
  );
}
