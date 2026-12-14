---
title: "guides/judge.ts"
sidebar_position: 74
---
# guides/judge.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 19 nodes · cohesion 0.18

## Key Concepts

- **turn.ts** (73 connections) — `src/server/guide/turn.ts`
- **guides/judge.ts** (15 connections) — `src/domain/guides/judge.ts`
- **decideStep()** (8 connections) — `src/domain/guides/judge.ts`
- **findConflict()** (6 connections) — `src/domain/guides/judge.ts`
- **readEnv()** (6 connections) — `src/domain/guides/judge.ts`
- **GuideStep** (6 connections) — `src/domain/guides/types.ts`
- **warningDelta()** (6 connections) — `src/domain/warnings.ts`
- **looksLikeQuestion()** (5 connections) — `src/domain/guides/judge.ts`
- **normalizeUtterance()** (5 connections) — `src/domain/guides/judge.ts`
- **GuideTurnArgs** (5 connections) — `src/server/guide/turn.ts`
- **keywordMatch()** (3 connections) — `src/domain/guides/judge.ts`
- **StepVerdict** (2 connections) — `src/domain/guides/judge.ts`
- **GUIDE_MIN_CONFIDENCE** (2 connections) — `src/domain/guides/types.ts`
- **GUIDE_QUESTION_WINS** (2 connections) — `src/domain/guides/types.ts`
- **GUIDE_BROKEN_MESSAGE** (2 connections) — `src/server/guide/runs.ts`
- **ENV_KEYWORDS** (1 connections) — `src/domain/guides/judge.ts`
- **QUESTION_WORDS** (1 connections) — `src/domain/guides/judge.ts`
- **GuideTurnOutcome** (1 connections) — `src/server/guide/turn.ts`
- **HANDLED** (1 connections) — `src/server/guide/turn.ts`

## Relationships

- [turn.ts](turn.ts.md) (18 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (9 shared connections)
- [guides/types.ts](guides-types.ts.md) (8 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [runs.ts](runs.ts.md) (5 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (5 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [missing.ts](missing.ts.md) (3 shared connections)
- [pipeline.ts](pipeline.ts.md) (3 shared connections)
- [versions.ts](versions.ts.md) (3 shared connections)
- [sessions.ts](sessions.ts.md) (3 shared connections)
- [Command](Command.md) (2 shared connections)

## Source Files

- `src/domain/guides/judge.ts`
- `src/domain/guides/types.ts`
- `src/domain/warnings.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/turn.ts`

## Audit Trail

- EXTRACTED: 114 (96%)
- INFERRED: 5 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*