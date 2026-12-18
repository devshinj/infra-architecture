---
title: "chat/textTurn.ts"
sidebar_position: 17
---
# chat/textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 54 nodes · cohesion 0.07

## Key Concepts

- **chat/textTurn.ts** (75 connections) — `src/server/chat/textTurn.ts`
- **textPrompt.ts** (22 connections) — `src/server/chat/textPrompt.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **validateMermaid()** (17 connections) — `src/server/mermaid/validate.ts`
- **checkMessage()** (15 connections) — `src/domain/mermaidCheck.ts`
- **qwen.ts** (15 connections) — `src/server/llm/qwen.ts`
- **StaleVersionError** (12 connections) — `src/server/versions.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **createFenceSplitter()** (8 connections) — `src/server/chat/fence.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **rulesText()** (7 connections) — `src/server/mermaid/rules/index.ts`
- **Task 1: 서버 문법 검사와 운영 빌드 확인** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- **systemText()** (6 connections) — `src/server/chat/textPrompt.ts`
- **ChatMessage** (6 connections) — `src/server/llm/qwen.ts`
- **createQwenClient()** (6 connections) — `src/server/llm/qwen.ts`
- **fence.ts** (5 connections) — `src/server/chat/fence.ts`
- **buildGuideAnswerMessages()** (5 connections) — `src/server/chat/textPrompt.ts`
- **retryMessage()** (5 connections) — `src/server/chat/textPrompt.ts`
- **Task 14: E2E 와 모델 점검 스크립트** (4 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **currentText()** (4 connections) — `src/server/chat/textPrompt.ts`
- *... and 29 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (31 shared connections)
- [ask.ts](ask.ts.md) (21 shared connections)
- [versions.ts](versions.ts.md) (14 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (14 shared connections)
- [turn.ts](turn.ts.md) (13 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (12 shared connections)
- [Sidebar.tsx](Sidebar.tsx.md) (6 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (6 shared connections)
- [DiagramState](DiagramState.md) (5 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [turnLog.ts](turnLog.ts.md) (4 shared connections)
- [파일 구조](파일_구조.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/diagramKinds.ts`
- `src/domain/mermaidCheck.ts`
- `src/server/chat/fence.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/stream.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/chat/textTurn.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/qwen.ts`
- `src/server/mermaid/rules/index.ts`
- `src/server/mermaid/validate.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 206 (82%)
- INFERRED: 44 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*