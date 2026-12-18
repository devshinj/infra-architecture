---
title: "pipeline.ts"
sidebar_position: 23
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 50 nodes · cohesion 0.09

## Key Concepts

- **pipeline.ts** (141 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (62 connections) — `src/server/chat/pipeline.ts`
- **lockedTextTurn()** (30 connections) — `src/server/chat/textTurn.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **listMessages()** (16 connections) — `src/server/chat/messages.ts`
- **createJsonlParser()** (15 connections) — `src/server/llm/jsonl.ts`
- **endStatus()** (14 connections) — `src/server/chat/turnLog.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- **jsonl.ts** (11 connections) — `src/server/llm/jsonl.ts`
- **createThinkStripper()** (11 connections) — `src/server/llm/think.ts`
- **lockLatestNumber()** (11 connections) — `src/server/versions.ts`
- **streamFailure()** (9 connections) — `src/server/chat/pipeline.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **detectForks()** (6 connections) — `src/domain/clarify.ts`
- **splitFlowSteps()** (6 connections) — `src/domain/linkGuess.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **guideLogFields()** (6 connections) — `src/server/chat/turnLog.ts`
- **think.ts** (6 connections) — `src/server/llm/think.ts`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **.time()** (5 connections) — `src/server/chat/turnLog.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **choicesOf()** (4 connections) — `src/domain/clarify.ts`
- **validChoices()** (4 connections) — `src/domain/clarify.ts`
- *... and 25 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (45 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (31 shared connections)
- [turn.ts](turn.ts.md) (23 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (17 shared connections)
- [DiagramState](DiagramState.md) (13 shared connections)
- [clarify.ts](clarify.ts.md) (12 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (12 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (12 shared connections)
- [domain/types.ts](domain-types.ts.md) (8 shared connections)
- [turnLog.ts](turnLog.ts.md) (8 shared connections)
- [prompt.ts](prompt.ts.md) (8 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (7 shared connections)

## Source Files

- `src/domain/assumptions.ts`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/linkGuess.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/chat/textTurn.ts`
- `src/server/chat/turnLog.ts`
- `src/server/glossary.ts`
- `src/server/llm/clef.ts`
- `src/server/llm/jsonl.ts`
- `src/server/llm/think.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 343 (90%)
- INFERRED: 38 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*