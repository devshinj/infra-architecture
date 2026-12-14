---
title: "ask.ts"
sidebar_position: 36
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 35 nodes · cohesion 0.15

## Key Concepts

- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **turnShell.ts** (33 connections) — `src/server/chat/turnShell.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **runTurnShell()** (21 connections) — `src/server/chat/turnShell.ts`
- **ChatEvent** (20 connections) — `src/server/chat/events.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **TurnRecorder** (14 connections) — `src/server/chat/turnLog.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **sessionPayload()** (11 connections) — `src/server/chat/events.ts`
- **sessionTurn()** (11 connections) — `src/server/chat/turnShell.ts`
- **writeTurnLog()** (11 connections) — `src/server/turnLogs.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **createSession()** (8 connections) — `src/server/chat/sessions.ts`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- **startTurnLog()** (7 connections) — `src/server/chat/turnLog.ts`
- **guardEmit()** (7 connections) — `src/server/chat/turnShell.ts`
- **withUserTurnSlot()** (7 connections) — `src/server/chat/userTurns.ts`
- **touchSession()** (6 connections) — `src/server/chat/sessions.ts`
- **Task 4: `turn_logs` 표와 기록 객체** (5 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **.emit()** (5 connections) — `src/server/chat/ask.ts`
- **SESSION_GONE_MESSAGE** (5 connections) — `src/server/chat/events.ts`
- **.time()** (5 connections) — `src/server/chat/turnLog.ts`
- **.emit()** (5 connections) — `src/server/chat/turnShell.ts`
- **.reject()** (4 connections) — `src/server/chat/turnLog.ts`
- **.locked()** (4 connections) — `src/server/chat/turnShell.ts`
- *... and 10 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (39 shared connections)
- [sessions.ts](sessions.ts.md) (25 shared connections)
- [ValidationError](ValidationError.md) (22 shared connections)
- [runChatTurn](runChatTurn.md) (14 shared connections)
- [ask/route.ts](ask-route.ts.md) (14 shared connections)
- [textTurn.ts](textTurn.ts.md) (11 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (6 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [DiagramState](DiagramState.md) (4 shared connections)
- [createJsonlParser](createJsonlParser.md) (3 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/chat/userTurns.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 214 (82%)
- INFERRED: 46 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*