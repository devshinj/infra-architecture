---
title: "chat/warnings.ts"
sidebar_position: 39
---
# chat/warnings.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 33 nodes · cohesion 0.12

## Key Concepts

- **clef.ts** (29 connections) — `src/server/llm/clef.ts`
- **failReason()** (22 connections) — `src/server/llm/failReason.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **createClefClient()** (13 connections) — `src/server/llm/clef.ts`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **failReason.ts** (9 connections) — `src/server/llm/failReason.ts`
- **run()** (8 connections) — `src/server/llm/clef.ts`
- **.streamCompletion()** (7 connections) — `src/server/llm/qwen.ts`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **classifyIntent()** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **abortError()** (4 connections) — `src/server/llm/clef.ts`
- **ClefConnectionError** (3 connections) — `src/server/llm/clef.ts`
- **acquire()** (3 connections) — `src/server/llm/clef.ts`
- **post()** (3 connections) — `src/server/llm/clef.ts`
- **scoredText()** (2 connections) — `src/server/explain.ts`
- **decide()** (2 connections) — `src/server/llm/clef.ts`
- **release()** (2 connections) — `src/server/llm/clef.ts`
- **EXPLAIN_SCORE_QUESTION** (2 connections) — `src/server/llm/clef.ts`
- **ClefAnswer** (1 connections) — `src/server/llm/clef.ts`
- *... and 8 more nodes in this community*

## Relationships

- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (13 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (12 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (7 shared connections)
- [ask.ts](ask.ts.md) (7 shared connections)
- [pipeline.ts](pipeline.ts.md) (5 shared connections)
- [textTurn.ts](textTurn.ts.md) (5 shared connections)
- [schema.ts](schema.ts.md) (4 shared connections)
- [runChatTurn](runChatTurn.md) (3 shared connections)
- [qwen.ts](qwen.ts.md) (3 shared connections)
- [실패 관측과 대화 저장 안전 (묶음 D) 설계](실패_관측과_대화_저장_안전_묶음_D_설계.md) (2 shared connections)
- [prompt.ts](prompt.ts.md) (2 shared connections)
- [suggestFlows](suggestFlows.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/server/chat/warnings.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/failReason.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 105 (78%)
- INFERRED: 29 (22%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*