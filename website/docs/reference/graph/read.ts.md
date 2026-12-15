---
title: "read.ts"
sidebar_position: 10
---
# read.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 65 nodes · cohesion 0.07

## Key Concepts

- **read.ts** (80 connections) — `src/server/mcp/read.ts`
- **diagramKinds.ts** (46 connections) — `src/domain/diagramKinds.ts`
- **getOwnedDiagram()** (43 connections) — `src/server/projects.ts`
- **server.ts** (39 connections) — `src/server/mcp/server.ts`
- **diagramText.ts** (30 connections) — `src/server/diagramText.ts`
- **createMcpServer()** (21 connections) — `src/server/mcp/server.ts`
- **File Structure** (18 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **text/route.ts** (18 connections) — `src/app/api/diagrams/[id]/text/route.ts`
- **saveDiagramText()** (16 connections) — `src/server/diagramText.ts`
- **isTextState()** (15 connections) — `src/domain/diagramKinds.ts`
- **isLearning()** (14 connections) — `src/server/guide/runs.ts`
- **restoreMcpVersion()** (14 connections) — `src/server/mcp/apply.ts`
- **engineOf()** (12 connections) — `src/domain/diagramKinds.ts`
- **getLatestState()** (12 connections) — `src/server/versions.ts`
- **applyMcpCommands()** (11 connections) — `src/server/mcp/apply.ts`
- **getDiagramForMcp()** (11 connections) — `src/server/mcp/read.ts`
- **GRADE_LABELS** (9 connections) — `src/domain/network.ts`
- **diagramUrl()** (9 connections) — `src/server/mcp/url.ts`
- **readDiagramText()** (8 connections) — `src/server/diagramText.ts`
- **setMcpDiagramText()** (8 connections) — `src/server/mcp/apply.ts`
- **getAnyDiagramForMcp()** (8 connections) — `src/server/mcp/read.ts`
- **Task 6: 읽기 서비스와 안내서** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **diagramVersions** (7 connections) — `src/db/schema.ts`
- **buildGuide()** (7 connections) — `src/server/mcp/read.ts`
- **getDiagram()** (6 connections) — `src/server/projects.ts`
- *... and 40 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (38 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (29 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (28 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (24 shared connections)
- [drawing/rules.ts](drawing-rules.ts.md) (20 shared connections)
- [start.ts](start.ts.md) (15 shared connections)
- [server/network.ts](server-network.ts.md) (13 shared connections)
- [restoreVersionWithMessage](restoreVersionWithMessage.md) (13 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (12 shared connections)
- [chat/route.ts](chat-route.ts.md) (8 shared connections)
- [sessions.ts](sessions.ts.md) (7 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (7 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `src/app/api/diagrams/[id]/text/route.ts`
- `src/db/schema.ts`
- `src/domain/diagramKinds.ts`
- `src/domain/network.ts`
- `src/server/diagramText.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`
- `src/server/mcp/read.ts`
- `src/server/mcp/server.ts`
- `src/server/mcp/url.ts`
- `src/server/projects.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 401 (94%)
- INFERRED: 26 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*