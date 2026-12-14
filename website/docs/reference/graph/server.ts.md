---
title: "server.ts"
sidebar_position: 44
---
# server.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 30 nodes · cohesion 0.11

## Key Concepts

- **read.ts** (80 connections) — `src/server/mcp/read.ts`
- **server.ts** (39 connections) — `src/server/mcp/server.ts`
- **createMcpServer()** (21 connections) — `src/server/mcp/server.ts`
- **buildGuide()** (7 connections) — `src/server/mcp/read.ts`
- **createProjectForMcp()** (5 connections) — `src/server/mcp/read.ts`
- **createDiagramForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listDiagramsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listProjectsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listVersionsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **lookupTermsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listProjectsWithVersions()** (4 connections) — `src/server/projects.ts`
- **fail()** (3 connections) — `src/server/mcp/server.ts`
- **guarded()** (3 connections) — `src/server/mcp/server.ts`
- **NOT_ARRAY_MESSAGE** (2 connections) — `src/server/mcp/apply.ts`
- **body()** (2 connections) — `src/server/mcp/server.ts`
- **describe()** (2 connections) — `src/server/mcp/server.ts`
- **ok()** (2 connections) — `src/server/mcp/server.ts`
- **KIND_GUIDE_LINE** (1 connections) — `src/server/mcp/read.ts`
- **McpDiagram** (1 connections) — `src/server/mcp/read.ts`
- **McpDiagramItem** (1 connections) — `src/server/mcp/read.ts`
- **McpProject** (1 connections) — `src/server/mcp/read.ts`
- **McpTextDiagram** (1 connections) — `src/server/mcp/read.ts`
- **McpVersionRow** (1 connections) — `src/server/mcp/read.ts`
- **McpZone** (1 connections) — `src/server/mcp/read.ts`
- **baseVersion** (1 connections) — `src/server/mcp/server.ts`
- *... and 5 more nodes in this community*

## Relationships

- [getOwnedDiagram](getOwnedDiagram.md) (15 shared connections)
- [drawing/rules.ts](drawing-rules.ts.md) (14 shared connections)
- [projects.ts](projects.ts.md) (13 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (7 shared connections)
- [ValidationError](ValidationError.md) (7 shared connections)
- [schema.ts](schema.ts.md) (7 shared connections)
- [rules/index.ts](rules-index.ts.md) (6 shared connections)
- [clarify.ts](clarify.ts.md) (6 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (4 shared connections)
- [missing.ts](missing.ts.md) (3 shared connections)
- [server/flows.ts](server-flows.ts.md) (3 shared connections)
- [glossaryMatch.ts](glossaryMatch.ts.md) (2 shared connections)

## Source Files

- `src/server/mcp/apply.ts`
- `src/server/mcp/read.ts`
- `src/server/mcp/server.ts`
- `src/server/projects.ts`

## Audit Trail

- EXTRACTED: 149 (97%)
- INFERRED: 4 (3%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*