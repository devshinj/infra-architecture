---
title: "flowSuggest.ts"
sidebar_position: 61
---
# flowSuggest.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 26 nodes · cohesion 0.12

## Key Concepts

- **flowSuggest.ts** (61 connections) — `src/server/flowSuggest.ts`
- **suggestFlows()** (18 connections) — `src/server/flowSuggest.ts`
- **suggest/route.ts** (17 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **FlowSuggestRepo** (9 connections) — `src/server/flowSuggest.ts`
- **.applyFlowOps()** (5 connections) — `src/server/flowSuggest.ts`
- **POST()** (3 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **FLOW_BUSY_MESSAGE** (3 connections) — `src/server/flows.ts`
- **.getLatestState()** (3 connections) — `src/server/flowSuggest.ts`
- **.isLearning()** (3 connections) — `src/server/flowSuggest.ts`
- **.listFlows()** (3 connections) — `src/server/flowSuggest.ts`
- **FLOW_SUGGEST_BUSY_MESSAGE** (2 connections) — `src/server/flowSuggest.ts`
- **.claimSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.getOwnedDiagram()** (2 connections) — `src/server/flowSuggest.ts`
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
- **FLOW_SUGGEST_FAIL_MESSAGE** (1 connections) — `src/server/flowSuggest.ts`
- **FLOW_SUGGEST_LIMIT_MESSAGE** (1 connections) — `src/server/flowSuggest.ts`
- *... and 1 more nodes in this community*

## Relationships

- [DiagramState](DiagramState.md) (9 shared connections)
- [failReason](failReason.md) (6 shared connections)
- [normalize.ts](normalize.ts.md) (4 shared connections)
- [userTurns.ts](userTurns.ts.md) (4 shared connections)
- [qwen.ts](qwen.ts.md) (4 shared connections)
- [deps.ts](deps.ts.md) (4 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (3 shared connections)
- [useFlows](useFlows.md) (3 shared connections)
- [prompt.ts](prompt.ts.md) (3 shared connections)
- [domain/types.ts](domain-types.ts.md) (3 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (3 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (2 shared connections)

## Source Files

- `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- `src/server/flowSuggest.ts`
- `src/server/flows.ts`

## Audit Trail

- EXTRACTED: 101 (94%)
- INFERRED: 6 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*