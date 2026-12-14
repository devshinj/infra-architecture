---
title: "runChatTurn"
sidebar_position: 34
---
# runChatTurn

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 34 nodes · cohesion 0.11

## Key Concepts

- **turnLog.ts** (22 connections) — `src/server/chat/turnLog.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **TurnRecorder** (14 connections) — `src/server/chat/turnLog.ts`
- **writeTurnLog()** (11 connections) — `src/server/turnLogs.ts`
- **endStatus()** (10 connections) — `src/server/chat/turnLog.ts`
- **errorText()** (9 connections) — `src/server/chat/turnLog.ts`
- **실패 관측과 대화 저장 안전 (묶음 D) 구현 계획** (7 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **instrumentation-node.ts** (7 connections) — `src/instrumentation-node.ts`
- **LEARNING_LOCKED_MESSAGE** (7 connections) — `src/server/guide/runs.ts`
- **Task 6: 노드 질문 차례 기록** (6 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 4: `turn_logs` 표와 기록 객체** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 7: 서버가 켜질 때 90일 지우기** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **.time()** (5 connections) — `src/server/chat/turnLog.ts`
- **startTurnLogPurge()** (5 connections) — `src/server/turnLogs.ts`
- **.reject()** (4 connections) — `src/server/chat/turnLog.ts`
- **turnLogs** (3 connections) — `src/db/schema.ts`
- **productionChecks()** (3 connections) — `src/env.ts`
- **checkProductionEnv()** (3 connections) — `src/instrumentation-node.ts`
- **startBackgroundJobs()** (3 connections) — `src/instrumentation-node.ts`
- **register()** (3 connections) — `src/instrumentation.ts`
- **.row()** (3 connections) — `src/server/chat/turnLog.ts`
- **TurnRoute** (3 connections) — `src/server/chat/turnLog.ts`
- **purgeTurnLogs()** (3 connections) — `src/server/turnLogs.ts`
- *... and 9 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (23 shared connections)
- [pipeline.ts](pipeline.ts.md) (14 shared connections)
- [textTurn.ts](textTurn.ts.md) (12 shared connections)
- [schema.ts](schema.ts.md) (10 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (6 shared connections)
- [ValidationError](ValidationError.md) (4 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (2 shared connections)
- [reset.ts](reset.ts.md) (2 shared connections)
- [runs.ts](runs.ts.md) (2 shared connections)
- [turn.ts](turn.ts.md) (1 shared connections)
- [settle.ts](settle.ts.md) (1 shared connections)
- [projects.ts](projects.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `src/db/schema.ts`
- `src/env.ts`
- `src/instrumentation-node.ts`
- `src/instrumentation.ts`
- `src/server/chat/turnLog.ts`
- `src/server/guide/runs.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 94 (66%)
- INFERRED: 49 (34%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*