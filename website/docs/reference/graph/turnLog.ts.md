---
title: "turnLog.ts"
sidebar_position: 77
---
# turnLog.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 23 nodes · cohesion 0.14

## Key Concepts

- **turnLog.ts** (26 connections) — `src/server/chat/turnLog.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **errorText()** (11 connections) — `src/server/chat/turnLog.ts`
- **LEARNING_LOCKED_MESSAGE** (9 connections) — `src/server/guide/runs.ts`
- **instrumentation-node.ts** (7 connections) — `src/instrumentation-node.ts`
- **Task 7: 서버가 켜질 때 90일 지우기** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **startTurnLogPurge()** (5 connections) — `src/server/turnLogs.ts`
- **turnLogs** (3 connections) — `src/db/schema.ts`
- **productionChecks()** (3 connections) — `src/env.ts`
- **checkProductionEnv()** (3 connections) — `src/instrumentation-node.ts`
- **startBackgroundJobs()** (3 connections) — `src/instrumentation-node.ts`
- **register()** (3 connections) — `src/instrumentation.ts`
- **TurnRoute** (3 connections) — `src/server/chat/turnLog.ts`
- **GuideTurnEnd** (3 connections) — `src/server/guide/turn.ts`
- **purgeTurnLogs()** (3 connections) — `src/server/turnLogs.ts`
- **Task 8: 운영 로그 크기, 조회 예시, 옛 주석** (2 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **instrumentation.ts** (2 connections) — `src/instrumentation.ts`
- **rejectReasonOf()** (2 connections) — `src/server/chat/turnLog.ts`
- **Task 2: 같은 연결 다시 만들지 않기** (1 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 9: 전체 확인** (1 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **TurnLogRow** (1 connections) — `src/server/chat/turnLog.ts`
- **TURN_LOG_KEEP_DAYS** (1 connections) — `src/server/turnLogs.ts`

## Relationships

- [ask.ts](ask.ts.md) (16 shared connections)
- [schema.ts](schema.ts.md) (9 shared connections)
- [pipeline.ts](pipeline.ts.md) (8 shared connections)
- [turn.ts](turn.ts.md) (6 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (4 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (3 shared connections)
- [server/health.ts](server-health.ts.md) (3 shared connections)
- [DiagramState](DiagramState.md) (2 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (2 shared connections)
- [account.ts](account.ts.md) (2 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (2 shared connections)
- [server/share.ts](server-share.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `src/db/schema.ts`
- `src/env.ts`
- `src/instrumentation-node.ts`
- `src/instrumentation.ts`
- `src/server/chat/turnLog.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 81 (84%)
- INFERRED: 15 (16%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*