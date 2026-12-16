---
title: "auth.ts"
sidebar_position: 40
---
# auth.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 40 nodes · cohesion 0.09

## Key Concepts

- **auth.ts** (41 connections) — `src/auth.ts`
- **auth/actions.ts** (32 connections) — `src/server/auth/actions.ts`
- **Task 2: 로그인·세션·MCP 의 멈춤과 마지막 로그인, MCP 키 작은 고침** (10 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **로그인·세션에 미치는 것** (8 connections) — `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- **middleware.ts** (8 connections) — `src/middleware.ts`
- **requestPasswordReset()** (8 connections) — `src/server/auth/reset.ts`
- **verifyMcpKey()** (8 connections) — `src/server/mcpKeys.ts`
- **보안 작은 고침 (개선 묶음 A)** (7 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **ref_next_auth** (7 connections)
- **signupAction()** (7 connections) — `src/server/auth/actions.ts`
- **createMcpKey()** (7 connections) — `src/server/mcpKeys.ts`
- **signIn** (6 connections) — `src/auth.ts`
- **loginAction()** (6 connections) — `src/server/auth/actions.ts`
- **resetPasswordAction()** (6 connections) — `src/server/auth/actions.ts`
- **clientIp()** (6 connections) — `src/server/auth/rateLimit.ts`
- **text()** (5 connections) — `src/server/auth/actions.ts`
- **auth.config.ts** (4 connections) — `src/auth.config.ts`
- **middleware-paths.ts** (4 connections) — `src/middleware-paths.ts`
- **currentSessionVersion()** (4 connections) — `src/server/auth/password.ts`
- **항목** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **확인** (3 connections) — `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- **authConfig** (3 connections) — `src/auth.config.ts`
- **authDecision** (3 connections) — `src/middleware-paths.ts`
- **session.ts** (3 connections) — `src/server/auth/session.ts`
- **keepIfCurrent()** (3 connections) — `src/server/auth/session.ts`
- *... and 15 more nodes in this community*

## Relationships

- [schema.ts](schema.ts.md) (21 shared connections)
- [ref_react](ref_react.md) (15 shared connections)
- [users.ts](users.ts.md) (8 shared connections)
- [Button](Button.md) (8 shared connections)
- [auth/rules.ts](auth-rules.ts.md) (8 shared connections)
- [auth](auth.md) (6 shared connections)
- [Review Focus](Review_Focus.md) (4 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (3 shared connections)
- [ValidationError](ValidationError.md) (3 shared connections)
- [chat/route.ts](chat-route.ts.md) (2 shared connections)
- [Shell.tsx](Shell.tsx.md) (2 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- `docs/superpowers/specs/2026-11-27-security-small-fixes-design.md`
- `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- `src/app/api/auth/[...nextauth]/route.ts`
- `src/auth.config.ts`
- `src/auth.ts`
- `src/middleware-paths.ts`
- `src/middleware.ts`
- `src/server/auth/actions.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`
- `src/server/auth/session.ts`
- `src/server/mcpKeys.ts`

## Audit Trail

- EXTRACTED: 132 (84%)
- INFERRED: 26 (16%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*