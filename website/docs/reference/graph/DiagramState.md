---
title: "DiagramState"
sidebar_position: 10
sidebar_label: "핵심 노드: DiagramState"
---
# DiagramState

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 66 nodes · cohesion 0.09

## Key Concepts

- **DiagramState** (72 connections) — `src/domain/types.ts`
- **withDiagramLock()** (56 connections) — `src/server/chat/lock.ts`
- **createVersion()** (54 connections) — `src/server/versions.ts`
- **samples.ts** (48 connections) — `src/server/samples.ts`
- **emptyState()** (41 connections) — `src/domain/types.ts`
- **getLatestInfraState()** (32 connections) — `src/server/versions.ts`
- **server/linkGuess.ts** (31 connections) — `src/server/linkGuess.ts`
- **lock.ts** (29 connections) — `src/server/chat/lock.ts`
- **getOwnedInfraDiagram()** (29 connections) — `src/server/projects.ts`
- **fields.ts** (25 connections) — `src/server/fields.ts`
- **assertNotLearning()** (24 connections) — `src/server/guide/runs.ts`
- **Task 8: 학습 중 가이드 밖 변경 막기** (23 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **textSamples.ts** (21 connections) — `src/server/textSamples.ts`
- **domain/assumptions.ts** (19 connections) — `src/domain/assumptions.ts`
- **server/assumptions.ts** (19 connections) — `src/server/assumptions.ts`
- **zoneType.ts** (19 connections) — `src/server/zoneType.ts`
- **rejectLinkGuessFor()** (18 connections) — `src/server/linkGuess.ts`
- **BUSY_MESSAGE** (17 connections) — `src/server/chat/busy.ts`
- **ignore.ts** (17 connections) — `src/server/ignore.ts`
- **saveFieldsFor()** (15 connections) — `src/server/fields.ts`
- **busy.ts** (13 connections) — `src/server/chat/busy.ts`
- **confirmAssumptionFor()** (12 connections) — `src/server/assumptions.ts`
- **setWarningIgnoredFor()** (12 connections) — `src/server/ignore.ts`
- **removeNoLinkFor()** (12 connections) — `src/server/linkGuess.ts`
- **setZoneTypeFor()** (12 connections) — `src/server/zoneType.ts`
- *... and 41 more nodes in this community*

## Relationships

- [(app)/actions.ts](app-actions.ts.md) (66 shared connections)
- [ask.ts](ask.ts.md) (40 shared connections)
- [versions.ts](versions.ts.md) (37 shared connections)
- [domain/types.ts](domain-types.ts.md) (29 shared connections)
- [NetworkKnowledgePage.tsx](NetworkKnowledgePage.tsx.md) (24 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (24 shared connections)
- [start.ts](start.ts.md) (22 shared connections)
- [useFlows](useFlows.md) (21 shared connections)
- [runs.ts](runs.ts.md) (10 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (9 shared connections)
- [파일 구조](파일_구조.md) (8 shared connections)
- [DiagramWorkspace.tsx](DiagramWorkspace.tsx.md) (8 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/app/(app)/actions.ts`
- `src/db/schema.ts`
- `src/domain/assumptions.ts`
- `src/domain/linkGuess.ts`
- `src/domain/networkRules.ts`
- `src/domain/samples/index.ts`
- `src/domain/samples/text.ts`
- `src/domain/types.ts`
- `src/server/assumptions.ts`
- `src/server/chat/busy.ts`
- `src/server/chat/lock.ts`
- `src/server/fields.ts`
- `src/server/guide/runs.ts`
- `src/server/guide/start.ts`
- `src/server/ignore.ts`
- `src/server/linkGuess.ts`
- `src/server/projects.ts`

## Audit Trail

- EXTRACTED: 540 (88%)
- INFERRED: 72 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*