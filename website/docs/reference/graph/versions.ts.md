---
title: "versions.ts"
sidebar_position: 21
---
# versions.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 49 nodes · cohesion 0.09

## Key Concepts

- **versions.ts** (63 connections) — `src/server/versions.ts`
- **diagramText.ts** (30 connections) — `src/server/diagramText.ts`
- **restoreVersionWithMessage()** (19 connections) — `src/server/versions.ts`
- **text/route.ts** (18 connections) — `src/app/api/diagrams/[id]/text/route.ts`
- **파일 구조** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **isTextState()** (17 connections) — `src/domain/diagramKinds.ts`
- **saveDiagramText()** (16 connections) — `src/server/diagramText.ts`
- **Tx** (15 connections) — `src/db/client.ts`
- **isLearning()** (14 connections) — `src/server/guide/runs.ts`
- **restoreMcpVersion()** (14 connections) — `src/server/mcp/apply.ts`
- **getLatestState()** (14 connections) — `src/server/versions.ts`
- **5.2 저장 [설계자 판단]** (12 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **VersionState** (11 connections) — `src/domain/diagramKinds.ts`
- **getVersion()** (11 connections) — `src/server/versions.ts`
- **Task 7: 학습 중 글 잠금과 되돌리기 맞추기** (10 connections) — `docs/superpowers/plans/2026-12-15-learning-course.md`
- **Task 2: 저장 — 종류 칸과 상태 타입** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **readDiagramText()** (8 connections) — `src/server/diagramText.ts`
- **setMcpDiagramText()** (8 connections) — `src/server/mcp/apply.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **restoreVersion()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **Task 10: MCP** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **5.7 이력 [설계자 판단]** (5 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **staleMessage()** (5 connections) — `src/server/mcp/apply.ts`
- *... and 24 more nodes in this community*

## Relationships

- [DiagramState](DiagramState.md) (37 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (36 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (20 shared connections)
- [ask.ts](ask.ts.md) (13 shared connections)
- [start.ts](start.ts.md) (11 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (9 shared connections)
- [파일 구조](파일_구조.md) (8 shared connections)
- [diagramKinds.ts](diagramKinds.ts.md) (8 shared connections)
- [useFlows](useFlows.md) (7 shared connections)
- [drawing/rules.ts](drawing-rules.ts.md) (7 shared connections)
- [runs.ts](runs.ts.md) (5 shared connections)
- [server.ts](server.ts.md) (5 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/plans/2026-12-15-learning-course.md`
- `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/app/api/diagrams/[id]/text/route.ts`
- `src/db/client.ts`
- `src/db/schema.ts`
- `src/domain/diagramKinds.ts`
- `src/domain/infoCounts.ts`
- `src/server/diagramText.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/mcp/apply.ts`
- `src/server/projects.ts`
- `src/server/versions.ts`
- `src/ui/flows/useFlows.ts`

## Audit Trail

- EXTRACTED: 264 (81%)
- INFERRED: 60 (19%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*