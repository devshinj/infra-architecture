---
title: "pipeline.ts"
sidebar_position: 3
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 90 nodes · cohesion 0.05

## Key Concepts

- **pipeline.ts** (140 connections) — `src/server/chat/pipeline.ts`
- **mcp/apply.ts** (95 connections) — `src/server/mcp/apply.ts`
- **lockedTurn()** (61 connections) — `src/server/chat/pipeline.ts`
- **getNetworkKnowledge()** (22 connections) — `src/server/network.ts`
- **lockedApply()** (20 connections) — `src/server/mcp/apply.ts`
- **File Structure** (18 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **isFlowCommand()** (15 connections) — `src/domain/commands.ts`
- **edgeCoalesce.ts** (15 connections) — `src/domain/edgeCoalesce.ts`
- **Task 5: MCP 고치기·되돌리기 서비스** (14 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **restoreMcpVersion()** (14 connections) — `src/server/mcp/apply.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **Task 2: 단계 적용(순수 함수)과 대본 검사 틀** (11 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **applyMcpCommands()** (11 connections) — `src/server/mcp/apply.ts`
- **mcp/explain.ts** (11 connections) — `src/server/mcp/explain.ts`
- **StaleVersionError** (11 connections) — `src/server/versions.ts`
- **isStructural()** (10 connections) — `src/domain/commands.ts`
- **toFlowOp()** (10 connections) — `src/domain/commands.ts`
- **createEdgeCoalescer()** (10 connections) — `src/domain/edgeCoalesce.ts`
- **isLearning()** (10 connections) — `src/server/guide/runs.ts`
- **applyFlowOps()** (9 connections) — `src/server/flows.ts`
- **checkCommands()** (9 connections) — `src/server/mcp/apply.ts`
- **pickFlows()** (8 connections) — `src/server/flowSuggest.ts`
- **lockLatestNumber()** (8 connections) — `src/server/versions.ts`
- **Global Constraints** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- *... and 65 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (49 shared connections)
- [domain/types.ts](domain-types.ts.md) (42 shared connections)
- [schema.ts](schema.ts.md) (25 shared connections)
- [turn.ts](turn.ts.md) (21 shared connections)
- [textTurn.ts](textTurn.ts.md) (18 shared connections)
- [server.ts](server.ts.md) (15 shared connections)
- [versions.ts](versions.ts.md) (14 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (14 shared connections)
- [projects.ts](projects.ts.md) (13 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (13 shared connections)
- [applyCommand](applyCommand.md) (12 shared connections)
- [commands.ts](commands.ts.md) (12 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/edgeCoalesce.ts`
- `src/domain/flows.ts`
- `src/domain/linkGuess.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/flowSuggest.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`
- `src/server/mcp/explain.ts`
- `src/server/network.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 488 (87%)
- INFERRED: 76 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*