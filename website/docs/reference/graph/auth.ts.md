---
title: "auth.ts"
sidebar_position: 51
---
# auth.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 24 nodes · cohesion 0.15

## Key Concepts

- **auth.ts** (34 connections) — `src/auth.ts`
- **auth/actions.ts** (27 connections) — `src/server/auth/actions.ts`
- **middleware.ts** (8 connections) — `src/middleware.ts`
- **signupAction()** (7 connections) — `src/server/auth/actions.ts`
- **ref_next_auth** (6 connections)
- **clientIp()** (6 connections) — `src/server/auth/rateLimit.ts`
- **loginAction()** (5 connections) — `src/server/auth/actions.ts`
- **resetPasswordAction()** (5 connections) — `src/server/auth/actions.ts`
- **text()** (5 connections) — `src/server/auth/actions.ts`
- **auth.config.ts** (4 connections) — `src/auth.config.ts`
- **signIn** (4 connections) — `src/auth.ts`
- **middleware-paths.ts** (4 connections) — `src/middleware-paths.ts`
- **authConfig** (3 connections) — `src/auth.config.ts`
- **authDecision** (3 connections) — `src/middleware-paths.ts`
- **session.ts** (3 connections) — `src/server/auth/session.ts`
- **[...nextauth]/route.ts** (2 connections) — `src/app/api/auth/[...nextauth]/route.ts`
- **handlers** (2 connections) — `src/auth.ts`
- **LoginRateLimited** (2 connections) — `src/auth.ts`
- **isPublicPath()** (2 connections) — `src/middleware-paths.ts`
- **FormState** (2 connections) — `src/server/auth/actions.ts`
- **keepIfCurrent()** (2 connections) — `src/server/auth/session.ts`
- **{ auth }** (1 connections) — `src/middleware.ts`
- **config** (1 connections) — `src/middleware.ts`
- **PUBLIC** (1 connections) — `src/middleware-paths.ts`

## Relationships

- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (14 shared connections)
- [reset.ts](reset.ts.md) (11 shared connections)
- [auth/actions.ts](auth-actions.ts.md) (8 shared connections)
- [ask/route.ts](ask-route.ts.md) (2 shared connections)
- [explain/route.ts](explain-route.ts.md) (2 shared connections)
- [sessions.ts](sessions.ts.md) (2 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (2 shared connections)
- [Shell.tsx](Shell.tsx.md) (2 shared connections)
- [Button](Button.md) (2 shared connections)
- [next-auth.d.ts](next-auth.d.ts.md) (1 shared connections)
- [NotFoundError](NotFoundError.md) (1 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (1 shared connections)

## Source Files

- `src/app/api/auth/[...nextauth]/route.ts`
- `src/auth.config.ts`
- `src/auth.ts`
- `src/middleware-paths.ts`
- `src/middleware.ts`
- `src/server/auth/actions.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/session.ts`

## Audit Trail

- EXTRACTED: 92 (95%)
- INFERRED: 5 (5%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*