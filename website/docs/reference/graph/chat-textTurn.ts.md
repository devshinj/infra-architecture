---
title: "chat/textTurn.ts"
sidebar_position: 18
---
# chat/textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 56 nodes · cohesion 0.07

## Key Concepts

- **chat/textTurn.ts** (74 connections) — `src/server/chat/textTurn.ts`
- **lockedTextTurn()** (29 connections) — `src/server/chat/textTurn.ts`
- **textPrompt.ts** (22 connections) — `src/server/chat/textPrompt.ts`
- **kindDef()** (19 connections) — `src/domain/diagramKinds.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **파일 구조** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **validateMermaid()** (17 connections) — `src/server/mermaid/validate.ts`
- **checkMessage()** (15 connections) — `src/domain/mermaidCheck.ts`
- **StaleVersionError** (12 connections) — `src/server/versions.ts`
- **runTextTurn()** (11 connections) — `src/server/chat/textTurn.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **createFenceSplitter()** (8 connections) — `src/server/chat/fence.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **ChatSessionTarget** (7 connections) — `src/server/chat/turnShell.ts`
- **rulesText()** (7 connections) — `src/server/mermaid/rules/index.ts`
- **Task 10: MCP** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **Task 1: 서버 문법 검사와 운영 빌드 확인** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **6.4 글 단계의 한 차례 (`src/server/guide/textTurn.ts` 새 파일)** (6 connections) — `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- **systemText()** (6 connections) — `src/server/chat/textPrompt.ts`
- **fence.ts** (5 connections) — `src/server/chat/fence.ts`
- *... and 31 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (30 shared connections)
- [turn.ts](turn.ts.md) (26 shared connections)
- [read.ts](read.ts.md) (24 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (16 shared connections)
- [pipeline.ts](pipeline.ts.md) (14 shared connections)
- [chat/route.ts](chat-route.ts.md) (13 shared connections)
- [ValidationError](ValidationError.md) (8 shared connections)
- [sessions.ts](sessions.ts.md) (6 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (6 shared connections)
- [restoreVersionWithMessage](restoreVersionWithMessage.md) (5 shared connections)
- [start.ts](start.ts.md) (5 shared connections)
- [ref_react](ref_react.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- `src/domain/diagramKinds.ts`
- `src/domain/mermaidCheck.ts`
- `src/server/chat/fence.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/stream.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/chat/textTurn.ts`
- `src/server/chat/turnShell.ts`
- `src/server/explain.ts`
- `src/server/llm/qwen.ts`
- `src/server/mermaid/rules/index.ts`
- `src/server/mermaid/validate.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 234 (79%)
- INFERRED: 62 (21%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*