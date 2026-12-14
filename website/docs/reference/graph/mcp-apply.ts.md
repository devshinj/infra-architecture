---
title: "mcp/apply.ts"
sidebar_position: 25
---
# mcp/apply.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 38 nodes · cohesion 0.09

## Key Concepts

- **mcp/apply.ts** (95 connections) — `src/server/mcp/apply.ts`
- **getNetworkKnowledge()** (22 connections) — `src/server/network.ts`
- **lockedApply()** (20 connections) — `src/server/mcp/apply.ts`
- **Task 5: MCP 고치기·되돌리기 서비스** (14 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **Task 6: 대화 차례 — 프롬프트, 종류 검사, 망연계 추정 기록, 흐름 나누기, 경고 점검** (11 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **applyMcpCommands()** (11 connections) — `src/server/mcp/apply.ts`
- **mcp/explain.ts** (11 connections) — `src/server/mcp/explain.ts`
- **judgeFlowOps()** (10 connections) — `src/domain/flows.ts`
- **isLearning()** (10 connections) — `src/server/guide/runs.ts`
- **applyFlowOps()** (9 connections) — `src/server/flows.ts`
- **noLinkKey()** (8 connections) — `src/domain/assumptions.ts`
- **Task 7: 서버 액션 — 망 종류 확인·바꾸기, 망연계 맞아요·아니에요** (7 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **planFlowOps()** (6 connections) — `src/domain/flows.ts`
- **saveInTx()** (6 connections) — `src/server/mcp/apply.ts`
- **FLOW_LIMITS** (5 connections) — `src/domain/flows.ts`
- **explainRejection()** (5 connections) — `src/server/mcp/explain.ts`
- **splitRewrite()** (4 connections) — `src/server/mcp/apply.ts`
- **explainBody()** (4 connections) — `src/server/mcp/explain.ts`
- **field()** (3 connections) — `src/server/mcp/explain.ts`
- **flowReason()** (3 connections) — `src/server/mcp/explain.ts`
- **problemReason()** (2 connections) — `src/domain/flows.ts`
- **LinkVerdict** (2 connections) — `src/domain/networkRules.ts`
- **isFlowOnly()** (2 connections) — `src/server/mcp/apply.ts`
- **readFlows()** (2 connections) — `src/server/mcp/apply.ts`
- *... and 13 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (30 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (18 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (18 shared connections)
- [pipeline.ts](pipeline.ts.md) (15 shared connections)
- [commands.ts](commands.ts.md) (11 shared connections)
- [DiagramState](DiagramState.md) (9 shared connections)
- [server/flows.ts](server-flows.ts.md) (8 shared connections)
- [schema.ts](schema.ts.md) (7 shared connections)
- [server.ts](server.ts.md) (7 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (6 shared connections)
- [settle.ts](settle.ts.md) (6 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `src/domain/assumptions.ts`
- `src/domain/flows.ts`
- `src/domain/networkRules.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`
- `src/server/mcp/explain.ts`
- `src/server/network.ts`

## Audit Trail

- EXTRACTED: 203 (86%)
- INFERRED: 34 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*