---
title: "domain/types.ts"
sidebar_position: 39
---
# domain/types.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 39 nodes · cohesion 0.10

## Key Concepts

- **DiagramState** (72 connections) — `src/domain/types.ts`
- **domain/flows.ts** (45 connections) — `src/domain/flows.ts`
- **missing.ts** (36 connections) — `src/domain/missing.ts`
- **boundary.ts** (16 connections) — `src/domain/boundary.ts`
- **Task 5: MCP 고치기·되돌리기 서비스** (14 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **checkFlow()** (13 connections) — `src/domain/flows.ts`
- **crossesBoundary()** (12 connections) — `src/domain/boundary.ts`
- **Review Focus** (10 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **networkZoneOf()** (10 connections) — `src/domain/boundary.ts`
- **judgeFlowOps()** (10 connections) — `src/domain/flows.ts`
- **crossingNote()** (8 connections) — `src/domain/flows.ts`
- **Task 8: "흐름" 탭·지나는 흐름·연동** (7 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **requiredKeysFor()** (7 connections) — `src/domain/missing.ts`
- **planFlowOps()** (6 connections) — `src/domain/flows.ts`
- **Task 7: 캔버스 흐름 강조·단계 글자·경계 표시** (5 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **흐름 보기와 망 경계 표시 Implementation Plan** (5 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **EdgeCoalescer** (5 connections) — `src/domain/edgeCoalesce.ts`
- **crossingBase()** (5 connections) — `src/domain/flows.ts`
- **flowsThrough()** (5 connections) — `src/domain/flows.ts`
- **shortLabel()** (5 connections) — `src/domain/flows.ts`
- **requiredKeysForEdge()** (5 connections) — `src/domain/missing.ts`
- **Task 2: 망 경계 판정·경고·채워야 할 정보** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **Task 3: 흐름 도메인(모양·검사·끊김)** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **isDirectCrossing()** (4 connections) — `src/domain/boundary.ts`
- **isLocalLink()** (4 connections) — `src/domain/boundary.ts`
- *... and 14 more nodes in this community*

## Relationships

- [mcp/apply.ts](mcp-apply.ts.md) (16 shared connections)
- [pipeline.ts](pipeline.ts.md) (15 shared connections)
- [ValidationError](ValidationError.md) (15 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (13 shared connections)
- [display.ts](display.ts.md) (11 shared connections)
- [turn.ts](turn.ts.md) (9 shared connections)
- [drawing/rules.ts](drawing-rules.ts.md) (9 shared connections)
- [NodeInfo.tsx](NodeInfo.tsx.md) (9 shared connections)
- [DiagramWorkspace.tsx](DiagramWorkspace.tsx.md) (7 shared connections)
- [networkRules.ts](networkRules.ts.md) (7 shared connections)
- [Canvas.tsx](Canvas.tsx.md) (6 shared connections)
- [FlowPanel.tsx](FlowPanel.tsx.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `src/domain/boundary.ts`
- `src/domain/edgeCoalesce.ts`
- `src/domain/flows.ts`
- `src/domain/missing.ts`
- `src/domain/types.ts`
- `src/server/mcp/apply.ts`

## Audit Trail

- EXTRACTED: 238 (86%)
- INFERRED: 39 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*