---
title: "ask.ts"
sidebar_position: 35
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 33 nodes · cohesion 0.11

## Key Concepts

- **ask.ts** (71 connections) — `src/server/chat/ask.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **ChatEvent** (14 connections) — `src/server/chat/events.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **createThinkStripper()** (9 connections) — `src/server/llm/think.ts`
- **.emit()** (7 connections) — `src/server/chat/pipeline.ts`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- **withUserTurnSlot()** (7 connections) — `src/server/chat/userTurns.ts`
- **MissingItem** (6 connections) — `src/domain/missing.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **touchSession()** (6 connections) — `src/server/chat/sessions.ts`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **.emit()** (5 connections) — `src/server/chat/ask.ts`
- **guardEmit()** (5 connections) — `src/server/chat/pipeline.ts`
- **streamFailure()** (5 connections) — `src/server/chat/pipeline.ts`
- **.set()** (5 connections) — `src/server/chat/turnLog.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **think.ts** (5 connections) — `src/server/llm/think.ts`
- **turnSignals()** (4 connections) — `src/server/chat/pipeline.ts`
- **한 차례의 흐름 (`src/server/guide/`)** (3 connections) — `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- **isAssumptionChangeMessage()** (3 connections) — `src/domain/assumptions.ts`
- **hasNode()** (3 connections) — `src/server/chat/ask.ts`
- *... and 8 more nodes in this community*

## Relationships

- [runChatTurn](runChatTurn.md) (26 shared connections)
- [pipeline.ts](pipeline.ts.md) (26 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (18 shared connections)
- [ask/route.ts](ask-route.ts.md) (9 shared connections)
- [sessions.ts](sessions.ts.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (8 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (5 shared connections)
- [missing.ts](missing.ts.md) (5 shared connections)
- [failReason](failReason.md) (5 shared connections)
- [schema.ts](schema.ts.md) (4 shared connections)
- [clef.ts](clef.ts.md) (4 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/assumptions.ts`
- `src/domain/missing.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/userTurns.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/think.ts`

## Audit Trail

- EXTRACTED: 183 (87%)
- INFERRED: 28 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*