---
title: "reset.ts"
sidebar_position: 12
---
# reset.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 60 nodes · cohesion 0.08

## Key Concepts

- **reset.ts** (32 connections) — `src/server/auth/reset.ts`
- **auth/actions.ts** (27 connections) — `src/server/auth/actions.ts`
- **password.ts** (24 connections) — `src/server/auth/password.ts`
- **signup.ts** (24 connections) — `src/server/auth/signup.ts`
- **rateLimit.ts** (22 connections) — `src/server/auth/rateLimit.ts`
- **auth/rules.ts** (20 connections) — `src/server/auth/rules.ts`
- **claimAttempt()** (10 connections) — `src/server/auth/rateLimit.ts`
- **checkEmail()** (10 connections) — `src/server/auth/rules.ts`
- **signup()** (10 connections) — `src/server/auth/signup.ts`
- **checkNewPassword()** (9 connections) — `src/server/auth/rules.ts`
- **normalizeUsername()** (9 connections) — `src/server/auth/rules.ts`
- **resetPassword()** (8 connections) — `src/server/auth/reset.ts`
- **requestResetAction()** (7 connections) — `src/server/auth/actions.ts`
- **signupAction()** (7 connections) — `src/server/auth/actions.ts`
- **attemptLogin()** (6 connections) — `src/server/auth/password.ts`
- **clientIp()** (6 connections) — `src/server/auth/rateLimit.ts`
- **requestPasswordReset()** (6 connections) — `src/server/auth/reset.ts`
- **checkUsername()** (6 connections) — `src/server/auth/rules.ts`
- **MESSAGES** (6 connections) — `src/server/auth/rules.ts`
- **normalizeEmail()** (6 connections) — `src/server/auth/rules.ts`
- **[token]/page.tsx** (5 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **validate()** (5 connections) — `src/app/(auth)/signup/page.tsx`
- **loginAction()** (5 connections) — `src/server/auth/actions.ts`
- **resetPasswordAction()** (5 connections) — `src/server/auth/actions.ts`
- **text()** (5 connections) — `src/server/auth/actions.ts`
- *... and 35 more nodes in this community*

## Relationships

- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (37 shared connections)
- [schema.ts](schema.ts.md) (21 shared connections)
- [auth.ts](auth.ts.md) (9 shared connections)
- [env.ts](env.ts.md) (6 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `src/app/(auth)/reset/[token]/page.tsx`
- `src/app/(auth)/signup/page.tsx`
- `src/auth.ts`
- `src/db/schema.ts`
- `src/server/auth/actions.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`

## Audit Trail

- EXTRACTED: 212 (96%)
- INFERRED: 9 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*