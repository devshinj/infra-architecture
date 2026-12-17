---
title: "failReason"
sidebar_position: 112
---
# failReason

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 13 nodes · cohesion 0.31

## Key Concepts

- **failReason()** (22 connections) — `src/server/llm/failReason.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **failReason.ts** (9 connections) — `src/server/llm/failReason.ts`
- **.streamCompletion()** (7 connections) — `src/server/llm/qwen.ts`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **.constructor()** (1 connections) — `src/server/llm/clef.ts`

## Relationships

- [ask.ts](ask.ts.md) (12 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (11 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (11 shared connections)
- [clef.ts](clef.ts.md) (10 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (6 shared connections)
- [파일 구조](파일_구조.md) (3 shared connections)
- [실패 관측과 대화 저장 안전 (묶음 D) 설계](실패_관측과_대화_저장_안전_묶음_D_설계.md) (2 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (2 shared connections)
- [normalize.ts](normalize.ts.md) (1 shared connections)
- [createJsonlParser](createJsonlParser.md) (1 shared connections)
- [prompt.ts](prompt.ts.md) (1 shared connections)
- [3C-1 계획 작업 목록](3C-1_계획_작업_목록.md) (1 shared connections)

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

- EXTRACTED: 61 (69%)
- INFERRED: 27 (31%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*