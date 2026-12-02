---
title: "deps.ts"
sidebar_position: 75
---
# deps.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 21 nodes · cohesion 0.13

## Key Concepts

- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **qwen.ts** (13 connections) — `src/server/llm/qwen.ts`
- **ClefClient** (11 connections) — `src/server/llm/clef.ts`
- **QwenClient** (9 connections) — `src/server/llm/qwen.ts`
- **createQwenClient()** (6 connections) — `src/server/llm/qwen.ts`
- **ChatDeps** (5 connections) — `src/server/chat/pipeline.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **ChatMessage** (4 connections) — `src/server/llm/qwen.ts`
- **ExplainDeps** (3 connections) — `src/server/explain.ts`
- **resolveDeps()** (3 connections) — `src/server/explain.ts`
- **resolveDeps()** (3 connections) — `src/server/flowSuggest.ts`
- **GuideTurnDeps** (3 connections) — `src/server/guide/turn.ts`
- **abortError()** (3 connections) — `src/server/llm/qwen.ts`
- **attempt()** (3 connections) — `src/server/llm/qwen.ts`
- **setChatDepsForTest()** (2 connections) — `src/server/chat/deps.ts`
- **FlowSuggestDeps** (2 connections) — `src/server/flowSuggest.ts`
- **isRetryable()** (2 connections) — `src/server/llm/qwen.ts`
- **ref_openai** (1 connections)
- **.classifyIntent()** (1 connections) — `src/server/llm/clef.ts`
- **RETRY_DELAYS** (1 connections) — `src/server/llm/qwen.ts`

## Relationships

- [chat/warnings.ts](chat-warnings.ts.md) (9 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (9 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (8 shared connections)
- [ask/route.ts](ask-route.ts.md) (6 shared connections)
- [pipeline.ts](pipeline.ts.md) (5 shared connections)
- [auth](auth.md) (3 shared connections)
- [turn.ts](turn.ts.md) (3 shared connections)
- [prompt.ts](prompt.ts.md) (2 shared connections)
- [3C-1 계획 작업 목록](3C-1_계획_작업_목록.md) (1 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (1 shared connections)
- [runChatTurn](runChatTurn.md) (1 shared connections)
- [guides/types.ts](guides-types.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `src/server/chat/deps.ts`
- `src/server/chat/pipeline.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/guide/turn.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 75 (96%)
- INFERRED: 3 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*