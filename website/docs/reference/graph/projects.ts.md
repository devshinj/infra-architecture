---
title: "projects.ts"
sidebar_position: 8
---
# projects.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 53 nodes · cohesion 0.08

## Key Concepts

- **projects.ts** (99 connections) — `src/server/projects.ts`
- **NotFoundError** (40 connections) — `src/server/projects.ts`
- **getOwnedDiagram()** (38 connections) — `src/server/projects.ts`
- **[diagramId]/page.tsx** (30 connections) — `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`
- **listMessages()** (16 connections) — `src/server/chat/messages.ts`
- **createDiagram()** (14 connections) — `src/server/projects.ts`
- **duplicateDiagram()** (13 connections) — `src/server/projects.ts`
- **5.2 저장 [설계자 판단]** (12 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **flows/route.ts** (12 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **getLatestState()** (12 connections) — `src/server/versions.ts`
- **assertOwnedProject()** (9 connections) — `src/server/projects.ts`
- **createDiagramWithFreeName()** (9 connections) — `src/server/projects.ts`
- **VersionState** (8 connections) — `src/domain/diagramKinds.ts`
- **cleanName()** (8 connections) — `src/server/projects.ts`
- **Task 3: 만들기·복제·목록이 종류를 안다** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **createProject()** (7 connections) — `src/server/projects.ts`
- **createProjectWithDiagram()** (7 connections) — `src/server/projects.ts`
- **firstState()** (7 connections) — `src/server/projects.ts`
- **insertCopy()** (7 connections) — `src/server/projects.ts`
- **mapNameTaken()** (7 connections) — `src/server/projects.ts`
- **renameDiagram()** (7 connections) — `src/server/projects.ts`
- **renameProject()** (7 connections) — `src/server/projects.ts`
- **getDiagram()** (6 connections) — `src/server/projects.ts`
- **deleteMcpKey()** (5 connections) — `src/server/mcpKeys.ts`
- **assertKind()** (5 connections) — `src/server/projects.ts`
- *... and 28 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (59 shared connections)
- [schema.ts](schema.ts.md) (21 shared connections)
- [diagramText.ts](diagramText.ts.md) (16 shared connections)
- [sessions.ts](sessions.ts.md) (16 shared connections)
- [pipeline.ts](pipeline.ts.md) (13 shared connections)
- [runResult](runResult.md) (12 shared connections)
- [versions.ts](versions.ts.md) (11 shared connections)
- [turn.ts](turn.ts.md) (11 shared connections)
- [server.ts](server.ts.md) (10 shared connections)
- [auth](auth.md) (9 shared connections)
- [layoutRequest.ts](layoutRequest.ts.md) (8 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/app/(app)/actions.ts`
- `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`
- `src/app/api/diagrams/[id]/flows/route.ts`
- `src/domain/diagramKinds.ts`
- `src/server/chat/messages.ts`
- `src/server/flows.ts`
- `src/server/guide/start.ts`
- `src/server/mcpKeys.ts`
- `src/server/projects.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 330 (90%)
- INFERRED: 37 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*