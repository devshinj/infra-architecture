---
title: "runChatTurn"
sidebar_position: 11
---
# runChatTurn

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 46 nodes · cohesion 0.09

## Key Concepts

- **runChatTurn()** (26 connections) — `src/server/chat/pipeline.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **TurnRecorder** (11 connections) — `src/server/chat/turnLog.ts`
- **writeTurnLog()** (10 connections) — `src/server/turnLogs.ts`
- **sessionTurn()** (9 connections) — `src/server/chat/pipeline.ts`
- **endStatus()** (8 connections) — `src/server/chat/turnLog.ts`
- **실패 관측과 대화 저장 안전 (묶음 D) 구현 계획** (7 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **POST()** (7 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **instrumentation-node.ts** (7 connections) — `src/instrumentation-node.ts`
- **.emit()** (7 connections) — `src/server/chat/pipeline.ts`
- **errorText()** (7 connections) — `src/server/chat/turnLog.ts`
- **startTurnLog()** (7 connections) — `src/server/chat/turnLog.ts`
- **withUserTurnSlot()** (7 connections) — `src/server/chat/userTurns.ts`
- **Task 6: 노드 질문 차례 기록** (6 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **userId()** (6 connections) — `src/app/(app)/actions.ts`
- **학습 모드 1차 Implementation Plan** (5 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **Task 4: `turn_logs` 표와 기록 객체** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 7: 서버가 켜질 때 90일 지우기** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **guardEmit()** (5 connections) — `src/server/chat/pipeline.ts`
- **.set()** (5 connections) — `src/server/chat/turnLog.ts`
- **startTurnLogPurge()** (5 connections) — `src/server/turnLogs.ts`
- *... and 21 more nodes in this community*

## Relationships

- [ask/route.ts](ask-route.ts.md) (26 shared connections)
- [pipeline.ts](pipeline.ts.md) (23 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (11 shared connections)
- [schema.ts](schema.ts.md) (11 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (6 shared connections)
- [sessions.ts](sessions.ts.md) (6 shared connections)
- [turn.ts](turn.ts.md) (5 shared connections)
- [auth](auth.md) (4 shared connections)
- [server/flows.ts](server-flows.ts.md) (3 shared connections)
- [Review Focus](Review_Focus.md) (2 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (2 shared connections)
- [userTurns.ts](userTurns.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `src/app/(app)/actions.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/env.ts`
- `src/instrumentation-node.ts`
- `src/instrumentation.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/userTurns.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 136 (68%)
- INFERRED: 64 (32%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*