---
title: "ask.ts"
sidebar_position: 9
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 67 nodes · cohesion 0.08

## Key Concepts

- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **turnShell.ts** (33 connections) — `src/server/chat/turnShell.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **ChatEvent** (22 connections) — `src/server/chat/events.ts`
- **turnLog.ts** (22 connections) — `src/server/chat/turnLog.ts`
- **runTurnShell()** (22 connections) — `src/server/chat/turnShell.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **TurnRecorder** (14 connections) — `src/server/chat/turnLog.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **sessionPayload()** (11 connections) — `src/server/chat/events.ts`
- **sessionTurn()** (11 connections) — `src/server/chat/turnShell.ts`
- **writeTurnLog()** (11 connections) — `src/server/turnLogs.ts`
- **endStatus()** (10 connections) — `src/server/chat/turnLog.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **streamFailure()** (9 connections) — `src/server/chat/pipeline.ts`
- **errorText()** (9 connections) — `src/server/chat/turnLog.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **createSession()** (8 connections) — `src/server/chat/sessions.ts`
- **실패 관측과 대화 저장 안전 (묶음 D) 구현 계획** (7 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- *... and 42 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (31 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (30 shared connections)
- [sessions.ts](sessions.ts.md) (26 shared connections)
- [ValidationError](ValidationError.md) (26 shared connections)
- [chat/route.ts](chat-route.ts.md) (22 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (13 shared connections)
- [turn.ts](turn.ts.md) (13 shared connections)
- [schema.ts](schema.ts.md) (10 shared connections)
- [server/network.ts](server-network.ts.md) (9 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (5 shared connections)
- [instrumentation-node.ts](instrumentation-node.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/app/(app)/actions.ts`
- `src/db/schema.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/chat/userTurns.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 303 (78%)
- INFERRED: 85 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*