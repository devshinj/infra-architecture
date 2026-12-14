---
title: "ask/route.ts"
sidebar_position: 18
---
# ask/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 40 nodes · cohesion 0.08

## Key Concepts

- **events.ts** (42 connections) — `src/server/chat/events.ts`
- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **MessageMeta** (19 connections) — `src/server/chat/events.ts`
- **Warning** (14 connections) — `src/domain/types.ts`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **ArrangeChoice** (11 connections) — `src/domain/layoutRequest.ts`
- **ref_zod** (10 connections)
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **ClarifyQuestion** (8 connections) — `src/domain/clarify.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (7 connections) — `src/server/chat/stream.ts`
- **WarningCounts** (6 connections) — `src/domain/warnings.ts`
- **ChatTurnResult** (6 connections) — `src/server/chat/turnShell.ts`
- **SESSION_GONE_MESSAGE** (5 connections) — `src/server/chat/events.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **GuideNote** (4 connections) — `src/domain/guides/types.ts`
- **message.ts** (4 connections) — `src/domain/message.ts`
- **MESSAGE_MAX** (4 connections) — `src/domain/message.ts`
- **NODE_GONE_MESSAGE** (4 connections) — `src/server/chat/events.ts`
- **src_server_chat_pipeline_busy_message** (4 connections)
- **line()** (3 connections) — `src/server/chat/stream.ts`
- **json()** (2 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- *... and 15 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (23 shared connections)
- [pipeline.ts](pipeline.ts.md) (13 shared connections)
- [textTurn.ts](textTurn.ts.md) (10 shared connections)
- [sessions.ts](sessions.ts.md) (9 shared connections)
- [ValidationError](ValidationError.md) (7 shared connections)
- [projects.ts](projects.ts.md) (7 shared connections)
- [\[diagramId\]/page.tsx]([diagramId]-page.tsx.md) (7 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (7 shared connections)
- [runs.ts](runs.ts.md) (5 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (4 shared connections)
- [DiagramState](DiagramState.md) (4 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/domain/clarify.ts`
- `src/domain/guides/types.ts`
- `src/domain/layoutRequest.ts`
- `src/domain/message.ts`
- `src/domain/types.ts`
- `src/domain/warnings.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/deps.ts`
- `src/server/chat/events.ts`
- `src/server/chat/stream.ts`
- `src/server/chat/turnShell.ts`

## Audit Trail

- EXTRACTED: 226 (96%)
- INFERRED: 9 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*