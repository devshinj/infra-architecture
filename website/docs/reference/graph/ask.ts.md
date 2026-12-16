---
title: "ask.ts"
sidebar_position: 7
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 64 nodes · cohesion 0.08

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
- **LEARNING_LOCKED_MESSAGE** (9 connections) — `src/server/guide/runs.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **createSession()** (8 connections) — `src/server/chat/sessions.ts`
- **실패 관측과 대화 저장 안전 (묶음 D) 구현 계획** (7 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- *... and 39 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (34 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (26 shared connections)
- [chat/route.ts](chat-route.ts.md) (25 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (20 shared connections)
- [ValidationError](ValidationError.md) (16 shared connections)
- [schema.ts](schema.ts.md) (15 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (12 shared connections)
- [withDiagramLock](withDiagramLock.md) (10 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)
- [users.ts](users.ts.md) (6 shared connections)
- [start.ts](start.ts.md) (5 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/chat/userTurns.ts`
- `src/server/guide/runs.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 299 (78%)
- INFERRED: 85 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*