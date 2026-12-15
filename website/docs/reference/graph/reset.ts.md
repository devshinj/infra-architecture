---
title: "reset.ts"
sidebar_position: 23
---
# reset.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 40 nodes · cohesion 0.11

## Key Concepts

- **reset.ts** (32 connections) — `src/server/auth/reset.ts`
- **password.ts** (24 connections) — `src/server/auth/password.ts`
- **signup.ts** (24 connections) — `src/server/auth/signup.ts`
- **rateLimit.ts** (22 connections) — `src/server/auth/rateLimit.ts`
- **auth/rules.ts** (20 connections) — `src/server/auth/rules.ts`
- **claimAttempt()** (10 connections) — `src/server/auth/rateLimit.ts`
- **signup()** (10 connections) — `src/server/auth/signup.ts`
- **checkNewPassword()** (9 connections) — `src/server/auth/rules.ts`
- **normalizeUsername()** (9 connections) — `src/server/auth/rules.ts`
- **attemptLogin()** (6 connections) — `src/server/auth/password.ts`
- **checkUsername()** (6 connections) — `src/server/auth/rules.ts`
- **MESSAGES** (6 connections) — `src/server/auth/rules.ts`
- **validate()** (5 connections) — `src/app/(auth)/signup/page.tsx`
- **hashPassword()** (5 connections) — `src/server/auth/password.ts`
- **clearAttempts()** (5 connections) — `src/server/auth/rateLimit.ts`
- **users** (4 connections) — `src/db/schema.ts`
- **attemptKey** (4 connections) — `src/server/auth/rateLimit.ts`
- **LIMITS** (4 connections) — `src/server/auth/rateLimit.ts`
- **항목** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **verifyCredentials()** (3 connections) — `src/server/auth/password.ts`
- **UNKNOWN_IP** (3 connections) — `src/server/auth/rateLimit.ts`
- **RESET_TTL_HOURS** (3 connections) — `src/server/auth/rules.ts`
- **createAccount()** (3 connections) — `src/server/auth/signup.ts`
- **authAttempts** (2 connections) — `src/db/schema.ts`
- **passwordResetTokens** (2 connections) — `src/db/schema.ts`
- *... and 15 more nodes in this community*

## Relationships

- [auth/actions.ts](auth-actions.ts.md) (26 shared connections)
- [schema.ts](schema.ts.md) (21 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (16 shared connections)
- [env.ts](env.ts.md) (6 shared connections)
- [auth.ts](auth.ts.md) (4 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `src/app/(auth)/signup/page.tsx`
- `src/db/schema.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`

## Audit Trail

- EXTRACTED: 154 (97%)
- INFERRED: 4 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*