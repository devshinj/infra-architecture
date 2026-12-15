---
title: "chat/route.ts"
sidebar_position: 34
---
# chat/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 41 nodes · cohesion 0.08

## Key Concepts

- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **qwen.ts** (15 connections) — `src/server/llm/qwen.ts`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **ref_zod** (10 connections)
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (7 connections) — `src/server/chat/stream.ts`
- **5.6 대화: AI 가 그리고 고치기 [설계자 판단]** (6 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **ChatMessage** (6 connections) — `src/server/llm/qwen.ts`
- **createQwenClient()** (6 connections) — `src/server/llm/qwen.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **message.ts** (4 connections) — `src/domain/message.ts`
- **MESSAGE_MAX** (4 connections) — `src/domain/message.ts`
- **NODE_GONE_MESSAGE** (4 connections) — `src/server/chat/events.ts`
- **src_server_chat_pipeline_busy_message** (4 connections)
- **한 차례의 흐름 (`src/server/guide/`)** (3 connections) — `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- **abortError()** (3 connections) — `src/server/llm/qwen.ts`
- **attempt()** (3 connections) — `src/server/llm/qwen.ts`
- **json()** (2 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **AskTurnResult** (2 connections) — `src/server/chat/ask.ts`
- **setChatDepsForTest()** (2 connections) — `src/server/chat/deps.ts`
- *... and 16 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (22 shared connections)
- [sessions.ts](sessions.ts.md) (14 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (13 shared connections)
- [pipeline.ts](pipeline.ts.md) (8 shared connections)
- [read.ts](read.ts.md) (8 shared connections)
- [ValidationError](ValidationError.md) (7 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (5 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (5 shared connections)
- [env.ts](env.ts.md) (4 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (4 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (3 shared connections)
- [ChatPanel.tsx](ChatPanel.tsx.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/domain/message.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/deps.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/stream.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 164 (90%)
- INFERRED: 18 (10%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*