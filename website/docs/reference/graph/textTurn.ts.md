---
title: "textTurn.ts"
sidebar_position: 26
---
# textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 41 nodes · cohesion 0.09

## Key Concepts

- **textTurn.ts** (64 connections) — `src/server/chat/textTurn.ts`
- **lockedTextTurn()** (23 connections) — `src/server/chat/textTurn.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **파일 구조** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **checkMessage()** (15 connections) — `src/domain/mermaidCheck.ts`
- **validateMermaid()** (12 connections) — `src/server/mermaid/validate.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **createFenceSplitter()** (8 connections) — `src/server/chat/fence.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **runTextTurn()** (7 connections) — `src/server/chat/textTurn.ts`
- **Task 1: 서버 문법 검사와 운영 빌드 확인** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- **fence.ts** (5 connections) — `src/server/chat/fence.ts`
- **retryMessage()** (5 connections) — `src/server/chat/textPrompt.ts`
- **Task 14: E2E 와 모델 점검 스크립트** (4 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **TextTurnArgs** (4 connections) — `src/server/chat/textTurn.ts`
- **TextState** (3 connections) — `src/domain/diagramKinds.ts`
- **isOpenLine()** (3 connections) — `src/server/chat/fence.ts`
- **mayBecomeOpen()** (3 connections) — `src/server/chat/fence.ts`
- **AI_UNAVAILABLE_MESSAGE** (3 connections) — `src/server/chat/pipeline.ts`
- **HISTORY_FETCH** (3 connections) — `src/server/chat/pipeline.ts`
- **draftErrorOf()** (3 connections) — `src/server/chat/textTurn.ts`
- *... and 16 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (25 shared connections)
- [ask.ts](ask.ts.md) (11 shared connections)
- [textPrompt.ts](textPrompt.ts.md) (10 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (9 shared connections)
- [sessions.ts](sessions.ts.md) (6 shared connections)
- [versions.ts](versions.ts.md) (6 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (6 shared connections)
- [diagramKinds.ts](diagramKinds.ts.md) (5 shared connections)
- [ask/route.ts](ask-route.ts.md) (5 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [runChatTurn](runChatTurn.md) (4 shared connections)
- [ValidationError](ValidationError.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/domain/diagramKinds.ts`
- `src/domain/mermaidCheck.ts`
- `src/server/chat/fence.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/chat/textTurn.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/qwen.ts`
- `src/server/mermaid/validate.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 158 (79%)
- INFERRED: 41 (21%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*