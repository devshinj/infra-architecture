---
title: "reset.ts"
sidebar_position: 21
---
# reset.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 39 nodes · cohesion 0.10

## Key Concepts

- **reset.ts** (32 connections) — `src/server/auth/reset.ts`
- **password.ts** (24 connections) — `src/server/auth/password.ts`
- **rateLimit.ts** (22 connections) — `src/server/auth/rateLimit.ts`
- **env.ts** (13 connections) — `src/env.ts`
- **claimAttempt()** (10 connections) — `src/server/auth/rateLimit.ts`
- **normalizeUsername()** (9 connections) — `src/server/auth/rules.ts`
- **env** (7 connections) — `src/env.ts`
- **attemptLogin()** (6 connections) — `src/server/auth/password.ts`
- **requestPasswordReset()** (6 connections) — `src/server/auth/reset.ts`
- **[token]/page.tsx** (5 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **mailer.ts** (5 connections) — `src/server/auth/mailer.ts`
- **sendMail()** (5 connections) — `src/server/auth/mailer.ts`
- **clearAttempts()** (5 connections) — `src/server/auth/rateLimit.ts`
- **isResetTokenUsable()** (5 connections) — `src/server/auth/reset.ts`
- **url.ts** (5 connections) — `src/server/mcp/url.ts`
- **users** (4 connections) — `src/db/schema.ts`
- **attemptKey** (4 connections) — `src/server/auth/rateLimit.ts`
- **LIMITS** (4 connections) — `src/server/auth/rateLimit.ts`
- **sha256()** (4 connections) — `src/server/auth/reset.ts`
- **항목** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **ResetPasswordPage()** (3 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **verifyCredentials()** (3 connections) — `src/server/auth/password.ts`
- **UNKNOWN_IP** (3 connections) — `src/server/auth/rateLimit.ts`
- **deliverResetLink()** (3 connections) — `src/server/auth/reset.ts`
- **authAttempts** (2 connections) — `src/db/schema.ts`
- *... and 14 more nodes in this community*

## Relationships

- [auth/actions.ts](auth-actions.ts.md) (29 shared connections)
- [schema.ts](schema.ts.md) (16 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (5 shared connections)
- [auth.ts](auth.ts.md) (4 shared connections)
- [ValidationError](ValidationError.md) (3 shared connections)
- [config.ts](config.ts.md) (3 shared connections)
- [runChatTurn](runChatTurn.md) (2 shared connections)
- [보안 작은 고침 (개선 묶음 A)](보안_작은_고침_개선_묶음_A.md) (1 shared connections)
- [ask/route.ts](ask-route.ts.md) (1 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (1 shared connections)
- [server.ts](server.ts.md) (1 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `src/app/(auth)/reset/[token]/page.tsx`
- `src/db/schema.ts`
- `src/env.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/mcp/url.ts`

## Audit Trail

- EXTRACTED: 136 (98%)
- INFERRED: 3 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*