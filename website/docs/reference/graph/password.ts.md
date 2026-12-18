---
title: "password.ts"
sidebar_position: 73
---
# password.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 24 nodes · cohesion 0.15

## Key Concepts

- **password.ts** (27 connections) — `src/server/auth/password.ts`
- **rateLimit.ts** (26 connections) — `src/server/auth/rateLimit.ts`
- **signup.ts** (26 connections) — `src/server/auth/signup.ts`
- **claimAttempt()** (17 connections) — `src/server/auth/rateLimit.ts`
- **attemptLogin()** (9 connections) — `src/server/auth/password.ts`
- **users** (8 connections) — `src/db/schema.ts`
- **hashPassword()** (7 connections) — `src/server/auth/password.ts`
- **attemptKey** (7 connections) — `src/server/auth/rateLimit.ts`
- **LIMITS** (7 connections) — `src/server/auth/rateLimit.ts`
- **verifyCredentials()** (5 connections) — `src/server/auth/password.ts`
- **compareAgainstFakeHash()** (4 connections) — `src/server/auth/password.ts`
- **createAccount()** (4 connections) — `src/server/auth/signup.ts`
- **authAttempts** (3 connections) — `src/db/schema.ts`
- **UNKNOWN_IP** (3 connections) — `src/server/auth/rateLimit.ts`
- **ref_bcryptjs** (2 connections)
- **LoginResult** (2 connections) — `src/server/auth/password.ts`
- **countRecent()** (2 connections) — `src/server/auth/rateLimit.ts`
- **Limit** (2 connections) — `src/server/auth/rateLimit.ts`
- **NO_RELEASE()** (2 connections) — `src/server/auth/rateLimit.ts`
- **FAKE_HASH** (1 connections) — `src/server/auth/password.ts`
- **VerifiedUser** (1 connections) — `src/server/auth/password.ts`
- **Claim** (1 connections) — `src/server/auth/rateLimit.ts`
- **SignupInput** (1 connections) — `src/server/auth/signup.ts`
- **SignupResult** (1 connections) — `src/server/auth/signup.ts`

## Relationships

- [account.ts](account.ts.md) (14 shared connections)
- [checkEmail](checkEmail.md) (13 shared connections)
- [auth.ts](auth.ts.md) (13 shared connections)
- [users.ts](users.ts.md) (10 shared connections)
- [reset.ts](reset.ts.md) (10 shared connections)
- [server/health.ts](server-health.ts.md) (9 shared connections)
- [server/share.ts](server-share.ts.md) (7 shared connections)
- [schema.ts](schema.ts.md) (5 shared connections)
- [requireAdmin](requireAdmin.md) (2 shared connections)
- [Button](Button.md) (2 shared connections)
- [versions.ts](versions.ts.md) (1 shared connections)

## Source Files

- `src/db/schema.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/signup.ts`

## Audit Trail

- EXTRACTED: 120 (94%)
- INFERRED: 7 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*