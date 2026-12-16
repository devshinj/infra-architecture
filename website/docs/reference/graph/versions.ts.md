---
title: "versions.ts"
sidebar_position: 63
---
# versions.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 29 nodes · cohesion 0.12

## Key Concepts

- **versions.ts** (62 connections) — `src/server/versions.ts`
- **restoreVersionWithMessage()** (19 connections) — `src/server/versions.ts`
- **Tx** (13 connections) — `src/db/client.ts`
- **5.2 저장 [설계자 판단]** (12 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **5. 설계** (12 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **getVersion()** (11 connections) — `src/server/versions.ts`
- **Task 2: 저장 — 종류 칸과 상태 타입** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **VersionState** (9 connections) — `src/domain/diagramKinds.ts`
- **restoreVersion()** (8 connections) — `src/server/versions.ts`
- **diagramVersions** (7 connections) — `src/db/schema.ts`
- **5.7 이력 [설계자 판단]** (5 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **getInfraVersion()** (5 connections) — `src/server/versions.ts`
- **listVersions()** (5 connections) — `src/server/versions.ts`
- **RestoreMessageOpts** (5 connections) — `src/server/versions.ts`
- **restoreVersionLocked()** (5 connections) — `src/server/versions.ts`
- **Task 2: 키 테이블과 버전 칸** (4 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **4. 도구** (4 connections) — `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- **VersionSource** (4 connections) — `src/db/schema.ts`
- **asInfra()** (4 connections) — `src/server/versions.ts`
- **CreateVersionOpts** (4 connections) — `src/server/versions.ts`
- **VersionStatus** (3 connections) — `src/db/schema.ts`
- **infoChangeText()** (3 connections) — `src/domain/infoCounts.ts`
- **5.4 그리기 (화면) [설계자 판단]** (2 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **5.5 코드 탭: 직접 고치기 [설계자 판단]** (2 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **WriteOpts** (2 connections) — `src/server/flows.ts`
- *... and 4 more nodes in this community*

## Relationships

- [ValidationError](ValidationError.md) (21 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (16 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [withDiagramLock](withDiagramLock.md) (8 shared connections)
- [domain/types.ts](domain-types.ts.md) (8 shared connections)
- [read.ts](read.ts.md) (6 shared connections)
- [runs.ts](runs.ts.md) (6 shared connections)
- [TextDiagramWorkspace.tsx](TextDiagramWorkspace.tsx.md) (6 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)
- [useFlows](useFlows.md) (4 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/db/client.ts`
- `src/db/schema.ts`
- `src/domain/diagramKinds.ts`
- `src/domain/infoCounts.ts`
- `src/server/flows.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 138 (79%)
- INFERRED: 36 (21%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*