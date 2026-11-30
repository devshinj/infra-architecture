---
title: "pipeline.ts"
sidebar_position: 148
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 33 nodes · cohesion 0.10

## Key Concepts

- **pipeline.ts** (150 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (57 connections) — `src/server/chat/pipeline.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **pickFlows()** (8 connections) — `src/server/flowSuggest.ts`
- **Global Constraints** (6 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **MissingItem** (6 connections) — `src/domain/missing.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **Claude Code 연동(MCP 서버) Implementation Plan** (4 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **keepStepText()** (4 connections) — `src/domain/flows.ts`
- **turnSignals()** (4 connections) — `src/server/chat/pipeline.ts`
- **parseMentions()** (4 connections) — `src/server/chat/prompt.ts`
- **isAssumptionChangeMessage()** (3 connections) — `src/domain/assumptions.ts`
- **createFlowRetarget()** (3 connections) — `src/domain/commands.ts`
- **asksStepText()** (3 connections) — `src/domain/flows.ts`
- **clefOpenItems()** (3 connections) — `src/server/chat/intent.ts`
- **createSkipTally()** (3 connections) — `src/server/chat/skips.ts`
- **abortError()** (2 connections) — `src/server/chat/pipeline.ts`
- **opName()** (2 connections) — `src/server/chat/pipeline.ts`
- **INTENT_MIN_CONFIDENCE** (2 connections) — `src/server/llm/clef.ts`
- **2026-11-09-mcp-server.md** (1 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- *... and 8 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (28 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (23 shared connections)
- [turn.ts](turn.ts.md) (11 shared connections)
- [ask/route.ts](ask-route.ts.md) (11 shared connections)
- [clarify.ts](clarify.ts.md) (11 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (10 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (7 shared connections)
- [createJsonlParser](createJsonlParser.md) (7 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/assumptions.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/missing.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/clef.ts`

## Audit Trail

- EXTRACTED: 253 (92%)
- INFERRED: 21 (8%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*