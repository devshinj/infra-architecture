---
title: "textTurn.ts"
sidebar_position: 28
---
# textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 37 nodes · cohesion 0.10

## Key Concepts

- **textTurn.ts** (64 connections) — `src/server/chat/textTurn.ts`
- **lockedTextTurn()** (23 connections) — `src/server/chat/textTurn.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **TextKind** (17 connections) — `src/domain/diagramKinds.ts`
- **listMessages()** (16 connections) — `src/server/chat/messages.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **streamFailure()** (9 connections) — `src/server/chat/pipeline.ts`
- **createFenceSplitter()** (8 connections) — `src/server/chat/fence.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **runTextTurn()** (7 connections) — `src/server/chat/textTurn.ts`
- **ChatSessionTarget** (7 connections) — `src/server/chat/turnShell.ts`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- **.set()** (6 connections) — `src/server/chat/turnLog.ts`
- **fence.ts** (5 connections) — `src/server/chat/fence.ts`
- **retryMessage()** (5 connections) — `src/server/chat/textPrompt.ts`
- **.emit()** (4 connections) — `src/server/chat/pipeline.ts`
- **TextTurnArgs** (4 connections) — `src/server/chat/textTurn.ts`
- **isOpenLine()** (3 connections) — `src/server/chat/fence.ts`
- **mayBecomeOpen()** (3 connections) — `src/server/chat/fence.ts`
- **TurnArgs** (3 connections) — `src/server/chat/pipeline.ts`
- **draftErrorOf()** (3 connections) — `src/server/chat/textTurn.ts`
- *... and 12 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (22 shared connections)
- [pipeline.ts](pipeline.ts.md) (22 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (17 shared connections)
- [runChatTurn](runChatTurn.md) (12 shared connections)
- [ask/route.ts](ask-route.ts.md) (10 shared connections)
- [rules/index.ts](rules-index.ts.md) (8 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (7 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [schema.ts](schema.ts.md) (6 shared connections)
- [turn.ts](turn.ts.md) (4 shared connections)
- [createJsonlParser](createJsonlParser.md) (4 shared connections)
- [projects.ts](projects.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/domain/diagramKinds.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/fence.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/chat/textTurn.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 182 (83%)
- INFERRED: 36 (17%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*