---
title: "chat/textTurn.ts"
sidebar_position: 19
---
# chat/textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 44 nodes · cohesion 0.10

## Key Concepts

- **chat/textTurn.ts** (74 connections) — `src/server/chat/textTurn.ts`
- **lockedTextTurn()** (29 connections) — `src/server/chat/textTurn.ts`
- **getLiveGuideRun()** (18 connections) — `src/server/guide/runs.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **validateMermaid()** (17 connections) — `src/server/mermaid/validate.ts`
- **listMessages()** (16 connections) — `src/server/chat/messages.ts`
- **Task 6: 글 단계 학습 차례** (15 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **isLearning()** (14 connections) — `src/server/guide/runs.ts`
- **StaleVersionError** (12 connections) — `src/server/versions.ts`
- **runTextTurn()** (11 connections) — `src/server/chat/textTurn.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **createThinkStripper()** (11 connections) — `src/server/llm/think.ts`
- **lockLatestNumber()** (11 connections) — `src/server/versions.ts`
- **streamFailure()** (9 connections) — `src/server/chat/pipeline.ts`
- **createFenceSplitter()** (8 connections) — `src/server/chat/fence.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **6.4 글 단계의 한 차례 (`src/server/guide/textTurn.ts` 새 파일)** (6 connections) — `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- **think.ts** (6 connections) — `src/server/llm/think.ts`
- **fence.ts** (5 connections) — `src/server/chat/fence.ts`
- **retryMessage()** (5 connections) — `src/server/chat/textPrompt.ts`
- *... and 19 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (40 shared connections)
- [turn.ts](turn.ts.md) (26 shared connections)
- [pipeline.ts](pipeline.ts.md) (22 shared connections)
- [textPrompt.ts](textPrompt.ts.md) (15 shared connections)
- [versions.ts](versions.ts.md) (12 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (9 shared connections)
- [diagramText.ts](diagramText.ts.md) (7 shared connections)
- [ValidationError](ValidationError.md) (6 shared connections)
- [client.ts](client.ts.md) (5 shared connections)
- [runs.ts](runs.ts.md) (5 shared connections)
- [failReason](failReason.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/plans/2026-12-15-learning-course.md`
- `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- `src/domain/diagramKinds.ts`
- `src/server/chat/fence.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/chat/textTurn.ts`
- `src/server/explain.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/textTurn.ts`
- `src/server/llm/qwen.ts`
- `src/server/llm/think.ts`
- `src/server/mermaid/validate.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 224 (78%)
- INFERRED: 62 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*