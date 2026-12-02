---
title: "turn.ts"
sidebar_position: 12
---
# turn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 46 nodes · cohesion 0.11

## Key Concepts

- **turn.ts** (73 connections) — `src/server/guide/turn.ts`
- **Task 6: 가이드 차례와 대화 경로 연결** (21 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **createMessage()** (19 connections) — `src/server/chat/messages.ts`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **guides/judge.ts** (15 connections) — `src/domain/guides/judge.ts`
- **runGuideTurn()** (14 connections) — `src/server/guide/turn.ts`
- **ChatEvent** (13 connections) — `src/server/chat/events.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **saveAuthoredExplanations()** (9 connections) — `src/server/explain.ts`
- **quietMeta()** (9 connections) — `src/server/guide/turn.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **파일 구조** (8 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **decideStep()** (8 connections) — `src/domain/guides/judge.ts`
- **.emit()** (8 connections) — `src/server/guide/turn.ts`
- **quietDone()** (8 connections) — `src/server/guide/turn.ts`
- **noulProbability()** (8 connections) — `src/server/llm/clef.ts`
- **applyGuideStep()** (7 connections) — `src/domain/guides/apply.ts`
- **guide/judge.ts** (7 connections) — `src/server/guide/judge.ts`
- **askClef()** (7 connections) — `src/server/guide/judge.ts`
- **missTurn()** (7 connections) — `src/server/guide/turn.ts`
- **findConflict()** (6 connections) — `src/domain/guides/judge.ts`
- **readEnv()** (6 connections) — `src/domain/guides/judge.ts`
- **warningDelta()** (6 connections) — `src/domain/warnings.ts`
- **doneEvent** (6 connections) — `src/server/chat/events.ts`
- **saveGuideFlows()** (6 connections) — `src/server/flows.ts`
- *... and 21 more nodes in this community*

## Relationships

- [start.ts](start.ts.md) (23 shared connections)
- [pipeline.ts](pipeline.ts.md) (15 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (14 shared connections)
- [ask/route.ts](ask-route.ts.md) (12 shared connections)
- [guideView](guideView.md) (11 shared connections)
- [commands.ts](commands.ts.md) (9 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (7 shared connections)
- [missing.ts](missing.ts.md) (7 shared connections)
- [guides/types.ts](guides-types.ts.md) (6 shared connections)
- [runChatTurn](runChatTurn.md) (5 shared connections)
- [schema.ts](schema.ts.md) (5 shared connections)
- [Review Focus](Review_Focus.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/guides/apply.ts`
- `src/domain/guides/judge.ts`
- `src/domain/guides/types.ts`
- `src/domain/warnings.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/explain.ts`
- `src/server/flows.ts`
- `src/server/guide/judge.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`
- `src/server/llm/clef.ts`

## Audit Trail

- EXTRACTED: 218 (86%)
- INFERRED: 36 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*