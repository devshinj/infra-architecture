---
title: "runChatTurn"
sidebar_position: 52
---
# runChatTurn

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 25 nodes · cohesion 0.13

## Key Concepts

- **turnLog.ts** (22 connections) — `src/server/chat/turnLog.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **errorText()** (9 connections) — `src/server/chat/turnLog.ts`
- **실패 관측과 대화 저장 안전 (묶음 D) 구현 계획** (7 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **instrumentation-node.ts** (7 connections) — `src/instrumentation-node.ts`
- **Task 7: 서버가 켜질 때 90일 지우기** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **startTurnLogPurge()** (5 connections) — `src/server/turnLogs.ts`
- **turnLogs** (3 connections) — `src/db/schema.ts`
- **productionChecks()** (3 connections) — `src/env.ts`
- **checkProductionEnv()** (3 connections) — `src/instrumentation-node.ts`
- **startBackgroundJobs()** (3 connections) — `src/instrumentation-node.ts`
- **register()** (3 connections) — `src/instrumentation.ts`
- **TurnRoute** (3 connections) — `src/server/chat/turnLog.ts`
- **purgeTurnLogs()** (3 connections) — `src/server/turnLogs.ts`
- **Review Focus** (2 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 8: 운영 로그 크기, 조회 예시, 옛 주석** (2 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **instrumentation.ts** (2 connections) — `src/instrumentation.ts`
- **rejectReasonOf()** (2 connections) — `src/server/chat/turnLog.ts`
- **2026-11-30-turn-observability.md** (1 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Global Constraints** (1 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 2: 같은 연결 다시 만들지 않기** (1 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 9: 전체 확인** (1 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **TurnLogRow** (1 connections) — `src/server/chat/turnLog.ts`
- **TURN_LOG_KEEP_DAYS** (1 connections) — `src/server/turnLogs.ts`

## Relationships

- [ask.ts](ask.ts.md) (14 shared connections)
- [schema.ts](schema.ts.md) (11 shared connections)
- [pipeline.ts](pipeline.ts.md) (8 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [textTurn.ts](textTurn.ts.md) (4 shared connections)
- [ValidationError](ValidationError.md) (2 shared connections)
- [reset.ts](reset.ts.md) (2 shared connections)
- [DiagramState](DiagramState.md) (1 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (1 shared connections)
- [projects.ts](projects.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `src/db/schema.ts`
- `src/env.ts`
- `src/instrumentation-node.ts`
- `src/instrumentation.ts`
- `src/server/chat/turnLog.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 68 (78%)
- INFERRED: 19 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*