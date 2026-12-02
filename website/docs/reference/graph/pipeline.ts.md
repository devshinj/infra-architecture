---
title: "pipeline.ts"
sidebar_position: 7
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 50 nodes · cohesion 0.07

## Key Concepts

- **pipeline.ts** (150 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (57 connections) — `src/server/chat/pipeline.ts`
- **isFlowCommand()** (15 connections) — `src/domain/commands.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **buildMessages()** (12 connections) — `src/server/chat/prompt.ts`
- **Task 6: 대화 차례 — 프롬프트, 종류 검사, 망연계 추정 기록, 흐름 나누기, 경고 점검** (11 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- **isStructural()** (10 connections) — `src/domain/commands.ts`
- **toFlowOp()** (10 connections) — `src/domain/commands.ts`
- **createEdgeCoalescer()** (10 connections) — `src/domain/edgeCoalesce.ts`
- **checkCommands()** (9 connections) — `src/server/mcp/apply.ts`
- **pickFlows()** (8 connections) — `src/server/flowSuggest.ts`
- **Global Constraints** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **세부** (7 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **StaleVersionError** (7 connections) — `src/server/versions.ts`
- **Task 5: 대화 차례의 흐름 명령** (6 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **splitFlowSteps()** (6 connections) — `src/domain/linkGuess.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **lockLatestNumber()** (6 connections) — `src/server/versions.ts`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **summarizeState()** (5 connections) — `src/server/chat/prompt.ts`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- *... and 25 more nodes in this community*

## Relationships

- [ask/route.ts](ask-route.ts.md) (29 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (25 shared connections)
- [applyCommand](applyCommand.md) (24 shared connections)
- [runChatTurn](runChatTurn.md) (23 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (19 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (16 shared connections)
- [turn.ts](turn.ts.md) (15 shared connections)
- [commands.ts](commands.ts.md) (11 shared connections)
- [clarify.ts](clarify.ts.md) (11 shared connections)
- [prompt.ts](prompt.ts.md) (10 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [createJsonlParser](createJsonlParser.md) (7 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/assumptions.ts`
- `src/domain/commands.ts`
- `src/domain/edgeCoalesce.ts`
- `src/domain/flows.ts`
- `src/domain/linkGuess.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/flowSuggest.ts`
- `src/server/glossary.ts`
- `src/server/llm/clef.ts`
- `src/server/mcp/apply.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 311 (86%)
- INFERRED: 52 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*