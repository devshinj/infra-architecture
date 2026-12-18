---
title: "chat/warnings.ts"
sidebar_position: 21
---
# chat/warnings.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 51 nodes · cohesion 0.08

## Key Concepts

- **chat/warnings.ts** (44 connections) — `src/server/chat/warnings.ts`
- **clef.ts** (29 connections) — `src/server/llm/clef.ts`
- **checkWarnings()** (26 connections) — `src/server/chat/warnings.ts`
- **failReason()** (22 connections) — `src/server/llm/failReason.ts`
- **checkCodeWarnings()** (13 connections) — `src/server/chat/warnings.ts`
- **judgeExposed()** (13 connections) — `src/server/chat/warnings.ts`
- **createClefClient()** (13 connections) — `src/server/llm/clef.ts`
- **Task 6: 대화 차례 — 프롬프트, 종류 검사, 망연계 추정 기록, 흐름 나누기, 경고 점검** (11 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **Task 3: DB 노출 판정 지문** (11 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **run()** (8 connections) — `src/server/llm/clef.ts`
- **세부** (7 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **3. DB 노출 판정** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **carryExposed()** (5 connections) — `src/server/chat/warnings.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **classifyIntent()** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **buildWarningMessages()** (4 connections) — `src/server/chat/prompt.ts`
- **describeTarget()** (4 connections) — `src/server/chat/warnings.ts`
- **mergeWarnings()** (4 connections) — `src/server/chat/warnings.ts`
- **abortError()** (4 connections) — `src/server/llm/clef.ts`
- *... and 26 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (17 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (17 shared connections)
- [파일 구조](파일_구조.md) (11 shared connections)
- [ask.ts](ask.ts.md) (9 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (8 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (8 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (6 shared connections)
- [prompt.ts](prompt.ts.md) (5 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (5 shared connections)
- [turn.ts](turn.ts.md) (5 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (4 shared connections)
- [diff.ts](diff.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/server/chat/prompt.ts`
- `src/server/chat/warnings.ts`
- `src/server/explain.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/failReason.ts`

## Audit Trail

- EXTRACTED: 162 (73%)
- INFERRED: 61 (27%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*