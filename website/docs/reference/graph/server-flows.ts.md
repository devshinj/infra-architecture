---
title: "server/flows.ts"
sidebar_position: 59
---
# server/flows.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 25 nodes · cohesion 0.11

## Key Concepts

- **server/flows.ts** (58 connections) — `src/server/flows.ts`
- **NotFoundError** (38 connections) — `src/server/projects.ts`
- **listFlows()** (13 connections) — `src/server/flows.ts`
- **flows/route.ts** (12 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **head/route.ts** (12 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **Flow** (12 connections) — `src/domain/flows.ts`
- **StoredFlow** (10 connections) — `src/server/flows.ts`
- **updateTerm()** (7 connections) — `src/server/glossary.ts`
- **Task 5: DB와 서버 — 망 지식 테이블, 기본 제공 채우기, 읽기·고치기** (5 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **getDiagramHead()** (4 connections) — `src/server/flows.ts`
- **deleteNetworkRule()** (4 connections) — `src/server/network.ts`
- **GET()** (3 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **GET()** (3 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **FlowSource** (3 connections) — `src/db/schema.ts`
- **FlowProblem** (3 connections) — `src/domain/flows.ts`
- **copyFlows()** (3 connections) — `src/server/flows.ts`
- **Ctx** (1 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **dynamic** (1 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **runtime** (1 connections) — `src/app/api/diagrams/[id]/flows/route.ts`
- **Ctx** (1 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **dynamic** (1 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **runtime** (1 connections) — `src/app/api/diagrams/[id]/head/route.ts`
- **DiagramHead** (1 connections) — `src/server/flows.ts`
- **LAST_STEP_MESSAGE** (1 connections) — `src/server/flows.ts`
- **.constructor()** (1 connections) — `src/server/projects.ts`

## Relationships

- [getOwnedDiagram](getOwnedDiagram.md) (20 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (17 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (12 shared connections)
- [projects.ts](projects.ts.md) (7 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (6 shared connections)
- [domain/flows.ts](domain-flows.ts.md) (6 shared connections)
- [ValidationError](ValidationError.md) (5 shared connections)
- [auth](auth.md) (5 shared connections)
- [pipeline.ts](pipeline.ts.md) (4 shared connections)
- [start.ts](start.ts.md) (3 shared connections)
- [FlowPanel.tsx](FlowPanel.tsx.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `src/app/api/diagrams/[id]/flows/route.ts`
- `src/app/api/diagrams/[id]/head/route.ts`
- `src/db/schema.ts`
- `src/domain/flows.ts`
- `src/server/flows.ts`
- `src/server/glossary.ts`
- `src/server/network.ts`
- `src/server/projects.ts`

## Audit Trail

- EXTRACTED: 157 (95%)
- INFERRED: 9 (5%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*