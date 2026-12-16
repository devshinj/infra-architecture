---
title: "auth/actions.ts"
sidebar_position: 61
---
# auth/actions.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 25 nodes · cohesion 0.16

## Key Concepts

- **auth/actions.ts** (27 connections) — `src/server/auth/actions.ts`
- **auth/rules.ts** (20 connections) — `src/server/auth/rules.ts`
- **checkEmail()** (10 connections) — `src/server/auth/rules.ts`
- **signup()** (10 connections) — `src/server/auth/signup.ts`
- **checkNewPassword()** (9 connections) — `src/server/auth/rules.ts`
- **resetPassword()** (8 connections) — `src/server/auth/reset.ts`
- **requestResetAction()** (7 connections) — `src/server/auth/actions.ts`
- **signupAction()** (7 connections) — `src/server/auth/actions.ts`
- **clientIp()** (6 connections) — `src/server/auth/rateLimit.ts`
- **requestPasswordReset()** (6 connections) — `src/server/auth/reset.ts`
- **checkUsername()** (6 connections) — `src/server/auth/rules.ts`
- **MESSAGES** (6 connections) — `src/server/auth/rules.ts`
- **normalizeEmail()** (6 connections) — `src/server/auth/rules.ts`
- **validate()** (5 connections) — `src/app/(auth)/signup/page.tsx`
- **loginAction()** (5 connections) — `src/server/auth/actions.ts`
- **resetPasswordAction()** (5 connections) — `src/server/auth/actions.ts`
- **text()** (5 connections) — `src/server/auth/actions.ts`
- **signIn** (4 connections) — `src/auth.ts`
- **sha256()** (4 connections) — `src/server/auth/reset.ts`
- **RESET_TTL_HOURS** (3 connections) — `src/server/auth/rules.ts`
- **FormState** (2 connections) — `src/server/auth/actions.ts`
- **EMAIL_PATTERN** (1 connections) — `src/server/auth/rules.ts`
- **PASSWORD_MAX_BYTES** (1 connections) — `src/server/auth/rules.ts`
- **PASSWORD_MIN** (1 connections) — `src/server/auth/rules.ts`
- **USERNAME_PATTERN** (1 connections) — `src/server/auth/rules.ts`

## Relationships

- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (32 shared connections)
- [password.ts](password.ts.md) (20 shared connections)
- [schema.ts](schema.ts.md) (11 shared connections)
- [auth.ts](auth.ts.md) (5 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (1 shared connections)

## Source Files

- `src/app/(auth)/signup/page.tsx`
- `src/auth.ts`
- `src/server/auth/actions.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`

## Audit Trail

- EXTRACTED: 110 (94%)
- INFERRED: 7 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*