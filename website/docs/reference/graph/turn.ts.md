---
title: "turn.ts"
sidebar_position: 58
---
# turn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 25 nodes · cohesion 0.25

## Key Concepts

- **turn.ts** (73 connections) — `src/server/guide/turn.ts`
- **createMessage()** (22 connections) — `src/server/chat/messages.ts`
- **Task 6: 가이드 차례와 대화 경로 연결** (21 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **runGuideTurn()** (14 connections) — `src/server/guide/turn.ts`
- **confirmGuideEnv()** (13 connections) — `src/server/guide/turn.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **saveGuideRun()** (9 connections) — `src/server/guide/runs.ts`
- **quietMeta()** (9 connections) — `src/server/guide/turn.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **decideStep()** (8 connections) — `src/domain/guides/judge.ts`
- **.emit()** (8 connections) — `src/server/guide/turn.ts`
- **quietDone()** (8 connections) — `src/server/guide/turn.ts`
- **askClef()** (7 connections) — `src/server/guide/judge.ts`
- **missTurn()** (7 connections) — `src/server/guide/turn.ts`
- **findConflict()** (6 connections) — `src/domain/guides/judge.ts`
- **warningDelta()** (6 connections) — `src/domain/warnings.ts`
- **doneEvent** (6 connections) — `src/server/chat/events.ts`
- **saveGuideFlows()** (6 connections) — `src/server/flows.ts`
- **abortedTurn()** (6 connections) — `src/server/guide/turn.ts`
- **counts()** (5 connections) — `src/server/guide/turn.ts`
- **GuideTurnArgs** (5 connections) — `src/server/guide/turn.ts`
- **Task 10: 판정 평가 스크립트** (4 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **GuideTurnOutcome** (1 connections) — `src/server/guide/turn.ts`
- **HANDLED** (1 connections) — `src/server/guide/turn.ts`

## Relationships

- [start.ts](start.ts.md) (19 shared connections)
- [runs.ts](runs.ts.md) (15 shared connections)
- [pipeline.ts](pipeline.ts.md) (11 shared connections)
- [guides/judge.ts](guides-judge.ts.md) (10 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (8 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [ValidationError](ValidationError.md) (7 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (7 shared connections)
- [missing.ts](missing.ts.md) (5 shared connections)
- [ask.ts](ask.ts.md) (4 shared connections)
- [textTurn.ts](textTurn.ts.md) (4 shared connections)
- [clef.ts](clef.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/guides/judge.ts`
- `src/domain/warnings.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/flows.ts`
- `src/server/guide/judge.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`

## Audit Trail

- EXTRACTED: 180 (86%)
- INFERRED: 29 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*