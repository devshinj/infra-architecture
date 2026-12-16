---
title: "chat/route.ts"
sidebar_position: 21
---
# chat/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 51 nodes · cohesion 0.06

## Key Concepts

- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **qwen.ts** (15 connections) — `src/server/llm/qwen.ts`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **isLearning()** (14 connections) — `src/server/guide/runs.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **runTextTurn()** (11 connections) — `src/server/chat/textTurn.ts`
- **QwenClient** (11 connections) — `src/server/llm/qwen.ts`
- **ref_zod** (10 connections)
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **구조** (8 connections) — `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (7 connections) — `src/server/chat/stream.ts`
- **5.6 대화: AI 가 그리고 고치기 [설계자 판단]** (6 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **ChatDeps** (6 connections) — `src/server/chat/pipeline.ts`
- **ChatMessage** (6 connections) — `src/server/llm/qwen.ts`
- **createQwenClient()** (6 connections) — `src/server/llm/qwen.ts`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **message.ts** (4 connections) — `src/domain/message.ts`
- **MESSAGE_MAX** (4 connections) — `src/domain/message.ts`
- **NODE_GONE_MESSAGE** (4 connections) — `src/server/chat/events.ts`
- **한 차례의 흐름 (`src/server/guide/`)** (3 connections) — `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- *... and 26 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (25 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (16 shared connections)
- [pipeline.ts](pipeline.ts.md) (12 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (9 shared connections)
- [ValidationError](ValidationError.md) (8 shared connections)
- [auth](auth.md) (8 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (8 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (7 shared connections)
- [read.ts](read.ts.md) (7 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (4 shared connections)
- [파일 구조](파일_구조.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/domain/guides/messenger-cloud.ts`
- `src/domain/message.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/deps.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/stream.ts`
- `src/server/chat/textTurn.ts`
- `src/server/guide/runs.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 201 (88%)
- INFERRED: 27 (12%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*