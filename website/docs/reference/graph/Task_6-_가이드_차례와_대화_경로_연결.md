---
title: "Task 6: 가이드 차례와 대화 경로 연결"
sidebar_position: 45
---
# Task 6: 가이드 차례와 대화 경로 연결

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 27 nodes · cohesion 0.12

## Key Concepts

- **Task 6: 가이드 차례와 대화 경로 연결** (21 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **guides/judge.ts** (15 connections) — `src/domain/guides/judge.ts`
- **Task 2: 서버 점검 — Clef 판정과 Qwen 문구** (10 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **파일 구조** (8 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **decideStep()** (8 connections) — `src/domain/guides/judge.ts`
- **noulProbability()** (8 connections) — `src/server/llm/clef.ts`
- **guide/judge.ts** (7 connections) — `src/server/guide/judge.ts`
- **askClef()** (7 connections) — `src/server/guide/judge.ts`
- **findConflict()** (6 connections) — `src/domain/guides/judge.ts`
- **readEnv()** (6 connections) — `src/domain/guides/judge.ts`
- **GuideStep** (6 connections) — `src/domain/guides/types.ts`
- **.decide()** (6 connections) — `src/server/llm/clef.ts`
- **looksLikeQuestion()** (5 connections) — `src/domain/guides/judge.ts`
- **normalizeUtterance()** (5 connections) — `src/domain/guides/judge.ts`
- **Task 3: 대화 차례에 점검 단계 넣기** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 10: 판정 평가 스크립트** (4 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **Task 6: smoke 와 가짜 AI 서버** (3 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **keywordMatch()** (3 connections) — `src/domain/guides/judge.ts`
- **StepVerdict** (2 connections) — `src/domain/guides/judge.ts`
- **GUIDE_MIN_CONFIDENCE** (2 connections) — `src/domain/guides/types.ts`
- **GUIDE_QUESTION_WINS** (2 connections) — `src/domain/guides/types.ts`
- **Task 1: 경고 규칙과 구성 패턴(도메인)** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 7: E2E — 경고 흐름** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **ENV_KEYWORDS** (1 connections) — `src/domain/guides/judge.ts`
- **QUESTION_WORDS** (1 connections) — `src/domain/guides/judge.ts`
- *... and 2 more nodes in this community*

## Relationships

- [turn.ts](turn.ts.md) (17 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (5 shared connections)
- [guides/types.ts](guides-types.ts.md) (5 shared connections)
- [pipeline.ts](pipeline.ts.md) (4 shared connections)
- [Review Focus](Review_Focus.md) (3 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (2 shared connections)
- [runs.ts](runs.ts.md) (2 shared connections)
- [ClefClient](ClefClient.md) (2 shared connections)
- [clef.ts](clef.ts.md) (2 shared connections)
- [ask/route.ts](ask-route.ts.md) (1 shared connections)
- [prompt.ts](prompt.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/guides/judge.ts`
- `src/domain/guides/types.ts`
- `src/server/guide/judge.ts`
- `src/server/llm/clef.ts`

## Audit Trail

- EXTRACTED: 61 (60%)
- INFERRED: 41 (40%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*