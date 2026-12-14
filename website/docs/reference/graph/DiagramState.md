---
title: "DiagramState"
sidebar_position: 27
sidebar_label: "핵심 노드: DiagramState"
---
# DiagramState

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 37 nodes · cohesion 0.09

## Key Concepts

- **DiagramState** (72 connections) — `src/domain/types.ts`
- **flowSuggest.ts** (61 connections) — `src/server/flowSuggest.ts`
- **suggestFlows()** (18 connections) — `src/server/flowSuggest.ts`
- **suggest/route.ts** (17 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **FlowOp** (10 connections) — `src/domain/flows.ts`
- **FlowSuggestRepo** (9 connections) — `src/server/flowSuggest.ts`
- **pickFlows()** (8 connections) — `src/server/flowSuggest.ts`
- **흐름 보기와 망 경계 표시 Implementation Plan** (5 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **flows** (5 connections) — `src/db/schema.ts`
- **.applyFlowOps()** (5 connections) — `src/server/flowSuggest.ts`
- **POST()** (3 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **FLOW_BUSY_MESSAGE** (3 connections) — `src/server/flows.ts`
- **.getLatestState()** (3 connections) — `src/server/flowSuggest.ts`
- **.isLearning()** (3 connections) — `src/server/flowSuggest.ts`
- **.listFlows()** (3 connections) — `src/server/flowSuggest.ts`
- **resolveDeps()** (3 connections) — `src/server/flowSuggest.ts`
- **Checked** (3 connections) — `src/server/mcp/apply.ts`
- **FLOW_SUGGEST_BUSY_MESSAGE** (2 connections) — `src/server/flowSuggest.ts`
- **FlowSuggestDeps** (2 connections) — `src/server/flowSuggest.ts`
- **.claimSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.getOwnedDiagram()** (2 connections) — `src/server/flowSuggest.ts`
- **.releaseSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.withLock()** (2 connections) — `src/server/flowSuggest.ts`
- **2026-11-05-flows-and-network-boundaries.md** (1 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- *... and 12 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (13 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (10 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (9 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (8 shared connections)
- [schema.ts](schema.ts.md) (8 shared connections)
- [server/flows.ts](server-flows.ts.md) (7 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (7 shared connections)
- [commands.ts](commands.ts.md) (6 shared connections)
- [projects.ts](projects.ts.md) (5 shared connections)
- [pipeline.ts](pipeline.ts.md) (5 shared connections)
- [ask/route.ts](ask-route.ts.md) (4 shared connections)
- [FlowPanel.tsx](FlowPanel.tsx.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- `src/db/schema.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/types.ts`
- `src/server/flowSuggest.ts`
- `src/server/flows.ts`
- `src/server/mcp/apply.ts`

## Audit Trail

- EXTRACTED: 194 (92%)
- INFERRED: 18 (8%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*