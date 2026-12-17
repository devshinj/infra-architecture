---
title: "password.ts"
sidebar_position: 52
---
# password.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 29 nodes · cohesion 0.11

## Key Concepts

- **password.ts** (27 connections) — `src/server/auth/password.ts`
- **rateLimit.ts** (25 connections) — `src/server/auth/rateLimit.ts`
- **claimAttempt()** (17 connections) — `src/server/auth/rateLimit.ts`
- **Task 2: 로그인·세션·MCP 의 멈춤과 마지막 로그인, MCP 키 작은 고침** (10 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **Review Focus** (9 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **attemptLogin()** (9 connections) — `src/server/auth/password.ts`
- **로그인·세션에 미치는 것** (8 connections) — `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- **MailOutcome** (8 connections) — `src/server/auth/reset.ts`
- **Task 7: 관리자 화면** (7 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **LIMITS** (7 connections) — `src/server/auth/rateLimit.ts`
- **verifyCredentials()** (5 connections) — `src/server/auth/password.ts`
- **compareAgainstFakeHash()** (4 connections) — `src/server/auth/password.ts`
- **currentSessionVersion()** (4 connections) — `src/server/auth/password.ts`
- **Task 5: 내 계정 서버 기능** (3 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **계정과 관리자 Implementation Plan** (3 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **authAttempts** (3 connections) — `src/db/schema.ts`
- **UNKNOWN_IP** (3 connections) — `src/server/auth/rateLimit.ts`
- **Global Constraints** (2 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **Task 1: 마이그레이션 0017과 스키마** (2 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- **ref_bcryptjs** (2 connections)
- **LoginResult** (2 connections) — `src/server/auth/password.ts`
- **countRecent()** (2 connections) — `src/server/auth/rateLimit.ts`
- **Limit** (2 connections) — `src/server/auth/rateLimit.ts`
- **NO_RELEASE()** (2 connections) — `src/server/auth/rateLimit.ts`
- **2026-12-16-accounts-admin.md** (1 connections) — `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- *... and 4 more nodes in this community*

## Relationships

- [users.ts](users.ts.md) (14 shared connections)
- [reset.ts](reset.ts.md) (13 shared connections)
- [auth/rules.ts](auth-rules.ts.md) (13 shared connections)
- [Button](Button.md) (11 shared connections)
- [schema.ts](schema.ts.md) (7 shared connections)
- [auth.ts](auth.ts.md) (7 shared connections)
- [server/share.ts](server-share.ts.md) (6 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (4 shared connections)
- [server/health.ts](server-health.ts.md) (4 shared connections)
- [ref_react](ref_react.md) (3 shared connections)
- [NetworkKnowledgePage.tsx](NetworkKnowledgePage.tsx.md) (2 shared connections)
- [계정과 관리자 — 설계](계정과_관리자_—_설계.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-16-accounts-admin.md`
- `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- `src/db/schema.ts`
- `src/server/auth/password.ts`
- `src/server/auth/rateLimit.ts`
- `src/server/auth/reset.ts`

## Audit Trail

- EXTRACTED: 99 (77%)
- INFERRED: 29 (23%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*