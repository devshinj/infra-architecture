---
title: "start.ts"
sidebar_position: 15
---
# start.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 55 nodes · cohesion 0.09

## Key Concepts

- **start.ts** (79 connections) — `src/server/guide/start.ts`
- **turn.ts** (74 connections) — `src/server/guide/turn.ts`
- **createMessage()** (30 connections) — `src/server/chat/messages.ts`
- **startGuideStage()** (19 connections) — `src/server/guide/start.ts`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **getLiveGuideRun()** (18 connections) — `src/server/guide/runs.ts`
- **restartTextStage()** (18 connections) — `src/server/guide/start.ts`
- **startGuide()** (16 connections) — `src/server/guide/start.ts`
- **runGuideTurn()** (15 connections) — `src/server/guide/turn.ts`
- **saveGuideRun()** (13 connections) — `src/server/guide/runs.ts`
- **confirmGuideEnv()** (13 connections) — `src/server/guide/turn.ts`
- **quitGuide()** (12 connections) — `src/server/guide/start.ts`
- **quietMeta()** (12 connections) — `src/server/guide/turn.ts`
- **syncGuideRun()** (11 connections) — `src/server/guide/start.ts`
- **Task 7: 학습 중 글 잠금과 되돌리기 맞추기** (10 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **6. 설계** (10 connections) — `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- **stepTurn()** (10 connections) — `src/server/guide/textTurn.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **Task 5: 단계 시작·처음부터 다시·그만두기** (9 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **saveAuthoredExplanations()** (9 connections) — `src/server/explain.ts`
- **restoreGuideVersion()** (9 connections) — `src/server/guide/start.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **finishSync()** (8 connections) — `src/server/guide/start.ts`
- **.emit()** (8 connections) — `src/server/guide/turn.ts`
- **quietDone()** (8 connections) — `src/server/guide/turn.ts`
- *... and 30 more nodes in this community*

## Relationships

- [runs.ts](runs.ts.md) (81 shared connections)
- [ValidationError](ValidationError.md) (31 shared connections)
- [파일 구조](파일_구조.md) (27 shared connections)
- [domain/types.ts](domain-types.ts.md) (12 shared connections)
- [projects.ts](projects.ts.md) (11 shared connections)
- [pipeline.ts](pipeline.ts.md) (11 shared connections)
- [withDiagramLock](withDiagramLock.md) (11 shared connections)
- [versions.ts](versions.ts.md) (10 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (10 shared connections)
- [schema.ts](schema.ts.md) (10 shared connections)
- [applyCommand](applyCommand.md) (10 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (7 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-15-learning-course.md`
- `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- `src/db/schema.ts`
- `src/domain/guides/apply.ts`
- `src/domain/guides/types.ts`
- `src/domain/warnings.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/diagramText.ts`
- `src/server/explain.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/start.ts`
- `src/server/guide/textTurn.ts`
- `src/server/guide/turn.ts`

## Audit Trail

- EXTRACTED: 367 (88%)
- INFERRED: 51 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*