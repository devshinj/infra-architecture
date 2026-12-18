---
title: "DiagramState"
sidebar_position: 20
sidebar_label: "핵심 노드: DiagramState"
---
# DiagramState

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 51 nodes · cohesion 0.15

## Key Concepts

- **ValidationError** (99 connections) — `src/server/projects.ts`
- **withDiagramLock()** (56 connections) — `src/server/chat/lock.ts`
- **createVersion()** (54 connections) — `src/server/versions.ts`
- **emptyState()** (41 connections) — `src/domain/types.ts`
- **getLatestInfraState()** (32 connections) — `src/server/versions.ts`
- **server/linkGuess.ts** (31 connections) — `src/server/linkGuess.ts`
- **lock.ts** (29 connections) — `src/server/chat/lock.ts`
- **getOwnedInfraDiagram()** (29 connections) — `src/server/projects.ts`
- **fields.ts** (25 connections) — `src/server/fields.ts`
- **assertNotLearning()** (24 connections) — `src/server/guide/runs.ts`
- **Task 8: 학습 중 가이드 밖 변경 막기** (23 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **textSamples.ts** (21 connections) — `src/server/textSamples.ts`
- **server/assumptions.ts** (19 connections) — `src/server/assumptions.ts`
- **zoneType.ts** (19 connections) — `src/server/zoneType.ts`
- **rejectLinkGuessFor()** (18 connections) — `src/server/linkGuess.ts`
- **BUSY_MESSAGE** (17 connections) — `src/server/chat/busy.ts`
- **ignore.ts** (17 connections) — `src/server/ignore.ts`
- **saveFieldsFor()** (15 connections) — `src/server/fields.ts`
- **busy.ts** (13 connections) — `src/server/chat/busy.ts`
- **confirmAssumptionFor()** (12 connections) — `src/server/assumptions.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **setWarningIgnoredFor()** (12 connections) — `src/server/ignore.ts`
- **removeNoLinkFor()** (12 connections) — `src/server/linkGuess.ts`
- **setZoneTypeFor()** (12 connections) — `src/server/zoneType.ts`
- **withOwnedFlow()** (11 connections) — `src/server/flows.ts`
- *... and 26 more nodes in this community*

## Relationships

- [(app)/actions.ts](app-actions.ts.md) (49 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (48 shared connections)
- [ask.ts](ask.ts.md) (30 shared connections)
- [projects.ts](projects.ts.md) (24 shared connections)
- [start.ts](start.ts.md) (24 shared connections)
- [schema.ts](schema.ts.md) (24 shared connections)
- [versions.ts](versions.ts.md) (21 shared connections)
- [domain/types.ts](domain-types.ts.md) (17 shared connections)
- [samples.ts](samples.ts.md) (14 shared connections)
- [pipeline.ts](pipeline.ts.md) (13 shared connections)
- [server/share.ts](server-share.ts.md) (12 shared connections)
- [server/network.ts](server-network.ts.md) (9 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/assumptions.ts`
- `src/domain/linkGuess.ts`
- `src/domain/samples/text.ts`
- `src/domain/types.ts`
- `src/server/assumptions.ts`
- `src/server/chat/busy.ts`
- `src/server/chat/lock.ts`
- `src/server/fields.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/ignore.ts`
- `src/server/linkGuess.ts`
- `src/server/projects.ts`
- `src/server/samples.ts`
- `src/server/textSamples.ts`
- `src/server/versions.ts`
- `src/server/zoneType.ts`

## Audit Trail

- EXTRACTED: 500 (87%)
- INFERRED: 78 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*