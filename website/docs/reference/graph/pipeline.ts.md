---
title: "pipeline.ts"
sidebar_position: 32
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 35 nodes · cohesion 0.10

## Key Concepts

- **pipeline.ts** (140 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (61 connections) — `src/server/chat/pipeline.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **buildMessages()** (12 connections) — `src/server/chat/prompt.ts`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- **StaleVersionError** (11 connections) — `src/server/versions.ts`
- **lockLatestNumber()** (8 connections) — `src/server/versions.ts`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **5.6 대화: AI 가 그리고 고치기 [설계자 판단]** (6 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **splitFlowSteps()** (6 connections) — `src/domain/linkGuess.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **keepStepText()** (4 connections) — `src/domain/flows.ts`
- **parseMentions()** (4 connections) — `src/server/chat/prompt.ts`
- **한 차례의 흐름 (`src/server/guide/`)** (3 connections) — `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- **isAssumptionChangeMessage()** (3 connections) — `src/domain/assumptions.ts`
- **choicesNote()** (3 connections) — `src/domain/clarify.ts`
- **choiceValue()** (3 connections) — `src/domain/clarify.ts`
- **createFlowRetarget()** (3 connections) — `src/domain/commands.ts`
- **asksStepText()** (3 connections) — `src/domain/flows.ts`
- **clefOpenItems()** (3 connections) — `src/server/chat/intent.ts`
- *... and 10 more nodes in this community*

## Relationships

- [textTurn.ts](textTurn.ts.md) (22 shared connections)
- [ask.ts](ask.ts.md) (16 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (15 shared connections)
- [runChatTurn](runChatTurn.md) (14 shared connections)
- [ValidationError](ValidationError.md) (13 shared connections)
- [ask/route.ts](ask-route.ts.md) (13 shared connections)
- [turn.ts](turn.ts.md) (11 shared connections)
- [clarify.ts](clarify.ts.md) (9 shared connections)
- [commands.ts](commands.ts.md) (9 shared connections)
- [prompt.ts](prompt.ts.md) (8 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [schema.ts](schema.ts.md) (7 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/domain/assumptions.ts`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/linkGuess.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/glossary.ts`
- `src/server/llm/clef.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 261 (87%)
- INFERRED: 39 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*