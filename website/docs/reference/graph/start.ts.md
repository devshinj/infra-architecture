---
title: "start.ts"
sidebar_position: 29
---
# start.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 36 nodes · cohesion 0.11

## Key Concepts

- **start.ts** (68 connections) — `src/server/guide/start.ts`
- **versions.ts** (51 connections) — `src/server/versions.ts`
- **client.ts** (30 connections) — `src/db/client.ts`
- **db** (24 connections) — `src/db/client.ts`
- **ref_drizzle_orm** (23 connections)
- **messages.ts** (20 connections) — `src/server/chat/messages.ts`
- **restoreVersionWithMessage()** (14 connections) — `src/server/versions.ts`
- **Tx** (11 connections) — `src/db/client.ts`
- **syncGuideRun()** (10 connections) — `src/server/guide/start.ts`
- **getVersion()** (8 connections) — `src/server/versions.ts`
- **diagramVersions** (7 connections) — `src/db/schema.ts`
- **USER_TURN_LOCK_WAIT_MS** (7 connections) — `src/server/chat/lock.ts`
- **finishSync()** (7 connections) — `src/server/guide/start.ts`
- **restoreGuideVersion()** (7 connections) — `src/server/guide/start.ts`
- **StaleVersionError** (7 connections) — `src/server/versions.ts`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **lockLatestNumber()** (6 connections) — `src/server/versions.ts`
- **restoreVersion()** (6 connections) — `src/server/versions.ts`
- **stepFlowIds()** (5 connections) — `src/domain/guides/apply.ts`
- **syncGuideAfterRestore()** (5 connections) — `src/server/guide/start.ts`
- **RestoreMessageOpts** (5 connections) — `src/server/versions.ts`
- **allScriptFlowIds()** (4 connections) — `src/server/guide/start.ts`
- **syncGuideLocked()** (4 connections) — `src/server/guide/start.ts`
- **CreateVersionOpts** (4 connections) — `src/server/versions.ts`
- **4. 도구** (3 connections) — `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- *... and 11 more nodes in this community*

## Relationships

- [getOwnedDiagram](getOwnedDiagram.md) (39 shared connections)
- [runs.ts](runs.ts.md) (16 shared connections)
- [pipeline.ts](pipeline.ts.md) (15 shared connections)
- [turn.ts](turn.ts.md) (15 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [reset.ts](reset.ts.md) (12 shared connections)
- [projects.ts](projects.ts.md) (12 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (11 shared connections)
- [server/flows.ts](server-flows.ts.md) (9 shared connections)
- [samples.ts](samples.ts.md) (9 shared connections)
- [ValidationError](ValidationError.md) (8 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (6 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/db/client.ts`
- `src/db/schema.ts`
- `src/domain/guides/apply.ts`
- `src/domain/infoCounts.ts`
- `src/server/chat/lock.ts`
- `src/server/chat/messages.ts`
- `src/server/flows.ts`
- `src/server/guide/start.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 278 (96%)
- INFERRED: 13 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*