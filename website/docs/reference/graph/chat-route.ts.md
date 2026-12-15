---
title: "chat/route.ts"
sidebar_position: 45
---
# chat/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 31 nodes · cohesion 0.10

## Key Concepts

- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (7 connections) — `src/server/chat/stream.ts`
- **runTextTurn()** (7 connections) — `src/server/chat/textTurn.ts`
- **5.6 대화: AI 가 그리고 고치기 [설계자 판단]** (6 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **SESSION_GONE_MESSAGE** (5 connections) — `src/server/chat/events.ts`
- **GENERIC_ERROR_MESSAGE** (5 connections) — `src/server/chat/pipeline.ts`
- **NODE_GONE_MESSAGE** (4 connections) — `src/server/chat/events.ts`
- **src_server_chat_pipeline_busy_message** (4 connections)
- **한 차례의 흐름 (`src/server/guide/`)** (3 connections) — `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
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
- *... and 6 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (11 shared connections)
- [turnShell.ts](turnShell.ts.md) (9 shared connections)
- [sessions.ts](sessions.ts.md) (9 shared connections)
- [pipeline.ts](pipeline.ts.md) (7 shared connections)
- [ValidationError](ValidationError.md) (6 shared connections)
- [projects.ts](projects.ts.md) (6 shared connections)
- [qwen.ts](qwen.ts.md) (6 shared connections)
- [textTurn.ts](textTurn.ts.md) (6 shared connections)
- [events.ts](events.ts.md) (5 shared connections)
- [auth](auth.md) (4 shared connections)
- [MentionInput.tsx](MentionInput.tsx.md) (4 shared connections)
- [diagramText.ts](diagramText.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/stream.ts`
- `src/server/chat/textTurn.ts`

## Audit Trail

- EXTRACTED: 128 (88%)
- INFERRED: 17 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*