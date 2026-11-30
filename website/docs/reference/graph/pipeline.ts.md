---
title: "pipeline.ts"
sidebar_position: 25
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 38 nodes · cohesion 0.12

## Key Concepts

- **ask.ts** (71 connections) — `src/server/chat/ask.ts`
- **runChatTurn()** (26 connections) — `src/server/chat/pipeline.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **ChatEvent** (13 connections) — `src/server/chat/events.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **TurnRecorder** (11 connections) — `src/server/chat/turnLog.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **sessionTurn()** (9 connections) — `src/server/chat/pipeline.ts`
- **실패 관측과 대화 저장 안전 (묶음 D) 구현 계획** (7 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **POST()** (7 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **.emit()** (7 connections) — `src/server/chat/pipeline.ts`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- **startTurnLog()** (7 connections) — `src/server/chat/turnLog.ts`
- **userId()** (6 connections) — `src/app/(app)/actions.ts`
- **touchSession()** (6 connections) — `src/server/chat/sessions.ts`
- **withUserTurnSlot()** (6 connections) — `src/server/chat/userTurns.ts`
- **Task 4: `turn_logs` 표와 기록 객체** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **.emit()** (5 connections) — `src/server/chat/ask.ts`
- **guardEmit()** (5 connections) — `src/server/chat/pipeline.ts`
- **streamFailure()** (5 connections) — `src/server/chat/pipeline.ts`
- **.set()** (5 connections) — `src/server/chat/turnLog.ts`
- **.reject()** (4 connections) — `src/server/chat/turnLog.ts`
- *... and 13 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (28 shared connections)
- [ask/route.ts](ask-route.ts.md) (19 shared connections)
- [schema.ts](schema.ts.md) (19 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (15 shared connections)
- [sessions.ts](sessions.ts.md) (14 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [turn.ts](turn.ts.md) (7 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)
- [start.ts](start.ts.md) (5 shared connections)
- [createJsonlParser](createJsonlParser.md) (4 shared connections)
- [NotFoundError](NotFoundError.md) (4 shared connections)
- [samples.ts](samples.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `src/app/(app)/actions.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/userTurns.ts`

## Audit Trail

- EXTRACTED: 196 (78%)
- INFERRED: 54 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*