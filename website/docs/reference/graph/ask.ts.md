---
title: "ask.ts"
sidebar_position: 39
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 32 nodes · cohesion 0.15

## Key Concepts

- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **NotFoundError** (40 connections) — `src/server/projects.ts`
- **turnShell.ts** (33 connections) — `src/server/chat/turnShell.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **runTurnShell()** (21 connections) — `src/server/chat/turnShell.ts`
- **ChatEvent** (20 connections) — `src/server/chat/events.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **sessionTurn()** (11 connections) — `src/server/chat/turnShell.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **createSession()** (8 connections) — `src/server/chat/sessions.ts`
- **buildAskMessages()** (7 connections) — `src/server/chat/prompt.ts`
- **startTurnLog()** (7 connections) — `src/server/chat/turnLog.ts`
- **guardEmit()** (7 connections) — `src/server/chat/turnShell.ts`
- **withUserTurnSlot()** (7 connections) — `src/server/chat/userTurns.ts`
- **touchSession()** (6 connections) — `src/server/chat/sessions.ts`
- **.emit()** (5 connections) — `src/server/chat/ask.ts`
- **.emit()** (5 connections) — `src/server/chat/turnShell.ts`
- **glossaryBlock()** (4 connections) — `src/domain/glossaryMatch.ts`
- **.locked()** (4 connections) — `src/server/chat/turnShell.ts`
- **hasNode()** (3 connections) — `src/server/chat/ask.ts`
- **AI_UNAVAILABLE_MESSAGE** (3 connections) — `src/server/chat/pipeline.ts`
- **HISTORY_FETCH** (3 connections) — `src/server/chat/pipeline.ts`
- **.fail()** (3 connections) — `src/server/chat/turnLog.ts`
- **ShellHooks** (3 connections) — `src/server/chat/turnShell.ts`
- *... and 7 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (25 shared connections)
- [ask/route.ts](ask-route.ts.md) (23 shared connections)
- [runChatTurn](runChatTurn.md) (23 shared connections)
- [textTurn.ts](textTurn.ts.md) (22 shared connections)
- [sessions.ts](sessions.ts.md) (17 shared connections)
- [pipeline.ts](pipeline.ts.md) (16 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)
- [projects.ts](projects.ts.md) (6 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (5 shared connections)
- [turn.ts](turn.ts.md) (4 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (4 shared connections)
- [userTurns.ts](userTurns.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `src/domain/glossaryMatch.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/chat/userTurns.ts`
- `src/server/projects.ts`

## Audit Trail

- EXTRACTED: 231 (86%)
- INFERRED: 37 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*