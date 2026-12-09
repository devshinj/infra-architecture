---
title: "ask/route.ts"
sidebar_position: 34
---
# ask/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 33 nodes · cohesion 0.09

## Key Concepts

- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **chat/route.ts** (32 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (6 connections) — `src/server/chat/stream.ts`
- **SESSION_GONE_MESSAGE** (5 connections) — `src/server/chat/events.ts`
- **GENERIC_ERROR_MESSAGE** (5 connections) — `src/server/chat/pipeline.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **message.ts** (4 connections) — `src/domain/message.ts`
- **MESSAGE_MAX** (4 connections) — `src/domain/message.ts`
- **NODE_GONE_MESSAGE** (4 connections) — `src/server/chat/events.ts`
- **src_server_chat_pipeline_busy_message** (4 connections)
- **ChatTurnResult** (3 connections) — `src/server/chat/pipeline.ts`
- **resolveDeps()** (3 connections) — `src/server/explain.ts`
- **resolveDeps()** (3 connections) — `src/server/flowSuggest.ts`
- **json()** (2 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **AskTurnResult** (2 connections) — `src/server/chat/ask.ts`
- **setChatDepsForTest()** (2 connections) — `src/server/chat/deps.ts`
- **ChatSessionTarget** (2 connections) — `src/server/chat/pipeline.ts`
- **line()** (2 connections) — `src/server/chat/stream.ts`
- **BodySchema** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **dynamic** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **maxDuration** (1 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- *... and 8 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (9 shared connections)
- [runChatTurn](runChatTurn.md) (7 shared connections)
- [pipeline.ts](pipeline.ts.md) (7 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (5 shared connections)
- [sessions.ts](sessions.ts.md) (5 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (5 shared connections)
- [schema.ts](schema.ts.md) (5 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (4 shared connections)
- [ValidationError](ValidationError.md) (3 shared connections)
- [auth](auth.md) (3 shared connections)
- [config.ts](config.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/domain/message.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/deps.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/stream.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`

## Audit Trail

- EXTRACTED: 123 (98%)
- INFERRED: 3 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*