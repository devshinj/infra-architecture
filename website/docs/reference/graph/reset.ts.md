---
title: "reset.ts"
sidebar_position: 14
---
# reset.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 45 nodes · cohesion 0.10

## Key Concepts

- **reset.ts** (32 connections) — `src/server/auth/reset.ts`
- **password.ts** (24 connections) — `src/server/auth/password.ts`
- **signup.ts** (24 connections) — `src/server/auth/signup.ts`
- **rateLimit.ts** (22 connections) — `src/server/auth/rateLimit.ts`
- **auth/rules.ts** (20 connections) — `src/server/auth/rules.ts`
- **claimAttempt()** (10 connections) — `src/server/auth/rateLimit.ts`
- **checkNewPassword()** (9 connections) — `src/server/auth/rules.ts`
- **normalizeUsername()** (9 connections) — `src/server/auth/rules.ts`
- **resetPassword()** (8 connections) — `src/server/auth/reset.ts`
- **attemptLogin()** (6 connections) — `src/server/auth/password.ts`
- **requestPasswordReset()** (6 connections) — `src/server/auth/reset.ts`
- **checkUsername()** (6 connections) — `src/server/auth/rules.ts`
- **MESSAGES** (6 connections) — `src/server/auth/rules.ts`
- **[token]/page.tsx** (5 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **validate()** (5 connections) — `src/app/(auth)/signup/page.tsx`
- **sendMail()** (5 connections) — `src/server/auth/mailer.ts`
- **hashPassword()** (5 connections) — `src/server/auth/password.ts`
- **clearAttempts()** (5 connections) — `src/server/auth/rateLimit.ts`
- **isResetTokenUsable()** (5 connections) — `src/server/auth/reset.ts`
- **users** (4 connections) — `src/db/schema.ts`
- **attemptKey** (4 connections) — `src/server/auth/rateLimit.ts`
- **LIMITS** (4 connections) — `src/server/auth/rateLimit.ts`
- **sha256()** (4 connections) — `src/server/auth/reset.ts`
- **항목** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **ResetPasswordPage()** (3 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- *... and 20 more nodes in this community*

## Relationships

- [auth/actions.ts](auth-actions.ts.md) (22 shared connections)
- [schema.ts](schema.ts.md) (20 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (19 shared connections)
- [auth](auth.md) (6 shared connections)
- [auth.ts](auth.ts.md) (4 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (1 shared connections)
- [ValidationError](ValidationError.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `src/app/(auth)/reset/[token]/page.tsx`
- `src/app/(auth)/signup/page.tsx`
- `src/db/schema.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`

## Audit Trail

- EXTRACTED: 166 (98%)
- INFERRED: 4 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*