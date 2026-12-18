---
title: "account.ts"
sidebar_position: 66
---
# account.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 27 nodes · cohesion 0.13

## Key Concepts

- **account.ts** (54 connections) — `src/server/auth/account.ts`
- **env.ts** (15 connections) — `src/env.ts`
- **verify-email/[token]/actions.ts** (11 connections) — `src/app/(auth)/verify-email/[token]/actions.ts`
- **isUniqueViolation()** (11 connections) — `src/server/db-errors.ts`
- **env** (9 connections) — `src/env.ts`
- **db-errors.ts** (9 connections) — `src/server/db-errors.ts`
- **sendMail()** (8 connections) — `src/server/auth/mailer.ts`
- **confirmEmailChange()** (7 connections) — `src/server/auth/account.ts`
- **mailer.ts** (6 connections) — `src/server/auth/mailer.ts`
- **confirmEmailChangeAction()** (5 connections) — `src/app/(auth)/verify-email/[token]/actions.ts`
- **verify-email/[token]/page.tsx** (5 connections) — `src/app/(auth)/verify-email/[token]/page.tsx`
- **uniqueViolation()** (5 connections) — `src/server/db-errors.ts`
- **url.ts** (5 connections) — `src/server/mcp/url.ts`
- **getEmailChangeLink()** (4 connections) — `src/server/auth/account.ts`
- **sha256()** (4 connections) — `src/server/auth/account.ts`
- **hasPgCode()** (4 connections) — `src/server/db-errors.ts`
- **VerifyEmailPage()** (3 connections) — `src/app/(auth)/verify-email/[token]/page.tsx`
- **sendConfirmMail()** (3 connections) — `src/server/auth/account.ts`
- **sendPasswordLinkMail()** (3 connections) — `src/server/auth/reset.ts`
- **findPgError()** (3 connections) — `src/server/db-errors.ts`
- **ref_nodemailer** (1 connections)
- **AUTH_SECRET_MIN** (1 connections) — `src/env.ts`
- **envSchema** (1 connections) — `src/env.ts`
- **ACCOUNT_MESSAGES** (1 connections) — `src/server/auth/account.ts`
- **AccountError** (1 connections) — `src/server/auth/account.ts`
- *... and 2 more nodes in this community*

## Relationships

- [password.ts](password.ts.md) (14 shared connections)
- [checkEmail](checkEmail.md) (12 shared connections)
- [reset.ts](reset.ts.md) (11 shared connections)
- [ref_react](ref_react.md) (9 shared connections)
- [users.ts](users.ts.md) (7 shared connections)
- [Button](Button.md) (6 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (5 shared connections)
- [server/share.ts](server-share.ts.md) (5 shared connections)
- [server/health.ts](server-health.ts.md) (5 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)
- [auth.ts](auth.ts.md) (2 shared connections)
- [turnLog.ts](turnLog.ts.md) (2 shared connections)

## Source Files

- `src/app/(auth)/verify-email/[token]/actions.ts`
- `src/app/(auth)/verify-email/[token]/page.tsx`
- `src/env.ts`
- `src/server/auth/account.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/reset.ts`
- `src/server/db-errors.ts`
- `src/server/mcp/url.ts`

## Audit Trail

- EXTRACTED: 133 (98%)
- INFERRED: 3 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*