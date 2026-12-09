---
title: "failReason"
sidebar_position: 86
---
# failReason

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 14 nodes · cohesion 0.27

## Key Concepts

- **failReason()** (20 connections) — `src/server/llm/failReason.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **failReason.ts** (8 connections) — `src/server/llm/failReason.ts`
- **.streamCompletion()** (6 connections) — `src/server/llm/qwen.ts`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **scoredText()** (2 connections) — `src/server/explain.ts`
- **.constructor()** (1 connections) — `src/server/llm/clef.ts`

## Relationships

- [chat/warnings.ts](chat-warnings.ts.md) (11 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (11 shared connections)
- [clef.ts](clef.ts.md) (10 shared connections)
- [ask.ts](ask.ts.md) (5 shared connections)
- [schema.ts](schema.ts.md) (4 shared connections)
- [runChatTurn](runChatTurn.md) (3 shared connections)
- [Task 2: 서버 점검 — Clef 판정과 Qwen 문구](Task_2-_서버_점검_—_Clef_판정과_Qwen_문구.md) (3 shared connections)
- [pipeline.ts](pipeline.ts.md) (3 shared connections)
- [실패 관측과 대화 저장 안전 (묶음 D) 설계](실패_관측과_대화_저장_안전_묶음_D_설계.md) (2 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (2 shared connections)
- [normalize.ts](normalize.ts.md) (1 shared connections)
- [createJsonlParser](createJsonlParser.md) (1 shared connections)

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

- EXTRACTED: 59 (69%)
- INFERRED: 26 (31%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*