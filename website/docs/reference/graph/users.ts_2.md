---
title: "users.ts"
sidebar_position: 162
---
# users.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 22 nodes · cohesion 0.19

## Key Concepts

- **users.ts** (60 connections) — `src/server/admin/users.ts`
- **sendPasswordMail()** (10 connections) — `src/server/admin/users.ts`
- **setSuspended()** (9 connections) — `src/server/admin/users.ts`
- **unlockUser()** (9 connections) — `src/server/admin/users.ts`
- **clearAttempts()** (9 connections) — `src/server/auth/rateLimit.ts`
- **선택 없이 고치는 것 (내가 정함, 사용자에게 보고함)** (8 connections) — `docs/superpowers/specs/2026-12-18-deferred-polish-design.md`
- **deleteInvitedAccount()** (8 connections) — `src/server/admin/users.ts`
- **record()** (8 connections) — `src/server/admin/users.ts`
- **setAdmin()** (8 connections) — `src/server/admin/users.ts`
- **revokePendingLinks()** (8 connections) — `src/server/auth/links.ts`
- **canonicalId()** (7 connections) — `src/server/admin/users.ts`
- **assertAnotherActiveAdmin()** (5 connections) — `src/server/admin/users.ts`
- **findTarget()** (5 connections) — `src/server/admin/users.ts`
- **countActiveAdmins()** (4 connections) — `src/server/admin/users.ts`
- **lockActiveAdmins()** (4 connections) — `src/server/admin/users.ts`
- **Task 5: ShareDialog 접근성, unlockUser 트랜잭션, 레일 관리자 링크 시험** (3 connections) — `docs/superpowers/plans/2026-12-18-deferred-polish.md`
- **AdminActor** (2 connections) — `src/server/admin/users.ts`
- **ADMIN_MESSAGES** (1 connections) — `src/server/admin/users.ts`
- **AdminActionRow** (1 connections) — `src/server/admin/users.ts`
- **AdminUserRow** (1 connections) — `src/server/admin/users.ts`
- **COMMAND_ACTOR** (1 connections) — `src/server/admin/users.ts`
- **Target** (1 connections) — `src/server/admin/users.ts`

## Relationships

- [users.ts](users.ts.md) (18 shared connections)
- [checkEmail](checkEmail.md) (11 shared connections)
- [password.ts](password.ts.md) (10 shared connections)
- [server/share.ts](server-share.ts.md) (7 shared connections)
- [account.ts](account.ts.md) (7 shared connections)
- [reset.ts](reset.ts.md) (6 shared connections)
- [DiagramState](DiagramState.md) (6 shared connections)
- [server/health.ts](server-health.ts.md) (5 shared connections)
- [redirectToLogin](redirectToLogin.md) (3 shared connections)
- [파일 구조](파일_구조.md) (2 shared connections)
- [schema.ts](schema.ts.md) (2 shared connections)
- [requireAdmin](requireAdmin.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-18-deferred-polish.md`
- `docs/superpowers/specs/2026-12-18-deferred-polish-design.md`
- `src/server/admin/users.ts`
- `src/server/auth/links.ts`
- `src/server/auth/rateLimit.ts`

## Audit Trail

- EXTRACTED: 119 (92%)
- INFERRED: 10 (8%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*