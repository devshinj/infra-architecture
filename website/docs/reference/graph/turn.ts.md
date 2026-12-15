---
title: "turn.ts"
sidebar_position: 6
---
# turn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 72 nodes · cohesion 0.07

## Key Concepts

- **turn.ts** (74 connections) — `src/server/guide/turn.ts`
- **guide/textTurn.ts** (50 connections) — `src/server/guide/textTurn.ts`
- **computeMissing()** (32 connections) — `src/domain/missing.ts`
- **createMessage()** (30 connections) — `src/server/chat/messages.ts`
- **Task 6: 가이드 차례와 대화 경로 연결** (21 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **stepTurn()** (19 connections) — `src/server/guide/turn.ts`
- **guides/judge.ts** (17 connections) — `src/domain/guides/judge.ts`
- **Task 6: 글 단계 학습 차례** (15 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **decideStep()** (15 connections) — `src/domain/guides/judge.ts`
- **runTextGuideTurn()** (15 connections) — `src/server/guide/textTurn.ts`
- **runGuideTurn()** (15 connections) — `src/server/guide/turn.ts`
- **Review Focus** (14 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **findConflict()** (13 connections) — `src/domain/guides/judge.ts`
- **askClef()** (13 connections) — `src/server/guide/judge.ts`
- **saveGuideRun()** (13 connections) — `src/server/guide/runs.ts`
- **confirmGuideEnv()** (13 connections) — `src/server/guide/turn.ts`
- **quietMeta()** (12 connections) — `src/server/guide/turn.ts`
- **ClefClient** (12 connections) — `src/server/llm/clef.ts`
- **학습 과정(한 서비스를 여러 다이어그램 단계로) Implementation Plan** (11 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **lockLatestNumber()** (11 connections) — `src/server/versions.ts`
- **stepTurn()** (10 connections) — `src/server/guide/textTurn.ts`
- **envTurn()** (10 connections) — `src/server/guide/turn.ts`
- **saveAuthoredExplanations()** (9 connections) — `src/server/explain.ts`
- **quitTurn()** (9 connections) — `src/server/guide/turn.ts`
- **guide/judge.ts** (8 connections) — `src/server/guide/judge.ts`
- *... and 47 more nodes in this community*

## Relationships

- [start.ts](start.ts.md) (68 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (26 shared connections)
- [pipeline.ts](pipeline.ts.md) (24 shared connections)
- [ValidationError](ValidationError.md) (18 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (14 shared connections)
- [ask.ts](ask.ts.md) (13 shared connections)
- [domain/types.ts](domain-types.ts.md) (9 shared connections)
- [sessions.ts](sessions.ts.md) (8 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (6 shared connections)
- [guides/types.ts](guides-types.ts.md) (6 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (6 shared connections)
- [authoring.ts](authoring.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `docs/superpowers/plans/2026-12-15-learning-course.md`
- `docs/superpowers/specs/2026-12-15-learning-course-design.md`
- `src/domain/guides/judge.ts`
- `src/domain/missing.ts`
- `src/server/chat/events.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/explain.ts`
- `src/server/flows.ts`
- `src/server/guide/judge.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/textTurn.ts`
- `src/server/guide/turn.ts`
- `src/server/llm/clef.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 357 (82%)
- INFERRED: 77 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*