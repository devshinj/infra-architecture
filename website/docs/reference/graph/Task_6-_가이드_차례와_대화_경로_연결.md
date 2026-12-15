---
title: "Task 6: 가이드 차례와 대화 경로 연결"
sidebar_position: 74
---
# Task 6: 가이드 차례와 대화 경로 연결

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 19 nodes · cohesion 0.12

## Key Concepts

- **ClefClient** (11 connections) — `src/server/llm/clef.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **Task 2: 서버 점검 — Clef 판정과 Qwen 문구** (10 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **파일 구조** (8 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **noulProbability()** (8 connections) — `src/server/llm/clef.ts`
- **guide/judge.ts** (7 connections) — `src/server/guide/judge.ts`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **.decide()** (6 connections) — `src/server/llm/clef.ts`
- **Task 3: 대화 차례에 점검 단계 넣기** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **buildWarningMessages()** (4 connections) — `src/server/chat/prompt.ts`
- **Task 6: smoke 와 가짜 AI 서버** (3 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **ExplainDeps** (3 connections) — `src/server/explain.ts`
- **GuideTurnDeps** (3 connections) — `src/server/guide/turn.ts`
- **FlowSuggestDeps** (2 connections) — `src/server/flowSuggest.ts`
- **Task 1: 경고 규칙과 구성 패턴(도메인)** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 7: E2E — 경고 흐름** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **GUIDE_CLEF_CAP_MS** (1 connections) — `src/server/guide/judge.ts`
- **QUESTIONS** (1 connections) — `src/server/guide/judge.ts`
- **.classifyIntent()** (1 connections) — `src/server/llm/clef.ts`

## Relationships

- [chat/warnings.ts](chat-warnings.ts.md) (14 shared connections)
- [turn.ts](turn.ts.md) (8 shared connections)
- [pipeline.ts](pipeline.ts.md) (3 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (3 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (2 shared connections)
- [ValidationError](ValidationError.md) (2 shared connections)
- [qwen.ts](qwen.ts.md) (2 shared connections)
- [textTurn.ts](textTurn.ts.md) (2 shared connections)
- [schema.ts](schema.ts.md) (2 shared connections)
- [events.ts](events.ts.md) (1 shared connections)
- [createJsonlParser](createJsonlParser.md) (1 shared connections)
- [domain/explain.ts](domain-explain.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/guide/judge.ts`
- `src/server/guide/turn.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 50 (71%)
- INFERRED: 20 (29%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*