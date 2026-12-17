---
title: "server/health.ts"
sidebar_position: 113
---
# server/health.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 13 nodes · cohesion 0.22

## Key Concepts

- **client.ts** (36 connections) — `src/db/client.ts`
- **db** (29 connections) — `src/db/client.ts`
- **server/health.ts** (8 connections) — `src/server/health.ts`
- **api/health/route.ts** (6 connections) — `src/app/api/health/route.ts`
- **GET()** (3 connections) — `src/app/api/health/route.ts`
- **checkHealth()** (3 connections) — `src/server/health.ts`
- **pingDb()** (3 connections) — `src/server/health.ts`
- **ref_postgres** (2 connections)
- **dynamic** (1 connections) — `src/app/api/health/route.ts`
- **holder** (1 connections) — `src/db/client.ts`
- **makeDb()** (1 connections) — `src/db/client.ts`
- **Health** (1 connections) — `src/server/health.ts`
- **HEALTH_TIMEOUT_MS** (1 connections) — `src/server/health.ts`

## Relationships

- [start.ts](start.ts.md) (8 shared connections)
- [reset.ts](reset.ts.md) (5 shared connections)
- [password.ts](password.ts.md) (4 shared connections)
- [ask.ts](ask.ts.md) (4 shared connections)
- [DiagramState](DiagramState.md) (3 shared connections)
- [schema.ts](schema.ts.md) (3 shared connections)
- [versions.ts](versions.ts.md) (3 shared connections)
- [users.ts](users.ts.md) (2 shared connections)
- [Button](Button.md) (2 shared connections)
- [auth/rules.ts](auth-rules.ts.md) (2 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (2 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (2 shared connections)

## Source Files

- `src/app/api/health/route.ts`
- `src/db/client.ts`
- `src/server/health.ts`

## Audit Trail

- EXTRACTED: 77 (99%)
- INFERRED: 1 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*