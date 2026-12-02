---
title: "domain/flows.ts"
sidebar_position: 31
---
# domain/flows.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 35 nodes · cohesion 0.12

## Key Concepts

- **domain/flows.ts** (45 connections) — `src/domain/flows.ts`
- **networkRules.ts** (34 connections) — `src/domain/networkRules.ts`
- **boundary.ts** (16 connections) — `src/domain/boundary.ts`
- **checkFlow()** (13 connections) — `src/domain/flows.ts`
- **crossesBoundary()** (12 connections) — `src/domain/boundary.ts`
- **linkVerdicts()** (12 connections) — `src/domain/networkRules.ts`
- **Review Focus** (10 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **networkZoneOf()** (10 connections) — `src/domain/boundary.ts`
- **judgeFlowOps()** (10 connections) — `src/domain/flows.ts`
- **Task 3: 판정 — 통신 길, 연결 방식 예상 경고, 빠진 정보** (8 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **crossingNote()** (8 connections) — `src/domain/flows.ts`
- **Task 8: "흐름" 탭·지나는 흐름·연동** (7 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **evaluateNetworkRules()** (7 connections) — `src/domain/networkRules.ts`
- **Task 7: 캔버스 흐름 강조·단계 글자·경계 표시** (5 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **crossingBase()** (5 connections) — `src/domain/flows.ts`
- **flowsThrough()** (5 connections) — `src/domain/flows.ts`
- **shortLabel()** (5 connections) — `src/domain/flows.ts`
- **crossingPaths()** (5 connections) — `src/domain/networkRules.ts`
- **Task 2: 망 경계 판정·경고·채워야 할 정보** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **Task 3: 흐름 도메인(모양·검사·끊김)** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **isDirectCrossing()** (4 connections) — `src/domain/boundary.ts`
- **isLocalLink()** (4 connections) — `src/domain/boundary.ts`
- **stepEnd()** (4 connections) — `src/domain/flows.ts`
- **linkWarningId()** (4 connections) — `src/domain/networkRules.ts`
- **BOUNDARY_NODE_KINDS** (3 connections) — `src/domain/boundary.ts`
- *... and 10 more nodes in this community*

## Relationships

- [mcp/apply.ts](mcp-apply.ts.md) (15 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (8 shared connections)
- [ValidationError](ValidationError.md) (8 shared connections)
- [missing.ts](missing.ts.md) (7 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (7 shared connections)
- [domain/types.ts](domain-types.ts.md) (6 shared connections)
- [server/flows.ts](server-flows.ts.md) (6 shared connections)
- [networkRules.ts](networkRules.ts.md) (6 shared connections)
- [pipeline.ts](pipeline.ts.md) (5 shared connections)
- [DiagramState](DiagramState.md) (4 shared connections)
- [FlowPanel.tsx](FlowPanel.tsx.md) (4 shared connections)
- [EdgeLayer.tsx](EdgeLayer.tsx.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `src/domain/boundary.ts`
- `src/domain/flows.ts`
- `src/domain/networkRules.ts`

## Audit Trail

- EXTRACTED: 161 (85%)
- INFERRED: 28 (15%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*