---
title: "ask/route.ts"
sidebar_position: 6
---
# ask/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 52 nodes · cohesion 0.07

## Key Concepts

- **ask.ts** (71 connections) — `src/server/chat/ask.ts`
- **events.ts** (36 connections) — `src/server/chat/events.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **chat/route.ts** (32 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **messages.ts** (20 connections) — `src/server/chat/messages.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **MessageMeta** (18 connections) — `src/server/chat/events.ts`
- **Warning** (14 connections) — `src/domain/types.ts`
- **listMessages()** (13 connections) — `src/server/chat/messages.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **ClarifyQuestion** (8 connections) — `src/domain/clarify.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- **WarningCounts** (6 connections) — `src/domain/warnings.ts`
- **touchSession()** (6 connections) — `src/server/chat/sessions.ts`
- **streamTurn()** (6 connections) — `src/server/chat/stream.ts`
- **.emit()** (5 connections) — `src/server/chat/ask.ts`
- **SESSION_GONE_MESSAGE** (5 connections) — `src/server/chat/events.ts`
- **GENERIC_ERROR_MESSAGE** (5 connections) — `src/server/chat/pipeline.ts`
- **streamFailure()** (5 connections) — `src/server/chat/pipeline.ts`
- **glossaryBlock()** (4 connections) — `src/domain/glossaryMatch.ts`
- **GuideNote** (4 connections) — `src/domain/guides/types.ts`
- **message.ts** (4 connections) — `src/domain/message.ts`
- *... and 27 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (29 shared connections)
- [runChatTurn](runChatTurn.md) (26 shared connections)
- [sessions.ts](sessions.ts.md) (19 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (16 shared connections)
- [turn.ts](turn.ts.md) (12 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (10 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)
- [deps.ts](deps.ts.md) (6 shared connections)
- [guideView](guideView.md) (6 shared connections)
- [auth](auth.md) (5 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/domain/clarify.ts`
- `src/domain/glossaryMatch.ts`
- `src/domain/guides/types.ts`
- `src/domain/message.ts`
- `src/domain/types.ts`
- `src/domain/warnings.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/stream.ts`

## Audit Trail

- EXTRACTED: 304 (96%)
- INFERRED: 12 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*