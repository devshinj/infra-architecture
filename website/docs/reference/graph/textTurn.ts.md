---
title: "textTurn.ts"
sidebar_position: 50
---
# textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 27 nodes · cohesion 0.12

## Key Concepts

- **textTurn.ts** (64 connections) — `src/server/chat/textTurn.ts`
- **lockedTextTurn()** (23 connections) — `src/server/chat/textTurn.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **createThinkStripper()** (11 connections) — `src/server/llm/think.ts`
- **Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **streamFailure()** (9 connections) — `src/server/chat/pipeline.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **ChatSessionTarget** (7 connections) — `src/server/chat/turnShell.ts`
- **.set()** (6 connections) — `src/server/chat/turnLog.ts`
- **ChatTurnResult** (6 connections) — `src/server/chat/turnShell.ts`
- **think.ts** (6 connections) — `src/server/llm/think.ts`
- **.emit()** (4 connections) — `src/server/chat/pipeline.ts`
- **TextTurnArgs** (4 connections) — `src/server/chat/textTurn.ts`
- **TurnArgs** (3 connections) — `src/server/chat/pipeline.ts`
- **draftErrorOf()** (3 connections) — `src/server/chat/textTurn.ts`
- **.emit()** (3 connections) — `src/server/chat/textTurn.ts`
- **TIMEOUT_MESSAGE** (2 connections) — `src/server/chat/pipeline.ts`
- **abortError()** (2 connections) — `src/server/chat/textTurn.ts`
- **partialTagLen()** (2 connections) — `src/server/llm/think.ts`
- **DRAFT_MESSAGE** (1 connections) — `src/server/chat/textTurn.ts`
- **EMPTY** (1 connections) — `src/server/chat/textTurn.ts`
- **MAX_TEXT_RETRIES** (1 connections) — `src/server/chat/textTurn.ts`
- **Outcome** (1 connections) — `src/server/chat/textTurn.ts`
- **TEXT_FAILED_MESSAGE** (1 connections) — `src/server/chat/textTurn.ts`
- **TEXT_STALE_TURN_MESSAGE** (1 connections) — `src/server/chat/textTurn.ts`
- *... and 2 more nodes in this community*

## Relationships

- [diagramText.ts](diagramText.ts.md) (18 shared connections)
- [pipeline.ts](pipeline.ts.md) (18 shared connections)
- [ask.ts](ask.ts.md) (13 shared connections)
- [turnShell.ts](turnShell.ts.md) (11 shared connections)
- [runChatTurn](runChatTurn.md) (11 shared connections)
- [chat/route.ts](chat-route.ts.md) (6 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (6 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [projects.ts](projects.ts.md) (3 shared connections)
- [turn.ts](turn.ts.md) (3 shared connections)
- [schema.ts](schema.ts.md) (3 shared connections)
- [createFenceSplitter](createFenceSplitter.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/server/chat/ask.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/textTurn.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/llm/think.ts`

## Audit Trail

- EXTRACTED: 139 (89%)
- INFERRED: 18 (11%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*