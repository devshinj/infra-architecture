---
title: "auth/actions.ts"
sidebar_position: 79
---
# auth/actions.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 18 nodes · cohesion 0.21

## Key Concepts

- **auth/actions.ts** (27 connections) — `src/server/auth/actions.ts`
- **checkEmail()** (10 connections) — `src/server/auth/rules.ts`
- **resetPassword()** (8 connections) — `src/server/auth/reset.ts`
- **requestResetAction()** (7 connections) — `src/server/auth/actions.ts`
- **signupAction()** (7 connections) — `src/server/auth/actions.ts`
- **clientIp()** (6 connections) — `src/server/auth/rateLimit.ts`
- **requestPasswordReset()** (6 connections) — `src/server/auth/reset.ts`
- **normalizeEmail()** (6 connections) — `src/server/auth/rules.ts`
- **[token]/page.tsx** (5 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **loginAction()** (5 connections) — `src/server/auth/actions.ts`
- **resetPasswordAction()** (5 connections) — `src/server/auth/actions.ts`
- **text()** (5 connections) — `src/server/auth/actions.ts`
- **isResetTokenUsable()** (5 connections) — `src/server/auth/reset.ts`
- **signIn** (4 connections) — `src/auth.ts`
- **sha256()** (4 connections) — `src/server/auth/reset.ts`
- **ResetPasswordPage()** (3 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **deliverResetLink()** (3 connections) — `src/server/auth/reset.ts`
- **FormState** (2 connections) — `src/server/auth/actions.ts`

## Relationships

- [reset.ts](reset.ts.md) (26 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (21 shared connections)
- [auth.ts](auth.ts.md) (5 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (1 shared connections)
- [env.ts](env.ts.md) (1 shared connections)

## Source Files

- `src/app/(auth)/reset/[token]/page.tsx`
- `src/auth.ts`
- `src/server/auth/actions.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`

## Audit Trail

- EXTRACTED: 80 (93%)
- INFERRED: 6 (7%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*