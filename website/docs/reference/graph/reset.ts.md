---
title: "reset.ts"
sidebar_position: 15
---
# reset.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 44 nodes · cohesion 0.09

## Key Concepts

- **reset.ts** (32 connections) — `src/server/auth/reset.ts`
- **password.ts** (24 connections) — `src/server/auth/password.ts`
- **signup.ts** (24 connections) — `src/server/auth/signup.ts`
- **rateLimit.ts** (22 connections) — `src/server/auth/rateLimit.ts`
- **env.ts** (13 connections) — `src/env.ts`
- **claimAttempt()** (10 connections) — `src/server/auth/rateLimit.ts`
- **normalizeUsername()** (9 connections) — `src/server/auth/rules.ts`
- **resetPassword()** (8 connections) — `src/server/auth/reset.ts`
- **env** (7 connections) — `src/env.ts`
- **attemptLogin()** (6 connections) — `src/server/auth/password.ts`
- **requestPasswordReset()** (6 connections) — `src/server/auth/reset.ts`
- **[token]/page.tsx** (5 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **mailer.ts** (5 connections) — `src/server/auth/mailer.ts`
- **sendMail()** (5 connections) — `src/server/auth/mailer.ts`
- **hashPassword()** (5 connections) — `src/server/auth/password.ts`
- **clearAttempts()** (5 connections) — `src/server/auth/rateLimit.ts`
- **isResetTokenUsable()** (5 connections) — `src/server/auth/reset.ts`
- **url.ts** (5 connections) — `src/server/mcp/url.ts`
- **users** (4 connections) — `src/db/schema.ts`
- **attemptKey** (4 connections) — `src/server/auth/rateLimit.ts`
- **LIMITS** (4 connections) — `src/server/auth/rateLimit.ts`
- **sha256()** (4 connections) — `src/server/auth/reset.ts`
- **ResetPasswordPage()** (3 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **mcpKeys** (3 connections) — `src/db/schema.ts`
- **verifyCredentials()** (3 connections) — `src/server/auth/password.ts`
- *... and 19 more nodes in this community*

## Relationships

- [auth/actions.ts](auth-actions.ts.md) (20 shared connections)
- [start.ts](start.ts.md) (12 shared connections)
- [auth.ts](auth.ts.md) (11 shared connections)
- [schema.ts](schema.ts.md) (10 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (5 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (4 shared connections)
- [deps.ts](deps.ts.md) (3 shared connections)
- [NotFoundError](NotFoundError.md) (2 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (1 shared connections)
- [보안 작은 고침 (개선 묶음 A)](보안_작은_고침_개선_묶음_A.md) (1 shared connections)
- [read.ts](read.ts.md) (1 shared connections)

## Source Files

- `src/app/(auth)/reset/[token]/page.tsx`
- `src/db/schema.ts`
- `src/env.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`
- `src/server/mcp/url.ts`

## Audit Trail

- EXTRACTED: 158 (99%)
- INFERRED: 2 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*