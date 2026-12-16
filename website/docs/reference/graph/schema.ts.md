---
title: "schema.ts"
sidebar_position: 4
---
# schema.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 74 nodes · cohesion 0.07

## Key Concepts

- **schema.ts** (85 connections) — `src/db/schema.ts`
- **account.ts** (53 connections) — `src/server/auth/account.ts`
- **reset.ts** (43 connections) — `src/server/auth/reset.ts`
- **client.ts** (35 connections) — `src/db/client.ts`
- **db** (28 connections) — `src/db/client.ts`
- **password.ts** (27 connections) — `src/server/auth/password.ts`
- **ref_drizzle_orm** (26 connections)
- **rateLimit.ts** (24 connections) — `src/server/auth/rateLimit.ts`
- **signup.ts** (24 connections) — `src/server/auth/signup.ts`
- **chat/messages.ts** (22 connections) — `src/server/chat/messages.ts`
- **mcpKeys.ts** (20 connections) — `src/server/mcpKeys.ts`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **claimAttempt()** (15 connections) — `src/server/auth/rateLimit.ts`
- **env.ts** (14 connections) — `src/env.ts`
- **links.ts** (10 connections) — `src/server/auth/links.ts`
- **attemptLogin()** (9 connections) — `src/server/auth/password.ts`
- **resetPassword()** (9 connections) — `src/server/auth/reset.ts`
- **env** (8 connections) — `src/env.ts`
- **revokePendingLinks()** (8 connections) — `src/server/auth/links.ts`
- **sendMail()** (8 connections) — `src/server/auth/mailer.ts`
- **issuePasswordLink()** (8 connections) — `src/server/auth/reset.ts`
- **MESSAGES** (8 connections) — `src/server/auth/rules.ts`
- **users** (7 connections) — `src/db/schema.ts`
- **confirmEmailChange()** (7 connections) — `src/server/auth/account.ts`
- **hashPassword()** (7 connections) — `src/server/auth/password.ts`
- *... and 49 more nodes in this community*

## Relationships

- [users.ts](users.ts.md) (34 shared connections)
- [auth/rules.ts](auth-rules.ts.md) (23 shared connections)
- [auth.ts](auth.ts.md) (21 shared connections)
- [Button](Button.md) (20 shared connections)
- [ask.ts](ask.ts.md) (15 shared connections)
- [runs.ts](runs.ts.md) (12 shared connections)
- [versions.ts](versions.ts.md) (12 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (10 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [server/network.ts](server-network.ts.md) (10 shared connections)
- [ref_react](ref_react.md) (9 shared connections)
- [Review Focus](Review_Focus.md) (9 shared connections)

## Source Files

- `src/db/client.ts`
- `src/db/schema.ts`
- `src/env.ts`
- `src/server/auth/account.ts`
- `src/server/auth/links.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/rules.ts`
- `src/server/auth/signup.ts`
- `src/server/chat/messages.ts`
- `src/server/mcpKeys.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 446 (98%)
- INFERRED: 7 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*