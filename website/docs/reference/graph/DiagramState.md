---
title: "DiagramState"
sidebar_position: 30
sidebar_label: "핵심 노드: DiagramState"
---
# DiagramState

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 38 nodes · cohesion 0.08

## Key Concepts

- **flowSuggest.ts** (61 connections) — `src/server/flowSuggest.ts`
- **suggestFlows()** (18 connections) — `src/server/flowSuggest.ts`
- **suggest/route.ts** (17 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **userTurns.ts** (12 connections) — `src/server/chat/userTurns.ts`
- **FlowOp** (10 connections) — `src/domain/flows.ts`
- **FlowSuggestRepo** (9 connections) — `src/server/flowSuggest.ts`
- **withBackgroundSlot()** (7 connections) — `src/server/chat/userTurns.ts`
- **LEARNING_LOCKED_MESSAGE** (7 connections) — `src/server/guide/runs.ts`
- **.applyFlowOps()** (5 connections) — `src/server/flowSuggest.ts`
- **POST()** (3 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **BACKGROUND_WAIT_MS** (3 connections) — `src/server/chat/userTurns.ts`
- **runInSlot()** (3 connections) — `src/server/chat/userTurns.ts`
- **FLOW_BUSY_MESSAGE** (3 connections) — `src/server/flows.ts`
- **.getLatestState()** (3 connections) — `src/server/flowSuggest.ts`
- **.isLearning()** (3 connections) — `src/server/flowSuggest.ts`
- **.listFlows()** (3 connections) — `src/server/flowSuggest.ts`
- **Checked** (3 connections) — `src/server/mcp/apply.ts`
- **항목** (2 connections) — `docs/superpowers/specs/2026-11-27-resource-limits-design.md`
- **FLOW_SUGGEST_BUSY_MESSAGE** (2 connections) — `src/server/flowSuggest.ts`
- **.claimSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.getOwnedDiagram()** (2 connections) — `src/server/flowSuggest.ts`
- **.releaseSuggest()** (2 connections) — `src/server/flowSuggest.ts`
- **.withLock()** (2 connections) — `src/server/flowSuggest.ts`
- **BodySchema** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **Ctx** (1 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- *... and 13 more nodes in this community*

## Relationships

- [chat/warnings.ts](chat-warnings.ts.md) (10 shared connections)
- [ask/route.ts](ask-route.ts.md) (8 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (7 shared connections)
- [ValidationError](ValidationError.md) (7 shared connections)
- [schema.ts](schema.ts.md) (7 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (6 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (5 shared connections)
- [ask.ts](ask.ts.md) (4 shared connections)
- [useFlows](useFlows.md) (3 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (3 shared connections)
- [prompt.ts](prompt.ts.md) (3 shared connections)
- [projects.ts](projects.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-27-resource-limits-design.md`
- `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- `src/domain/flows.ts`
- `src/server/chat/userTurns.ts`
- `src/server/flowSuggest.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`

## Audit Trail

- EXTRACTED: 133 (94%)
- INFERRED: 8 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*