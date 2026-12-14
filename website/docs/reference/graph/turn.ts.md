---
title: "turn.ts"
sidebar_position: 94
---
# turn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 14 nodes · cohesion 0.41

## Key Concepts

- **createMessage()** (22 connections) — `src/server/chat/messages.ts`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **runGuideTurn()** (14 connections) — `src/server/guide/turn.ts`
- **confirmGuideEnv()** (13 connections) — `src/server/guide/turn.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **saveGuideRun()** (9 connections) — `src/server/guide/runs.ts`
- **quietMeta()** (9 connections) — `src/server/guide/turn.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **.emit()** (8 connections) — `src/server/guide/turn.ts`
- **quietDone()** (8 connections) — `src/server/guide/turn.ts`
- **missTurn()** (7 connections) — `src/server/guide/turn.ts`
- **doneEvent** (6 connections) — `src/server/chat/events.ts`
- **abortedTurn()** (6 connections) — `src/server/guide/turn.ts`
- **counts()** (5 connections) — `src/server/guide/turn.ts`

## Relationships

- [guides/judge.ts](guides-judge.ts.md) (18 shared connections)
- [pipeline.ts](pipeline.ts.md) (8 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [runs.ts](runs.ts.md) (6 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (5 shared connections)
- [ValidationError](ValidationError.md) (4 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)
- [textTurn.ts](textTurn.ts.md) (3 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (3 shared connections)
- [sessions.ts](sessions.ts.md) (2 shared connections)
- [versions.ts](versions.ts.md) (2 shared connections)
- [ask.ts](ask.ts.md) (2 shared connections)

## Source Files

- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`

## Audit Trail

- EXTRACTED: 100 (93%)
- INFERRED: 8 (7%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*