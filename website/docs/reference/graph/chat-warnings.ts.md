---
title: "chat/warnings.ts"
sidebar_position: 13
---
# chat/warnings.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 51 nodes · cohesion 0.09

## Key Concepts

- **DiagramState** (72 connections) — `src/domain/types.ts`
- **chat/warnings.ts** (44 connections) — `src/server/chat/warnings.ts`
- **clef.ts** (29 connections) — `src/server/llm/clef.ts`
- **checkWarnings()** (26 connections) — `src/server/chat/warnings.ts`
- **failReason()** (22 connections) — `src/server/llm/failReason.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **checkCodeWarnings()** (13 connections) — `src/server/chat/warnings.ts`
- **judgeExposed()** (13 connections) — `src/server/chat/warnings.ts`
- **createClefClient()** (13 connections) — `src/server/llm/clef.ts`
- **Task 3: DB 노출 판정 지문** (11 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **failReason.ts** (9 connections) — `src/server/llm/failReason.ts`
- **run()** (8 connections) — `src/server/llm/clef.ts`
- **.streamCompletion()** (7 connections) — `src/server/llm/qwen.ts`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **3. DB 노출 판정** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **carryExposed()** (5 connections) — `src/server/chat/warnings.ts`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **classifyIntent()** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **describeTarget()** (4 connections) — `src/server/chat/warnings.ts`
- *... and 26 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (18 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (15 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (11 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (10 shared connections)
- [DiagramState](DiagramState.md) (10 shared connections)
- [ValidationError](ValidationError.md) (9 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (6 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (6 shared connections)
- [runChatTurn](runChatTurn.md) (5 shared connections)
- [domain/explain.ts](domain-explain.ts.md) (5 shared connections)
- [guides/judge.ts](guides-judge.ts.md) (5 shared connections)
- [InfraSketch 설계 문서](InfraSketch_설계_문서.md) (5 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/types.ts`
- `src/server/chat/warnings.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/failReason.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 242 (82%)
- INFERRED: 53 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*