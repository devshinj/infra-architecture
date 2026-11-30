---
title: "chat/warnings.ts"
sidebar_position: 30
---
# chat/warnings.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 35 nodes · cohesion 0.14

## Key Concepts

- **chat/warnings.ts** (44 connections) — `src/server/chat/warnings.ts`
- **checkWarnings()** (26 connections) — `src/server/chat/warnings.ts`
- **failReason()** (20 connections) — `src/server/llm/failReason.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **checkCodeWarnings()** (13 connections) — `src/server/chat/warnings.ts`
- **judgeExposed()** (13 connections) — `src/server/chat/warnings.ts`
- **Task 3: DB 노출 판정 지문** (11 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)** (10 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **writeTexts()** (10 connections) — `src/server/chat/warnings.ts`
- **easeScore()** (9 connections) — `src/server/explain.ts`
- **failReason.ts** (8 connections) — `src/server/llm/failReason.ts`
- **.streamCompletion()** (6 connections) — `src/server/llm/qwen.ts`
- **2. 원인 없이 사라지는 실패** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **3. DB 노출 판정** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **carryExposed()** (5 connections) — `src/server/chat/warnings.ts`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **ClefHttpError** (5 connections) — `src/server/llm/clef.ts`
- **scoreValue()** (5 connections) — `src/server/llm/clef.ts`
- **describeTarget()** (4 connections) — `src/server/chat/warnings.ts`
- **mergeWarnings()** (4 connections) — `src/server/chat/warnings.ts`
- **exposedFingerprint()** (3 connections) — `src/server/chat/warnings.ts`
- **flaggedPublic()** (3 connections) — `src/server/chat/warnings.ts`
- **isFixedText()** (3 connections) — `src/server/chat/warnings.ts`
- **pickExposedTargets()** (3 connections) — `src/server/chat/warnings.ts`
- *... and 10 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (14 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (11 shared connections)
- [clef.ts](clef.ts.md) (11 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (9 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (7 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (6 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (6 shared connections)
- [schema.ts](schema.ts.md) (4 shared connections)
- [DiagramState](DiagramState.md) (3 shared connections)
- [실패 관측과 대화 저장 안전 (묶음 D) 설계](실패_관측과_대화_저장_안전_묶음_D_설계.md) (3 shared connections)
- [ClefClient](ClefClient.md) (3 shared connections)
- [prompt.ts](prompt.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/warnings.ts`
- `src/server/chat/warnings.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/failReason.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 133 (73%)
- INFERRED: 49 (27%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*