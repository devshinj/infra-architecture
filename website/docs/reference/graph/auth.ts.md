---
title: "auth.ts"
sidebar_position: 53
---
# auth.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 31 nodes · cohesion 0.12

## Key Concepts

- **auth.ts** (42 connections) — `src/auth.ts`
- **auth/actions.ts** (35 connections) — `src/server/auth/actions.ts`
- **Task 2: 로그인·세션·MCP 의 멈춤과 마지막 로그인, MCP 키 작은 고침** (10 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **signupAction()** (10 connections) — `src/server/auth/actions.ts`
- **resetPassword()** (9 connections) — `src/server/auth/reset.ts`
- **로그인·세션에 미치는 것** (8 connections) — `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- **loginAction()** (8 connections) — `src/server/auth/actions.ts`
- **requestPasswordReset()** (8 connections) — `src/server/auth/reset.ts`
- **보안 작은 고침 (개선 묶음 A)** (7 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **ref_next_auth** (7 connections)
- **requestResetAction()** (7 connections) — `src/server/auth/actions.ts`
- **signIn** (6 connections) — `src/auth.ts`
- **resetPasswordAction()** (6 connections) — `src/server/auth/actions.ts`
- **clientIp()** (6 connections) — `src/server/auth/rateLimit.ts`
- **text()** (5 connections) — `src/server/auth/actions.ts`
- **auth.config.ts** (4 connections) — `src/auth.config.ts`
- **currentSessionVersion()** (4 connections) — `src/server/auth/password.ts`
- **항목** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **확인** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **authConfig** (3 connections) — `src/auth.config.ts`
- **session.ts** (3 connections) — `src/server/auth/session.ts`
- **keepIfCurrent()** (3 connections) — `src/server/auth/session.ts`
- **[...nextauth]/route.ts** (2 connections) — `src/app/api/auth/[...nextauth]/route.ts`
- **handlers** (2 connections) — `src/auth.ts`
- **LoginRateLimited** (2 connections) — `src/auth.ts`
- *... and 6 more nodes in this community*

## Relationships

- [ref_react](ref_react.md) (14 shared connections)
- [password.ts](password.ts.md) (13 shared connections)
- [redirectToLogin](redirectToLogin.md) (10 shared connections)
- [reset.ts](reset.ts.md) (10 shared connections)
- [Button](Button.md) (9 shared connections)
- [server/share.ts](server-share.ts.md) (8 shared connections)
- [checkEmail](checkEmail.md) (7 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (6 shared connections)
- [requireAdmin](requireAdmin.md) (3 shared connections)
- [users.ts](users.ts.md) (3 shared connections)
- [ask.ts](ask.ts.md) (2 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- `src/app/api/auth/[...nextauth]/route.ts`
- `src/auth.config.ts`
- `src/auth.ts`
- `src/server/auth/actions.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/session.ts`

## Audit Trail

- EXTRACTED: 129 (83%)
- INFERRED: 27 (17%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*