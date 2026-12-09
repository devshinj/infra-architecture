---
title: "runChatTurn"
sidebar_position: 33
---
# runChatTurn

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 35 nodes · cohesion 0.11

## Key Concepts

- **runChatTurn()** (26 connections) — `src/server/chat/pipeline.ts`
- **turnLog.ts** (20 connections) — `src/server/chat/turnLog.ts`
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
- **errorText()** (7 connections) — `src/server/chat/turnLog.ts`
- **startTurnLog()** (7 connections) — `src/server/chat/turnLog.ts`
- **Task 6: 노드 질문 차례 기록** (6 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 4: `turn_logs` 표와 기록 객체** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **startTurnLogPurge()** (5 connections) — `src/server/turnLogs.ts`
- **.reject()** (4 connections) — `src/server/chat/turnLog.ts`
- **.time()** (4 connections) — `src/server/chat/turnLog.ts`
- **turnLogs** (3 connections) — `src/db/schema.ts`
- **.fail()** (3 connections) — `src/server/chat/turnLog.ts`
- **.row()** (3 connections) — `src/server/chat/turnLog.ts`
- **purgeTurnLogs()** (3 connections) — `src/server/turnLogs.ts`
- **Task 8: 운영 로그 크기, 조회 예시, 옛 주석** (2 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **RejectReason** (2 connections) — `src/server/chat/turnLog.ts`
- *... and 10 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (26 shared connections)
- [pipeline.ts](pipeline.ts.md) (19 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [ask/route.ts](ask-route.ts.md) (7 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (6 shared connections)
- [sessions.ts](sessions.ts.md) (6 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)
- [instrumentation-node.ts](instrumentation-node.ts.md) (4 shared connections)
- [auth](auth.md) (3 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (3 shared connections)
- [ValidationError](ValidationError.md) (3 shared connections)
- [failReason](failReason.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/db/schema.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 115 (70%)
- INFERRED: 50 (30%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*