---
title: "domain/types.ts"
sidebar_position: 28
---
# domain/types.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 41 nodes · cohesion 0.10

## Key Concepts

- **domain/flows.ts** (45 connections) — `src/domain/flows.ts`
- **networkRules.ts** (34 connections) — `src/domain/networkRules.ts`
- **boundary.ts** (16 connections) — `src/domain/boundary.ts`
- **Task 5: MCP 고치기·되돌리기 서비스** (14 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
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
- **planFlowOps()** (6 connections) — `src/domain/flows.ts`
- **Task 7: 캔버스 흐름 강조·단계 글자·경계 표시** (5 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **EdgeCoalescer** (5 connections) — `src/domain/edgeCoalesce.ts`
- **crossingBase()** (5 connections) — `src/domain/flows.ts`
- **flowsThrough()** (5 connections) — `src/domain/flows.ts`
- **shortLabel()** (5 connections) — `src/domain/flows.ts`
- **crossingPaths()** (5 connections) — `src/domain/networkRules.ts`
- **Task 2: 망 경계 판정·경고·채워야 할 정보** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **Task 3: 흐름 도메인(모양·검사·끊김)** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **isDirectCrossing()** (4 connections) — `src/domain/boundary.ts`
- **isLocalLink()** (4 connections) — `src/domain/boundary.ts`
- *... and 16 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (11 shared connections)
- [server/network.ts](server-network.ts.md) (11 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (9 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (9 shared connections)
- [DiagramState](DiagramState.md) (8 shared connections)
- [pipeline.ts](pipeline.ts.md) (6 shared connections)
- [missing.ts](missing.ts.md) (6 shared connections)
- [networkRules.ts](networkRules.ts.md) (6 shared connections)
- [server/flows.ts](server-flows.ts.md) (5 shared connections)
- [display.ts](display.ts.md) (4 shared connections)
- [DiagramWorkspace.tsx](DiagramWorkspace.tsx.md) (4 shared connections)
- [NodeInfo.tsx](NodeInfo.tsx.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `src/domain/boundary.ts`
- `src/domain/edgeCoalesce.ts`
- `src/domain/flows.ts`
- `src/domain/networkRules.ts`

## Audit Trail

- EXTRACTED: 172 (80%)
- INFERRED: 42 (20%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*