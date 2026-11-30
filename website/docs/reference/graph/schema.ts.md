---
title: "schema.ts"
sidebar_position: 21
---
# schema.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 42 nodes · cohesion 0.08

## Key Concepts

- **schema.ts** (70 connections) — `src/db/schema.ts`
- **turnLog.ts** (20 connections) — `src/server/chat/turnLog.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **writeTurnLog()** (10 connections) — `src/server/turnLogs.ts`
- **endStatus()** (8 connections) — `src/server/chat/turnLog.ts`
- **instrumentation-node.ts** (7 connections) — `src/instrumentation-node.ts`
- **errorText()** (7 connections) — `src/server/chat/turnLog.ts`
- **LEARNING_LOCKED_MESSAGE** (7 connections) — `src/server/guide/runs.ts`
- **Task 6: 노드 질문 차례 기록** (6 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 7: 서버가 켜질 때 90일 지우기** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **startTurnLogPurge()** (5 connections) — `src/server/turnLogs.ts`
- **turnLogs** (3 connections) — `src/db/schema.ts`
- **productionChecks()** (3 connections) — `src/env.ts`
- **checkProductionEnv()** (3 connections) — `src/instrumentation-node.ts`
- **startBackgroundJobs()** (3 connections) — `src/instrumentation-node.ts`
- **register()** (3 connections) — `src/instrumentation.ts`
- **purgeTurnLogs()** (3 connections) — `src/server/turnLogs.ts`
- **Task 8: 운영 로그 크기, 조회 예시, 옛 주석** (2 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **ChatSessionKind** (2 connections) — `src/db/schema.ts`
- **chatSessions** (2 connections) — `src/db/schema.ts`
- **createdAt()** (2 connections) — `src/db/schema.ts`
- **explanations** (2 connections) — `src/db/schema.ts`
- **glossaryTerms** (2 connections) — `src/db/schema.ts`
- **guideRuns** (2 connections) — `src/db/schema.ts`
- *... and 17 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (27 shared connections)
- [start.ts](start.ts.md) (12 shared connections)
- [ValidationError](ValidationError.md) (10 shared connections)
- [reset.ts](reset.ts.md) (10 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (4 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (4 shared connections)
- [runs.ts](runs.ts.md) (4 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (4 shared connections)
- [sessions.ts](sessions.ts.md) (3 shared connections)
- [domain/explain.ts](domain-explain.ts.md) (3 shared connections)
- [ask/route.ts](ask-route.ts.md) (3 shared connections)
- [GuideEnv](GuideEnv.md) (2 shared connections)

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

- EXTRACTED: 149 (87%)
- INFERRED: 23 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*