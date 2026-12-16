---
title: "pipeline.ts"
sidebar_position: 9
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 60 nodes · cohesion 0.06

## Key Concepts

- **pipeline.ts** (140 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (61 connections) — `src/server/chat/pipeline.ts`
- **clarify.ts** (31 connections) — `src/domain/clarify.ts`
- **createJsonlParser()** (15 connections) — `src/server/llm/jsonl.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **jsonl.ts** (11 connections) — `src/server/llm/jsonl.ts`
- **createThinkStripper()** (11 connections) — `src/server/llm/think.ts`
- **FlowCommand** (7 connections) — `src/domain/commands.ts`
- **ChatSessionTarget** (7 connections) — `src/server/chat/turnShell.ts`
- **detectForks()** (6 connections) — `src/domain/clarify.ts`
- **MissingItem** (6 connections) — `src/domain/missing.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **think.ts** (6 connections) — `src/server/llm/think.ts`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **Task 6: AI 흐름 제안(처음 그린 뒤 자동 + 버튼)** (4 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **Task 5: 그리기 전에 물을 것·첫 그리기 흐름·가정 key 안내** (4 connections) — `docs/superpowers/plans/2026-11-12-mcp-parity.md`
- **choicesOf()** (4 connections) — `src/domain/clarify.ts`
- **clarifyGuideLines()** (4 connections) — `src/domain/clarify.ts`
- **Fork** (4 connections) — `src/domain/clarify.ts`
- **validChoices()** (4 connections) — `src/domain/clarify.ts`
- **parseMentions()** (4 connections) — `src/server/chat/prompt.ts`
- **노드 참조 (@WAS#1 칩)** (3 connections) — `docs/superpowers/specs/2026-10-29-infra-architecture-visualizer-design.md`
- **4. 중복 연결** (3 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- *... and 35 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (34 shared connections)
- [ValidationError](ValidationError.md) (18 shared connections)
- [domain/types.ts](domain-types.ts.md) (16 shared connections)
- [applyCommand](applyCommand.md) (15 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (14 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (13 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (12 shared connections)
- [chat/route.ts](chat-route.ts.md) (12 shared connections)
- [start.ts](start.ts.md) (11 shared connections)
- [read.ts](read.ts.md) (10 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (7 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-12-mcp-parity.md`
- `docs/superpowers/specs/2026-10-29-infra-architecture-visualizer-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/domain/assumptions.ts`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/missing.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/chat/turnShell.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/jsonl.ts`
- `src/server/llm/think.ts`

## Audit Trail

- EXTRACTED: 320 (94%)
- INFERRED: 20 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*