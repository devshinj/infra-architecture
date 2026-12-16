---
title: "start.ts"
sidebar_position: 13
---
# start.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 49 nodes · cohesion 0.08

## Key Concepts

- **start.ts** (79 connections) — `src/server/guide/start.ts`
- **파일 구조** (26 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **startGuideStage()** (19 connections) — `src/server/guide/start.ts`
- **getGuide()** (18 connections) — `src/domain/guides/index.ts`
- **restartTextStage()** (18 connections) — `src/server/guide/start.ts`
- **startGuide()** (16 connections) — `src/server/guide/start.ts`
- **textStageOf()** (13 connections) — `src/domain/guides/index.ts`
- **quitGuide()** (12 connections) — `src/server/guide/start.ts`
- **GuideRun** (11 connections) — `src/server/guide/runs.ts`
- **syncGuideRun()** (11 connections) — `src/server/guide/start.ts`
- **Task 7: 학습 중 글 잠금과 되돌리기 맞추기** (10 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **6. 설계** (10 connections) — `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- **Task 2: 진행 상태의 단계 칸 (마이그레이션 0016)** (9 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **Task 5: 단계 시작·처음부터 다시·그만두기** (9 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **restoreGuideVersion()** (9 connections) — `src/server/guide/start.ts`
- **TextGuideStage** (8 connections) — `src/domain/guides/types.ts`
- **createGuideRun()** (8 connections) — `src/server/guide/runs.ts`
- **finishSync()** (8 connections) — `src/server/guide/start.ts`
- **Task 1: 단계 목록과 대본 타입** (6 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **diagrams** (6 connections) — `src/db/schema.ts`
- **GuideMark** (6 connections) — `src/db/schema.ts`
- **liveGuideView()** (6 connections) — `src/server/guide/start.ts`
- **stepFlowIds()** (5 connections) — `src/domain/guides/apply.ts`
- **AuthoredExplains** (5 connections) — `src/domain/guides/types.ts`
- **outOfRange()** (5 connections) — `src/server/guide/runs.ts`
- *... and 24 more nodes in this community*

## Relationships

- [runs.ts](runs.ts.md) (52 shared connections)
- [turn.ts](turn.ts.md) (39 shared connections)
- [ValidationError](ValidationError.md) (19 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (15 shared connections)
- [projects.ts](projects.ts.md) (11 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (10 shared connections)
- [withDiagramLock](withDiagramLock.md) (8 shared connections)
- [versions.ts](versions.ts.md) (6 shared connections)
- [authoring.ts](authoring.ts.md) (6 shared connections)
- [client.ts](client.ts.md) (5 shared connections)
- [read.ts](read.ts.md) (4 shared connections)
- [guides/types.ts](guides-types.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-15-learning-course.md`
- `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- `src/db/schema.ts`
- `src/domain/guides/apply.ts`
- `src/domain/guides/index.ts`
- `src/domain/guides/types.ts`
- `src/server/diagramText.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/start.ts`
- `src/server/guide/textTurn.ts`

## Audit Trail

- EXTRACTED: 242 (81%)
- INFERRED: 58 (19%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*