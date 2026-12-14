---
title: "chat/warnings.ts"
sidebar_position: 14
---
# chat/warnings.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 41 nodes · cohesion 0.12

## Key Concepts

- **chat/warnings.ts** (44 connections) — `src/server/chat/warnings.ts`
- **checkWarnings()** (26 connections) — `src/server/chat/warnings.ts`
- **failReason()** (22 connections) — `src/server/llm/failReason.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **checkCodeWarnings()** (13 connections) — `src/server/chat/warnings.ts`
- **judgeExposed()** (13 connections) — `src/server/chat/warnings.ts`
- **Task 3: DB 노출 판정 지문** (11 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 2: 서버 점검 — Clef 판정과 Qwen 문구** (10 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **failReason.ts** (9 connections) — `src/server/llm/failReason.ts`
- **파일 구조** (8 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **noulProbability()** (8 connections) — `src/server/llm/clef.ts`
- **.streamCompletion()** (7 connections) — `src/server/llm/qwen.ts`
- **.decide()** (6 connections) — `src/server/llm/clef.ts`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **3. DB 노출 판정** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **carryExposed()** (5 connections) — `src/server/chat/warnings.ts`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **Task 3: 대화 차례에 점검 단계 넣기** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **buildWarningMessages()** (4 connections) — `src/server/chat/prompt.ts`
- *... and 16 more nodes in this community*

## Relationships

- [clef.ts](clef.ts.md) (15 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (11 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (10 shared connections)
- [DiagramState](DiagramState.md) (10 shared connections)
- [turn.ts](turn.ts.md) (8 shared connections)
- [textTurn.ts](textTurn.ts.md) (7 shared connections)
- [pipeline.ts](pipeline.ts.md) (7 shared connections)
- [runChatTurn](runChatTurn.md) (6 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (6 shared connections)
- [createJsonlParser](createJsonlParser.md) (4 shared connections)
- [ask.ts](ask.ts.md) (4 shared connections)
- [ValidationError](ValidationError.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/server/chat/prompt.ts`
- `src/server/chat/warnings.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/failReason.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 146 (69%)
- INFERRED: 65 (31%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*