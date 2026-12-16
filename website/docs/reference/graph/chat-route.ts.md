---
title: "chat/route.ts"
sidebar_position: 53
---
# chat/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 28 nodes · cohesion 0.10

## Key Concepts

- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (7 connections) — `src/server/chat/stream.ts`
- **Task 1: 서버 문법 검사와 운영 빌드 확인** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **GENERIC_ERROR_MESSAGE** (5 connections) — `src/server/chat/pipeline.ts`
- **message.ts** (4 connections) — `src/domain/message.ts`
- **MESSAGE_MAX** (4 connections) — `src/domain/message.ts`
- **src_server_chat_pipeline_busy_message** (4 connections)
- **message()** (4 connections) — `src/ui/flows/useFlows.ts`
- **line()** (3 connections) — `src/server/chat/stream.ts`
- **json()** (2 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **AskTurnResult** (2 connections) — `src/server/chat/ask.ts`
- **src_server_chat_pipeline_chatturnresult** (2 connections)
- **BodySchema** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **dynamic** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **maxDuration** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **runtime** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **BodySchema** (1 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **dynamic** (1 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **maxDuration** (1 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **runtime** (1 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **src_server_chat_ask_node_gone_message** (1 connections)
- *... and 3 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (23 shared connections)
- [ValidationError](ValidationError.md) (6 shared connections)
- [auth](auth.md) (6 shared connections)
- [deps.ts](deps.ts.md) (6 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (4 shared connections)
- [read.ts](read.ts.md) (4 shared connections)
- [sessions.ts](sessions.ts.md) (3 shared connections)
- [pipeline.ts](pipeline.ts.md) (3 shared connections)
- [versions.ts](versions.ts.md) (2 shared connections)
- [NotFoundError](NotFoundError.md) (2 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (2 shared connections)
- [projects.ts](projects.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/domain/message.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/stream.ts`
- `src/ui/flows/useFlows.ts`

## Audit Trail

- EXTRACTED: 108 (94%)
- INFERRED: 7 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*