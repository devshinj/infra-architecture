---
title: "sessions.ts"
sidebar_position: 27
---
# sessions.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 47 nodes · cohesion 0.08

## Key Concepts

- **events.ts** (43 connections) — `src/server/chat/events.ts`
- **auth** (38 connections) — `src/auth.ts`
- **[sessionId]/route.ts** (34 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **sessions.ts** (32 connections) — `src/server/chat/sessions.ts`
- **messages.ts** (22 connections) — `src/server/chat/messages.ts`
- **MessageMeta** (20 connections) — `src/server/chat/events.ts`
- **sessions/route.ts** (18 connections) — `src/app/api/diagrams/[id]/sessions/route.ts`
- **listMessages()** (16 connections) — `src/server/chat/messages.ts`
- **Warning** (14 connections) — `src/domain/types.ts`
- **GET()** (8 connections) — `src/app/api/diagrams/[id]/sessions/route.ts`
- **ClarifyQuestion** (8 connections) — `src/domain/clarify.ts`
- **guard()** (7 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **PATCH()** (7 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **DELETE()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **failed()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **GET()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **json()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **WarningCounts** (6 connections) — `src/domain/warnings.ts`
- **asRow()** (6 connections) — `src/server/chat/sessions.ts`
- **listSessionPage()** (6 connections) — `src/server/chat/sessions.ts`
- **GENERIC_ERROR_MESSAGE** (5 connections) — `src/server/chat/pipeline.ts`
- **foldTitle()** (4 connections) — `src/server/chat/sessions.ts`
- **isDbTimestamp()** (4 connections) — `src/server/chat/sessions.ts`
- **parseCursor()** (4 connections) — `src/server/chat/sessions.ts`
- **renameSession()** (4 connections) — `src/server/chat/sessions.ts`
- *... and 22 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (26 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (19 shared connections)
- [chat/route.ts](chat-route.ts.md) (14 shared connections)
- [schema.ts](schema.ts.md) (13 shared connections)
- [pipeline.ts](pipeline.ts.md) (11 shared connections)
- [turn.ts](turn.ts.md) (8 shared connections)
- [read.ts](read.ts.md) (7 shared connections)
- [start.ts](start.ts.md) (7 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (6 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (6 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (6 shared connections)
- [ValidationError](ValidationError.md) (5 shared connections)

## Source Files

- `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- `src/app/api/diagrams/[id]/sessions/route.ts`
- `src/auth.ts`
- `src/db/schema.ts`
- `src/domain/clarify.ts`
- `src/domain/types.ts`
- `src/domain/warnings.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/sessions.ts`

## Audit Trail

- EXTRACTED: 267 (97%)
- INFERRED: 7 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*