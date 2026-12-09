---
title: "pipeline.ts"
sidebar_position: 7
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 63 nodes · cohesion 0.06

## Key Concepts

- **pipeline.ts** (153 connections) — `src/server/chat/pipeline.ts`
- **start.ts** (68 connections) — `src/server/guide/start.ts`
- **lockedTurn()** (60 connections) — `src/server/chat/pipeline.ts`
- **Task 6: 가이드 차례와 대화 경로 연결** (21 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **createMessage()** (19 connections) — `src/server/chat/messages.ts`
- **getGuide()** (14 connections) — `src/domain/guides/index.ts`
- **startGuide()** (13 connections) — `src/server/guide/start.ts`
- **confirmGuideEnv()** (13 connections) — `src/server/guide/turn.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **getLiveGuideRun()** (12 connections) — `src/server/guide/runs.ts`
- **Task 7: 시작·그만두기·되돌리기 맞추기** (10 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **syncGuideRun()** (10 connections) — `src/server/guide/start.ts`
- **saveAuthoredExplanations()** (9 connections) — `src/server/explain.ts`
- **applyFlowOps()** (9 connections) — `src/server/flows.ts`
- **saveGuideRun()** (9 connections) — `src/server/guide/runs.ts`
- **quitGuide()** (9 connections) — `src/server/guide/start.ts`
- **finishSync()** (7 connections) — `src/server/guide/start.ts`
- **restoreGuideVersion()** (7 connections) — `src/server/guide/start.ts`
- **StaleVersionError** (7 connections) — `src/server/versions.ts`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **detectForks()** (6 connections) — `src/domain/clarify.ts`
- **splitFlowSteps()** (6 connections) — `src/domain/linkGuess.ts`
- **saveGuideFlows()** (6 connections) — `src/server/flows.ts`
- **saveInTx()** (6 connections) — `src/server/mcp/apply.ts`
- **lockLatestNumber()** (6 connections) — `src/server/versions.ts`
- *... and 38 more nodes in this community*

## Relationships

- [getOwnedDiagram](getOwnedDiagram.md) (60 shared connections)
- [schema.ts](schema.ts.md) (41 shared connections)
- [turn.ts](turn.ts.md) (31 shared connections)
- [ask.ts](ask.ts.md) (26 shared connections)
- [runChatTurn](runChatTurn.md) (19 shared connections)
- [guideView](guideView.md) (15 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (12 shared connections)
- [projects.ts](projects.ts.md) (10 shared connections)
- [clarify.ts](clarify.ts.md) (10 shared connections)
- [ValidationError](ValidationError.md) (8 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (8 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (8 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/guides/apply.ts`
- `src/domain/guides/index.ts`
- `src/domain/linkGuess.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/explain.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/start.ts`
- `src/server/guide/turn.ts`
- `src/server/mcp/apply.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 434 (90%)
- INFERRED: 49 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*