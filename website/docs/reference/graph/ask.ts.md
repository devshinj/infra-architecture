---
title: "ask.ts"
sidebar_position: 4
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 71 nodes · cohesion 0.07

## Key Concepts

- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **events.ts** (43 connections) — `src/server/chat/events.ts`
- **turnShell.ts** (33 connections) — `src/server/chat/turnShell.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **ChatEvent** (22 connections) — `src/server/chat/events.ts`
- **turnLog.ts** (22 connections) — `src/server/chat/turnLog.ts`
- **runTurnShell()** (22 connections) — `src/server/chat/turnShell.ts`
- **MessageMeta** (20 connections) — `src/server/chat/events.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **Warning** (14 connections) — `src/domain/types.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **TurnRecorder** (14 connections) — `src/server/chat/turnLog.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **sessionPayload()** (11 connections) — `src/server/chat/events.ts`
- **sessionTurn()** (11 connections) — `src/server/chat/turnShell.ts`
- **writeTurnLog()** (11 connections) — `src/server/turnLogs.ts`
- **endStatus()** (10 connections) — `src/server/chat/turnLog.ts`
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **errorText()** (9 connections) — `src/server/chat/turnLog.ts`
- **LEARNING_LOCKED_MESSAGE** (9 connections) — `src/server/guide/runs.ts`
- *... and 46 more nodes in this community*

## Relationships

- [chat/textTurn.ts](chat-textTurn.ts.md) (40 shared connections)
- [pipeline.ts](pipeline.ts.md) (35 shared connections)
- [chat/route.ts](chat-route.ts.md) (23 shared connections)
- [ValidationError](ValidationError.md) (15 shared connections)
- [turn.ts](turn.ts.md) (14 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (12 shared connections)
- [sessions.ts](sessions.ts.md) (11 shared connections)
- [withDiagramLock](withDiagramLock.md) (10 shared connections)
- [schema.ts](schema.ts.md) (9 shared connections)
- [failReason](failReason.md) (8 shared connections)
- [TextDiagramWorkspace.tsx](TextDiagramWorkspace.tsx.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/db/schema.ts`
- `src/domain/types.ts`
- `src/domain/warnings.ts`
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

- EXTRACTED: 380 (80%)
- INFERRED: 94 (20%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*