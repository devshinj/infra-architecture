---
title: "server/health.ts"
sidebar_position: 98
---
# server/health.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 17 nodes · cohesion 0.17

## Key Concepts

- **client.ts** (36 connections) — `src/db/client.ts`
- **db** (29 connections) — `src/db/client.ts`
- **ref_drizzle_orm** (27 connections)
- **links.ts** (10 connections) — `src/server/auth/links.ts`
- **server/health.ts** (8 connections) — `src/server/health.ts`
- **api/health/route.ts** (6 connections) — `src/app/api/health/route.ts`
- **GET()** (3 connections) — `src/app/api/health/route.ts`
- **emailChangeTokens** (3 connections) — `src/db/schema.ts`
- **passwordResetTokens** (3 connections) — `src/db/schema.ts`
- **checkHealth()** (3 connections) — `src/server/health.ts`
- **pingDb()** (3 connections) — `src/server/health.ts`
- **ref_postgres** (2 connections)
- **dynamic** (1 connections) — `src/app/api/health/route.ts`
- **holder** (1 connections) — `src/db/client.ts`
- **makeDb()** (1 connections) — `src/db/client.ts`
- **Health** (1 connections) — `src/server/health.ts`
- **HEALTH_TIMEOUT_MS** (1 connections) — `src/server/health.ts`

## Relationships

- [schema.ts](schema.ts.md) (11 shared connections)
- [password.ts](password.ts.md) (9 shared connections)
- [turn.ts](turn.ts.md) (7 shared connections)
- [server/share.ts](server-share.ts.md) (6 shared connections)
- [users.ts](users.ts.md) (5 shared connections)
- [account.ts](account.ts.md) (5 shared connections)
- [reset.ts](reset.ts.md) (5 shared connections)
- [versions.ts](versions.ts.md) (5 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (3 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (3 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (3 shared connections)
- [glossary.ts](glossary.ts.md) (3 shared connections)

## Source Files

- `src/app/api/health/route.ts`
- `src/db/client.ts`
- `src/db/schema.ts`
- `src/server/auth/links.ts`
- `src/server/health.ts`

## Audit Trail

- EXTRACTED: 114 (99%)
- INFERRED: 1 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*