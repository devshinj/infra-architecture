---
title: "getOwnedDiagram"
sidebar_position: 17
---
# getOwnedDiagram

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 43 nodes · cohesion 0.18

## Key Concepts

- **ValidationError** (69 connections) — `src/server/projects.ts`
- **getOwnedDiagram()** (55 connections) — `src/server/projects.ts`
- **withDiagramLock()** (49 connections) — `src/server/chat/lock.ts`
- **emptyState()** (39 connections) — `src/domain/types.ts`
- **createVersion()** (38 connections) — `src/server/versions.ts`
- **getLatestState()** (33 connections) — `src/server/versions.ts`
- **server/linkGuess.ts** (31 connections) — `src/server/linkGuess.ts`
- **lock.ts** (27 connections) — `src/server/chat/lock.ts`
- **fields.ts** (25 connections) — `src/server/fields.ts`
- **Task 8: 학습 중 가이드 밖 변경 막기** (23 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **assertNotLearning()** (20 connections) — `src/server/guide/runs.ts`
- **server/assumptions.ts** (19 connections) — `src/server/assumptions.ts`
- **zoneType.ts** (19 connections) — `src/server/zoneType.ts`
- **rejectLinkGuessFor()** (18 connections) — `src/server/linkGuess.ts`
- **ignore.ts** (17 connections) — `src/server/ignore.ts`
- **saveFieldsFor()** (15 connections) — `src/server/fields.ts`
- **BUSY_MESSAGE** (14 connections) — `src/server/chat/busy.ts`
- **restoreMcpVersion()** (14 connections) — `src/server/mcp/apply.ts`
- **confirmAssumptionFor()** (12 connections) — `src/server/assumptions.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **setWarningIgnoredFor()** (12 connections) — `src/server/ignore.ts`
- **removeNoLinkFor()** (12 connections) — `src/server/linkGuess.ts`
- **setZoneTypeFor()** (12 connections) — `src/server/zoneType.ts`
- **confirmLinkGuessFor()** (11 connections) — `src/server/linkGuess.ts`
- **importSample()** (11 connections) — `src/server/samples.ts`
- *... and 18 more nodes in this community*

## Relationships

- [(app)/actions.ts](app-actions.ts.md) (53 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (37 shared connections)
- [start.ts](start.ts.md) (29 shared connections)
- [projects.ts](projects.ts.md) (24 shared connections)
- [server/flows.ts](server-flows.ts.md) (20 shared connections)
- [pipeline.ts](pipeline.ts.md) (19 shared connections)
- [schema.ts](schema.ts.md) (19 shared connections)
- [samples.ts](samples.ts.md) (17 shared connections)
- [ask/route.ts](ask-route.ts.md) (16 shared connections)
- [runChatTurn](runChatTurn.md) (11 shared connections)
- [ValidationError](ValidationError.md) (11 shared connections)
- [domain/assumptions.ts](domain-assumptions.ts.md) (10 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/assumptions.ts`
- `src/domain/linkGuess.ts`
- `src/domain/types.ts`
- `src/server/assumptions.ts`
- `src/server/chat/busy.ts`
- `src/server/chat/lock.ts`
- `src/server/fields.ts`
- `src/server/flows.ts`
- `src/server/guide/runs.ts`
- `src/server/ignore.ts`
- `src/server/linkGuess.ts`
- `src/server/mcp/apply.ts`
- `src/server/projects.ts`
- `src/server/samples.ts`
- `src/server/versions.ts`
- `src/server/zoneType.ts`

## Audit Trail

- EXTRACTED: 451 (89%)
- INFERRED: 58 (11%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*