---
title: "chat/textTurn.ts"
sidebar_position: 8
---
# chat/textTurn.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 62 nodes · cohesion 0.07

## Key Concepts

- **chat/textTurn.ts** (74 connections) — `src/server/chat/textTurn.ts`
- **diagramText.ts** (30 connections) — `src/server/diagramText.ts`
- **lockedTextTurn()** (29 connections) — `src/server/chat/textTurn.ts`
- **textPrompt.ts** (22 connections) — `src/server/chat/textPrompt.ts`
- **kindDef()** (21 connections) — `src/domain/diagramKinds.ts`
- **text/route.ts** (18 connections) — `src/app/api/diagrams/[id]/text/route.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **파일 구조** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **validateMermaid()** (17 connections) — `src/server/mermaid/validate.ts`
- **saveDiagramText()** (16 connections) — `src/server/diagramText.ts`
- **isTextState()** (15 connections) — `src/domain/diagramKinds.ts`
- **checkMessage()** (15 connections) — `src/domain/mermaidCheck.ts`
- **getLatestState()** (12 connections) — `src/server/versions.ts`
- **StaleVersionError** (12 connections) — `src/server/versions.ts`
- **lockLatestNumber()** (11 connections) — `src/server/versions.ts`
- **createFenceSplitter()** (8 connections) — `src/server/chat/fence.ts`
- **readDiagramText()** (8 connections) — `src/server/diagramText.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **rulesText()** (7 connections) — `src/server/mermaid/rules/index.ts`
- **Task 10: MCP** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **Task 1: 서버 문법 검사와 운영 빌드 확인** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- *... and 37 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (26 shared connections)
- [mermaidClient.ts](mermaidClient.ts.md) (26 shared connections)
- [chat/route.ts](chat-route.ts.md) (16 shared connections)
- [versions.ts](versions.ts.md) (16 shared connections)
- [read.ts](read.ts.md) (14 shared connections)
- [runs.ts](runs.ts.md) (14 shared connections)
- [pipeline.ts](pipeline.ts.md) (13 shared connections)
- [ValidationError](ValidationError.md) (12 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [withDiagramLock](withDiagramLock.md) (6 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (6 shared connections)
- [projects.ts](projects.ts.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/app/api/diagrams/[id]/text/route.ts`
- `src/domain/diagramKinds.ts`
- `src/domain/mermaidCheck.ts`
- `src/server/chat/fence.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/chat/textTurn.ts`
- `src/server/diagramText.ts`
- `src/server/mermaid/rules/index.ts`
- `src/server/mermaid/validate.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 289 (83%)
- INFERRED: 61 (17%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*