---
title: "mcp/apply.ts"
sidebar_position: 6
---
# mcp/apply.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 73 nodes · cohesion 0.05

## Key Concepts

- **mcp/apply.ts** (95 connections) — `src/server/mcp/apply.ts`
- **NotFoundError** (40 connections) — `src/server/projects.ts`
- **getOwnedDiagram()** (38 connections) — `src/server/projects.ts`
- **diagramText.ts** (27 connections) — `src/server/diagramText.ts`
- **lockedApply()** (20 connections) — `src/server/mcp/apply.ts`
- **File Structure** (18 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **text/route.ts** (18 connections) — `src/app/api/diagrams/[id]/text/route.ts`
- **Task 5: MCP 고치기·되돌리기 서비스** (14 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **saveDiagramText()** (14 connections) — `src/server/diagramText.ts`
- **restoreMcpVersion()** (14 connections) — `src/server/mcp/apply.ts`
- **listFlows()** (13 connections) — `src/server/flows.ts`
- **flows/route.ts** (12 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **getLatestState()** (12 connections) — `src/server/versions.ts`
- **applyMcpCommands()** (11 connections) — `src/server/mcp/apply.ts`
- **mcp/explain.ts** (11 connections) — `src/server/mcp/explain.ts`
- **getDiagramForMcp()** (11 connections) — `src/server/mcp/read.ts`
- **isLearning()** (10 connections) — `src/server/guide/runs.ts`
- **applyFlowOps()** (9 connections) — `src/server/flows.ts`
- **diagramUrl()** (9 connections) — `src/server/mcp/url.ts`
- **readDiagramText()** (8 connections) — `src/server/diagramText.ts`
- **Task 6: 읽기 서비스와 안내서** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **FlowCommand** (7 connections) — `src/domain/commands.ts`
- **updateTerm()** (7 connections) — `src/server/glossary.ts`
- **setMcpDiagramText()** (7 connections) — `src/server/mcp/apply.ts`
- *... and 48 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (55 shared connections)
- [server.ts](server.ts.md) (23 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (23 shared connections)
- [pipeline.ts](pipeline.ts.md) (16 shared connections)
- [projects.ts](projects.ts.md) (14 shared connections)
- [useFlows](useFlows.md) (13 shared connections)
- [versions.ts](versions.ts.md) (11 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (10 shared connections)
- [ask/route.ts](ask-route.ts.md) (10 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (9 shared connections)
- [textTurn.ts](textTurn.ts.md) (9 shared connections)
- [schema.ts](schema.ts.md) (9 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/app/api/diagrams/[id]/flows/route.ts`
- `src/app/api/diagrams/[id]/text/route.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/server/diagramText.ts`
- `src/server/flows.ts`
- `src/server/glossary.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`
- `src/server/mcp/explain.ts`
- `src/server/mcp/read.ts`
- `src/server/mcp/url.ts`
- `src/server/mcpKeys.ts`
- `src/server/network.ts`
- `src/server/projects.ts`
- `src/server/versions.ts`
- `src/ui/dialogs.tsx`

## Audit Trail

- EXTRACTED: 381 (88%)
- INFERRED: 53 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*