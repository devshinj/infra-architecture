---
title: "reset.ts"
sidebar_position: 60
---
# reset.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 26 nodes · cohesion 0.14

## Key Concepts

- **reset.ts** (43 connections) — `src/server/auth/reset.ts`
- **ref_drizzle_orm** (27 connections)
- **env.ts** (15 connections) — `src/env.ts`
- **links.ts** (10 connections) — `src/server/auth/links.ts`
- **env** (9 connections) — `src/env.ts`
- **resetPassword()** (9 connections) — `src/server/auth/reset.ts`
- **revokePendingLinks()** (8 connections) — `src/server/auth/links.ts`
- **sendMail()** (8 connections) — `src/server/auth/mailer.ts`
- **getPasswordLink()** (8 connections) — `src/server/auth/reset.ts`
- **issuePasswordLink()** (8 connections) — `src/server/auth/reset.ts`
- **requestPasswordReset()** (8 connections) — `src/server/auth/reset.ts`
- **Task 3: 비밀번호 링크(재설정·초대) 함께 쓰기** (7 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **mailer.ts** (6 connections) — `src/server/auth/mailer.ts`
- **reset/[token]/page.tsx** (5 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **url.ts** (5 connections) — `src/server/mcp/url.ts`
- **PasswordLinkPurpose** (4 connections) — `src/db/schema.ts`
- **isResetTokenUsable()** (4 connections) — `src/server/auth/reset.ts`
- **sha256()** (4 connections) — `src/server/auth/reset.ts`
- **ResetPasswordPage()** (3 connections) — `src/app/(auth)/reset/[token]/page.tsx`
- **passwordResetTokens** (3 connections) — `src/db/schema.ts`
- **sendPasswordLinkMail()** (3 connections) — `src/server/auth/reset.ts`
- **ref_nodemailer** (1 connections)
- **AUTH_SECRET_MIN** (1 connections) — `src/env.ts`
- **envSchema** (1 connections) — `src/env.ts`
- **ResetResult** (1 connections) — `src/server/auth/reset.ts`
- *... and 1 more nodes in this community*

## Relationships

- [Button](Button.md) (15 shared connections)
- [password.ts](password.ts.md) (13 shared connections)
- [ref_react](ref_react.md) (12 shared connections)
- [users.ts](users.ts.md) (11 shared connections)
- [schema.ts](schema.ts.md) (10 shared connections)
- [auth/rules.ts](auth-rules.ts.md) (9 shared connections)
- [server/health.ts](server-health.ts.md) (5 shared connections)
- [server/share.ts](server-share.ts.md) (4 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (3 shared connections)
- [DiagramState](DiagramState.md) (3 shared connections)
- [deps.ts](deps.ts.md) (3 shared connections)
- [start.ts](start.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- `src/app/(auth)/reset/[token]/page.tsx`
- `src/db/schema.ts`
- `src/env.ts`
- `src/server/auth/links.ts`
- `src/server/auth/mailer.ts`
- `src/server/auth/reset.ts`
- `src/server/mcp/url.ts`

## Audit Trail

- EXTRACTED: 145 (94%)
- INFERRED: 9 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*