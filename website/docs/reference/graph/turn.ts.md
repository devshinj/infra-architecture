---
title: "turn.ts"
sidebar_position: 41
---
# turn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 31 nodes · cohesion 0.15

## Key Concepts

- **turn.ts** (73 connections) — `src/server/guide/turn.ts`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **guides/judge.ts** (15 connections) — `src/domain/guides/judge.ts`
- **runGuideTurn()** (14 connections) — `src/server/guide/turn.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **quietMeta()** (9 connections) — `src/server/guide/turn.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **decideStep()** (8 connections) — `src/domain/guides/judge.ts`
- **.emit()** (8 connections) — `src/server/guide/turn.ts`
- **quietDone()** (8 connections) — `src/server/guide/turn.ts`
- **missTurn()** (7 connections) — `src/server/guide/turn.ts`
- **findConflict()** (6 connections) — `src/domain/guides/judge.ts`
- **readEnv()** (6 connections) — `src/domain/guides/judge.ts`
- **warningDelta()** (6 connections) — `src/domain/warnings.ts`
- **doneEvent** (6 connections) — `src/server/chat/events.ts`
- **abortedTurn()** (6 connections) — `src/server/guide/turn.ts`
- **학습 모드 1차 Implementation Plan** (5 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **looksLikeQuestion()** (5 connections) — `src/domain/guides/judge.ts`
- **normalizeUtterance()** (5 connections) — `src/domain/guides/judge.ts`
- **counts()** (5 connections) — `src/server/guide/turn.ts`
- **keywordMatch()** (3 connections) — `src/domain/guides/judge.ts`
- **Global Constraints** (2 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **StepVerdict** (2 connections) — `src/domain/guides/judge.ts`
- **GUIDE_MIN_CONFIDENCE** (2 connections) — `src/domain/guides/types.ts`
- **GUIDE_QUESTION_WINS** (2 connections) — `src/domain/guides/types.ts`
- *... and 6 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (31 shared connections)
- [guideView](guideView.md) (14 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [guides/types.ts](guides-types.ts.md) (11 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (6 shared connections)
- [missing.ts](missing.ts.md) (4 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (3 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (3 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (3 shared connections)
- [Task 2: 서버 점검 — Clef 판정과 Qwen 문구](Task_2-_서버_점검_—_Clef_판정과_Qwen_문구.md) (3 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (2 shared connections)
- [ask.ts](ask.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/guides/judge.ts`
- `src/domain/guides/types.ts`
- `src/domain/warnings.ts`
- `src/server/chat/events.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`

## Audit Trail

- EXTRACTED: 167 (94%)
- INFERRED: 10 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*