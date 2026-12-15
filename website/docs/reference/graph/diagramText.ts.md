---
title: "diagramText.ts"
sidebar_position: 28
---
# diagramText.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 38 nodes · cohesion 0.11

## Key Concepts

- **diagramText.ts** (27 connections) — `src/server/diagramText.ts`
- **text/route.ts** (18 connections) — `src/app/api/diagrams/[id]/text/route.ts`
- **textPrompt.ts** (18 connections) — `src/server/chat/textPrompt.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **파일 구조** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **kindDef()** (16 connections) — `src/domain/diagramKinds.ts`
- **isTextState()** (15 connections) — `src/domain/diagramKinds.ts`
- **checkMessage()** (15 connections) — `src/domain/mermaidCheck.ts`
- **saveDiagramText()** (14 connections) — `src/server/diagramText.ts`
- **validateMermaid()** (12 connections) — `src/server/mermaid/validate.ts`
- **engineOf()** (10 connections) — `src/domain/diagramKinds.ts`
- **readDiagramText()** (8 connections) — `src/server/diagramText.ts`
- **getLatestText()** (8 connections) — `src/server/versions.ts`
- **Task 5: 글 저장(직접 수정)** (7 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **lineSummary()** (7 connections) — `src/domain/diagramKinds.ts`
- **rulesText()** (7 connections) — `src/server/mermaid/rules/index.ts`
- **Task 10: MCP** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **Task 1: 서버 문법 검사와 운영 빌드 확인** (6 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **buildTextMessages()** (6 connections) — `src/server/chat/textPrompt.ts`
- **systemText()** (6 connections) — `src/server/chat/textPrompt.ts`
- **retryMessage()** (5 connections) — `src/server/chat/textPrompt.ts`
- **buildKindGuide()** (5 connections) — `src/server/mcp/read.ts`
- **Task 14: E2E 와 모델 점검 스크립트** (4 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **PUT()** (4 connections) — `src/app/api/diagrams/[id]/text/route.ts`
- **MermaidCheckFail** (4 connections) — `src/domain/mermaidCheck.ts`
- *... and 13 more nodes in this community*

## Relationships

- [mermaidClient.ts](mermaidClient.ts.md) (21 shared connections)
- [textTurn.ts](textTurn.ts.md) (18 shared connections)
- [projects.ts](projects.ts.md) (16 shared connections)
- [ValidationError](ValidationError.md) (12 shared connections)
- [versions.ts](versions.ts.md) (9 shared connections)
- [pipeline.ts](pipeline.ts.md) (8 shared connections)
- [drawing/rules.ts](drawing-rules.ts.md) (6 shared connections)
- [server.ts](server.ts.md) (5 shared connections)
- [chat/route.ts](chat-route.ts.md) (4 shared connections)
- [TextDiagramWorkspace.tsx](TextDiagramWorkspace.tsx.md) (4 shared connections)
- [Sidebar.tsx](Sidebar.tsx.md) (3 shared connections)
- [rules/index.ts](rules-index.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `src/app/api/diagrams/[id]/text/route.ts`
- `src/domain/diagramKinds.ts`
- `src/domain/mermaidCheck.ts`
- `src/server/chat/textPrompt.ts`
- `src/server/diagramText.ts`
- `src/server/mcp/read.ts`
- `src/server/mermaid/rules/index.ts`
- `src/server/mermaid/validate.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 166 (79%)
- INFERRED: 43 (21%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*