---
title: "flowSuggest.ts"
sidebar_position: 16
---
# flowSuggest.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 54 nodes · cohesion 0.06

## Key Concepts

- **flowSuggest.ts** (61 connections) — `src/server/flowSuggest.ts`
- **logGaveUp()** (19 connections) — `src/server/llm/failReason.ts`
- **suggestFlows()** (18 connections) — `src/server/flowSuggest.ts`
- **normalize.ts** (17 connections) — `src/server/chat/normalize.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **userTurns.ts** (12 connections) — `src/server/chat/userTurns.ts`
- **normalizeAiCommand()** (9 connections) — `src/server/chat/normalize.ts`
- **FlowSuggestRepo** (9 connections) — `src/server/flowSuggest.ts`
- **failReason.ts** (9 connections) — `src/server/llm/failReason.ts`
- **pickFlows()** (8 connections) — `src/server/flowSuggest.ts`
- **Global Constraints** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **withBackgroundSlot()** (7 connections) — `src/server/chat/userTurns.ts`
- **.streamCompletion()** (7 connections) — `src/server/llm/qwen.ts`
- **Global Constraints** (5 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **FLOW_LIMITS** (5 connections) — `src/domain/flows.ts`
- **complete()** (5 connections) — `src/server/explain.ts`
- **complete()** (5 connections) — `src/server/flowSuggest.ts`
- **.applyFlowOps()** (5 connections) — `src/server/flowSuggest.ts`
- **Claude Code 연동(MCP 서버) Implementation Plan** (4 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **BACKGROUND_WAIT_MS** (3 connections) — `src/server/chat/userTurns.ts`
- **runInSlot()** (3 connections) — `src/server/chat/userTurns.ts`
- **.getLatestState()** (3 connections) — `src/server/flowSuggest.ts`
- **.isLearning()** (3 connections) — `src/server/flowSuggest.ts`
- **.listFlows()** (3 connections) — `src/server/flowSuggest.ts`
- **resolveDeps()** (3 connections) — `src/server/flowSuggest.ts`
- *... and 29 more nodes in this community*

## Relationships

- [chat/warnings.ts](chat-warnings.ts.md) (17 shared connections)
- [pipeline.ts](pipeline.ts.md) (12 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (9 shared connections)
- [ask.ts](ask.ts.md) (9 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (9 shared connections)
- [DiagramState](DiagramState.md) (6 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (6 shared connections)
- [schema.ts](schema.ts.md) (6 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (6 shared connections)
- [domain/types.ts](domain-types.ts.md) (5 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (5 shared connections)
- [prompt.ts](prompt.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/specs/2026-11-27-resource-limits-design.md`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/server/chat/normalize.ts`
- `src/server/chat/userTurns.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/failReason.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 168 (84%)
- INFERRED: 31 (16%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*