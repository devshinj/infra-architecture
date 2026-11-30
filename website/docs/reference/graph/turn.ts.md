---
title: "turn.ts"
sidebar_position: 60
---
# turn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 22 nodes · cohesion 0.27

## Key Concepts

- **turn.ts** (73 connections) — `src/server/guide/turn.ts`
- **computeMissing()** (32 connections) — `src/domain/missing.ts`
- **createMessage()** (19 connections) — `src/server/chat/messages.ts`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **runGuideTurn()** (14 connections) — `src/server/guide/turn.ts`
- **confirmGuideEnv()** (13 connections) — `src/server/guide/turn.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **saveAuthoredExplanations()** (9 connections) — `src/server/explain.ts`
- **saveGuideRun()** (9 connections) — `src/server/guide/runs.ts`
- **quietMeta()** (9 connections) — `src/server/guide/turn.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **.emit()** (8 connections) — `src/server/guide/turn.ts`
- **quietDone()** (8 connections) — `src/server/guide/turn.ts`
- **missTurn()** (7 connections) — `src/server/guide/turn.ts`
- **warningDelta()** (6 connections) — `src/domain/warnings.ts`
- **doneEvent** (6 connections) — `src/server/chat/events.ts`
- **saveGuideFlows()** (6 connections) — `src/server/flows.ts`
- **abortedTurn()** (6 connections) — `src/server/guide/turn.ts`
- **counts()** (5 connections) — `src/server/guide/turn.ts`
- **GuideTurnArgs** (5 connections) — `src/server/guide/turn.ts`
- **GuideTurnOutcome** (1 connections) — `src/server/guide/turn.ts`
- **HANDLED** (1 connections) — `src/server/guide/turn.ts`

## Relationships

- [pipeline.ts](pipeline.ts.md) (18 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (17 shared connections)
- [start.ts](start.ts.md) (15 shared connections)
- [runs.ts](runs.ts.md) (15 shared connections)
- [MissingChecklist.tsx](MissingChecklist.tsx.md) (9 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (9 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (7 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (6 shared connections)
- [projects.ts](projects.ts.md) (5 shared connections)
- [networkRules.ts](networkRules.ts.md) (4 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (4 shared connections)
- [guides/types.ts](guides-types.ts.md) (4 shared connections)

## Source Files

- `src/domain/missing.ts`
- `src/domain/warnings.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/explain.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`

## Audit Trail

- EXTRACTED: 195 (92%)
- INFERRED: 17 (8%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*