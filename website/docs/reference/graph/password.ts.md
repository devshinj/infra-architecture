---
title: "password.ts"
sidebar_position: 62
---
# password.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 25 nodes · cohesion 0.15

## Key Concepts

- **password.ts** (24 connections) — `src/server/auth/password.ts`
- **signup.ts** (24 connections) — `src/server/auth/signup.ts`
- **rateLimit.ts** (22 connections) — `src/server/auth/rateLimit.ts`
- **claimAttempt()** (10 connections) — `src/server/auth/rateLimit.ts`
- **normalizeUsername()** (9 connections) — `src/server/auth/rules.ts`
- **attemptLogin()** (6 connections) — `src/server/auth/password.ts`
- **hashPassword()** (5 connections) — `src/server/auth/password.ts`
- **clearAttempts()** (5 connections) — `src/server/auth/rateLimit.ts`
- **users** (4 connections) — `src/db/schema.ts`
- **attemptKey** (4 connections) — `src/server/auth/rateLimit.ts`
- **LIMITS** (4 connections) — `src/server/auth/rateLimit.ts`
- **항목** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **verifyCredentials()** (3 connections) — `src/server/auth/password.ts`
- **UNKNOWN_IP** (3 connections) — `src/server/auth/rateLimit.ts`
- **createAccount()** (3 connections) — `src/server/auth/signup.ts`
- **authAttempts** (2 connections) — `src/db/schema.ts`
- **countRecent()** (2 connections) — `src/server/auth/rateLimit.ts`
- **Limit** (2 connections) — `src/server/auth/rateLimit.ts`
- **NO_RELEASE()** (2 connections) — `src/server/auth/rateLimit.ts`
- **ref_bcryptjs** (1 connections)
- **LoginResult** (1 connections) — `src/server/auth/password.ts`
- **VerifiedUser** (1 connections) — `src/server/auth/password.ts`
- **Claim** (1 connections) — `src/server/auth/rateLimit.ts`
- **SignupInput** (1 connections) — `src/server/auth/signup.ts`
- **SignupResult** (1 connections) — `src/server/auth/signup.ts`

## Relationships

- [auth/actions.ts](auth-actions.ts.md) (20 shared connections)
- [schema.ts](schema.ts.md) (15 shared connections)
- [client.ts](client.ts.md) (6 shared connections)
- [auth.ts](auth.ts.md) (4 shared connections)
- [server/health.ts](server-health.ts.md) (3 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (2 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `src/db/schema.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`

## Audit Trail

- EXTRACTED: 94 (97%)
- INFERRED: 3 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*