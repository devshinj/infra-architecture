---
title: "mcp/apply.ts"
sidebar_position: 32
---
# mcp/apply.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 42 nodes · cohesion 0.07

## Key Concepts

- **mcp/apply.ts** (95 connections) — `src/server/mcp/apply.ts`
- **server/flows.ts** (59 connections) — `src/server/flows.ts`
- **NetworkKnowledge** (22 connections) — `src/domain/network.ts`
- **lockedApply()** (20 connections) — `src/server/mcp/apply.ts`
- **listFlows()** (13 connections) — `src/server/flows.ts`
- **flows/route.ts** (12 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **head/route.ts** (12 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **Flow** (12 connections) — `src/domain/flows.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **Tx** (11 connections) — `src/db/client.ts`
- **StoredFlow** (10 connections) — `src/server/flows.ts`
- **applyFlowOps()** (9 connections) — `src/server/flows.ts`
- **LEARNING_LOCKED_MESSAGE** (9 connections) — `src/server/guide/runs.ts`
- **saveInTx()** (6 connections) — `src/server/mcp/apply.ts`
- **RestoreMessageOpts** (5 connections) — `src/server/versions.ts`
- **getDiagramHead()** (4 connections) — `src/server/flows.ts`
- **splitRewrite()** (4 connections) — `src/server/mcp/apply.ts`
- **GET()** (3 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **GET()** (3 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **FlowSource** (3 connections) — `src/db/schema.ts`
- **FlowProblem** (3 connections) — `src/domain/flows.ts`
- **WriteOpts** (2 connections) — `src/server/flows.ts`
- **isFlowOnly()** (2 connections) — `src/server/mcp/apply.ts`
- **NOT_ARRAY_MESSAGE** (2 connections) — `src/server/mcp/apply.ts`
- **readFlows()** (2 connections) — `src/server/mcp/apply.ts`
- *... and 17 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (30 shared connections)
- [read.ts](read.ts.md) (28 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (20 shared connections)
- [pipeline.ts](pipeline.ts.md) (18 shared connections)
- [domain/types.ts](domain-types.ts.md) (16 shared connections)
- [schema.ts](schema.ts.md) (14 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (9 shared connections)
- [server/network.ts](server-network.ts.md) (7 shared connections)
- [sessions.ts](sessions.ts.md) (6 shared connections)
- [turn.ts](turn.ts.md) (6 shared connections)
- [mcp/explain.ts](mcp-explain.ts.md) (6 shared connections)

## Source Files

- `src/app/api/diagrams/[id]/flows/route.ts`
- `src/app/api/diagrams/[id]/head/route.ts`
- `src/db/client.ts`
- `src/db/schema.ts`
- `src/domain/flows.ts`
- `src/domain/network.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 285 (99%)
- INFERRED: 4 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*