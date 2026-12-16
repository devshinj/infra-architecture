---
title: "mcp/apply.ts"
sidebar_position: 13
---
# mcp/apply.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 56 nodes · cohesion 0.05

## Key Concepts

- **mcp/apply.ts** (95 connections) — `src/server/mcp/apply.ts`
- **commands.ts** (60 connections) — `src/domain/commands.ts`
- **lockedApply()** (20 connections) — `src/server/mcp/apply.ts`
- **mcp/explain.ts** (11 connections) — `src/server/mcp/explain.ts`
- **FlowOp** (10 connections) — `src/domain/flows.ts`
- **applyFlowOps()** (9 connections) — `src/server/flows.ts`
- **saveInTx()** (6 connections) — `src/server/mcp/apply.ts`
- **FLOW_LIMITS** (5 connections) — `src/domain/flows.ts`
- **explainRejection()** (5 connections) — `src/server/mcp/explain.ts`
- **splitRewrite()** (4 connections) — `src/server/mcp/apply.ts`
- **explainBody()** (4 connections) — `src/server/mcp/explain.ts`
- **COMMAND_OPS** (3 connections) — `src/domain/commands.ts`
- **createFlowRetarget()** (3 connections) — `src/domain/commands.ts`
- **SERVER_ONLY_OPS** (3 connections) — `src/domain/commands.ts`
- **Checked** (3 connections) — `src/server/mcp/apply.ts`
- **field()** (3 connections) — `src/server/mcp/explain.ts`
- **flowReason()** (3 connections) — `src/server/mcp/explain.ts`
- **FLOW_OPS** (2 connections) — `src/domain/commands.ts`
- **name** (2 connections) — `src/domain/commands.ts`
- **LinkVerdict** (2 connections) — `src/domain/networkRules.ts`
- **isFlowOnly()** (2 connections) — `src/server/mcp/apply.ts`
- **NOT_ARRAY_MESSAGE** (2 connections) — `src/server/mcp/apply.ts`
- **readFlows()** (2 connections) — `src/server/mcp/apply.ts`
- **versionSummary()** (2 connections) — `src/server/mcp/apply.ts`
- **FLOW_REJECT_PREFIX** (2 connections) — `src/server/mcp/explain.ts`
- *... and 31 more nodes in this community*

## Relationships

- [domain/types.ts](domain-types.ts.md) (19 shared connections)
- [applyCommand](applyCommand.md) (17 shared connections)
- [read.ts](read.ts.md) (14 shared connections)
- [pipeline.ts](pipeline.ts.md) (12 shared connections)
- [ValidationError](ValidationError.md) (9 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (8 shared connections)
- [useFlows](useFlows.md) (7 shared connections)
- [authoring.ts](authoring.ts.md) (4 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (4 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (4 shared connections)
- [schema.ts](schema.ts.md) (4 shared connections)
- [EdgePanels.tsx](EdgePanels.tsx.md) (3 shared connections)

## Source Files

- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/networkRules.ts`
- `src/server/flows.ts`
- `src/server/mcp/apply.ts`
- `src/server/mcp/explain.ts`

## Audit Trail

- EXTRACTED: 218 (100%)
- INFERRED: 1 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*