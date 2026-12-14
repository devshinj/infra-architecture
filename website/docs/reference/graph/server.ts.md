---
title: "server.ts"
sidebar_position: 32
---
# server.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 37 nodes · cohesion 0.09

## Key Concepts

- **read.ts** (80 connections) — `src/server/mcp/read.ts`
- **server.ts** (39 connections) — `src/server/mcp/server.ts`
- **createMcpServer()** (21 connections) — `src/server/mcp/server.ts`
- **TextKind** (17 connections) — `src/domain/diagramKinds.ts`
- **getAnyDiagramForMcp()** (8 connections) — `src/server/mcp/read.ts`
- **buildGuide()** (7 connections) — `src/server/mcp/read.ts`
- **buildKindGuide()** (5 connections) — `src/server/mcp/read.ts`
- **createProjectForMcp()** (5 connections) — `src/server/mcp/read.ts`
- **createDiagramForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listDiagramsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listProjectsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listVersionsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **lookupTermsForMcp()** (4 connections) — `src/server/mcp/read.ts`
- **listProjectsWithVersions()** (4 connections) — `src/server/projects.ts`
- **COMMAND_EXAMPLES** (3 connections) — `src/server/drawing/rules.ts`
- **KIND_BLOCK** (3 connections) — `src/server/drawing/rules.ts`
- **fail()** (3 connections) — `src/server/mcp/server.ts`
- **guarded()** (3 connections) — `src/server/mcp/server.ts`
- **DRAW_RULES** (2 connections) — `src/server/drawing/rules.ts`
- **NOT_ARRAY_MESSAGE** (2 connections) — `src/server/mcp/apply.ts`
- **plainTypeLines()** (2 connections) — `src/server/mcp/read.ts`
- **body()** (2 connections) — `src/server/mcp/server.ts`
- **describe()** (2 connections) — `src/server/mcp/server.ts`
- **ok()** (2 connections) — `src/server/mcp/server.ts`
- **KIND_GUIDE_LINE** (1 connections) — `src/server/mcp/read.ts`
- *... and 12 more nodes in this community*

## Relationships

- [mcp/apply.ts](mcp-apply.ts.md) (23 shared connections)
- [drawing/rules.ts](drawing-rules.ts.md) (14 shared connections)
- [projects.ts](projects.ts.md) (9 shared connections)
- [ValidationError](ValidationError.md) (7 shared connections)
- [diagramKinds.ts](diagramKinds.ts.md) (6 shared connections)
- [clarify.ts](clarify.ts.md) (6 shared connections)
- [textPrompt.ts](textPrompt.ts.md) (5 shared connections)
- [schema.ts](schema.ts.md) (5 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (4 shared connections)
- [mcp/route.ts](mcp-route.ts.md) (4 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (3 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (3 shared connections)

## Source Files

- `src/domain/diagramKinds.ts`
- `src/server/drawing/rules.ts`
- `src/server/mcp/apply.ts`
- `src/server/mcp/read.ts`
- `src/server/mcp/server.ts`
- `src/server/projects.ts`

## Audit Trail

- EXTRACTED: 177 (98%)
- INFERRED: 4 (2%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*