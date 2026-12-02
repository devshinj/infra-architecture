---
title: "flowSuggest.ts"
sidebar_position: 53
---
# flowSuggest.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 28 nodes · cohesion 0.11

## Key Concepts

- **flowSuggest.ts** (63 connections) — `src/server/flowSuggest.ts`
- **suggestFlows()** (18 connections) — `src/server/flowSuggest.ts`
- **suggest/route.ts** (17 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **isLearning()** (10 connections) — `src/server/guide/runs.ts`
- **FlowSuggestRepo** (9 connections) — `src/server/flowSuggest.ts`
- **flows** (5 connections) — `src/db/schema.ts`
- **.applyFlowOps()** (5 connections) — `src/server/flowSuggest.ts`
- **.getLatestState()** (4 connections) — `src/server/flowSuggest.ts`
- **POST()** (3 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **FLOW_BUSY_MESSAGE** (3 connections) — `src/server/flows.ts`
- **.getOwnedDiagram()** (3 connections) — `src/server/flowSuggest.ts`
- **.isLearning()** (3 connections) — `src/server/flowSuggest.ts`
- **.listFlows()** (3 connections) — `src/server/flowSuggest.ts`
- **FLOW_SUGGEST_BUSY_MESSAGE** (2 connections) — `src/server/flowSuggest.ts`
- **.claimSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.releaseSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.withLock()** (2 connections) — `src/server/flowSuggest.ts`
- **BodySchema** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **Ctx** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **dynamic** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **maxDuration** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **runtime** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **AddFlowOp** (1 connections) — `src/server/flowSuggest.ts`
- **dbRepo** (1 connections) — `src/server/flowSuggest.ts`
- **DepsInput** (1 connections) — `src/server/flowSuggest.ts`
- *... and 3 more nodes in this community*

## Relationships

- [getOwnedDiagram](getOwnedDiagram.md) (8 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [deps.ts](deps.ts.md) (8 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (7 shared connections)
- [server/flows.ts](server-flows.ts.md) (6 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (6 shared connections)
- [pipeline.ts](pipeline.ts.md) (5 shared connections)
- [userTurns.ts](userTurns.ts.md) (4 shared connections)
- [auth](auth.md) (3 shared connections)
- [prompt.ts](prompt.ts.md) (3 shared connections)
- [DiagramState](DiagramState.md) (3 shared connections)
- [start.ts](start.ts.md) (3 shared connections)

## Source Files

- `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- `src/db/schema.ts`
- `src/server/flowSuggest.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`

## Audit Trail

- EXTRACTED: 116 (95%)
- INFERRED: 6 (5%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*