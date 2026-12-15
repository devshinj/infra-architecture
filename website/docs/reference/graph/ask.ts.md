---
title: "ask.ts"
sidebar_position: 65
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 23 nodes · cohesion 0.12

## Key Concepts

- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- **MissingItem** (6 connections) — `src/domain/missing.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **.emit()** (5 connections) — `src/server/chat/ask.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **MCP 그리기를 앱 대화와 맞추기 — 설계** (4 connections) — `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- **isAssumptionChangeMessage()** (3 connections) — `src/domain/assumptions.ts`
- **hasNode()** (3 connections) — `src/server/chat/ask.ts`
- **AI_UNAVAILABLE_MESSAGE** (3 connections) — `src/server/chat/pipeline.ts`
- **HISTORY_FETCH** (3 connections) — `src/server/chat/pipeline.ts`
- **사용자가 정한 것 (바꾸지 않는다)** (2 connections) — `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- **AskArgs** (2 connections) — `src/server/chat/ask.ts`
- **labelOf()** (2 connections) — `src/server/chat/ask.ts`
- **INTENT_MIN_CONFIDENCE** (2 connections) — `src/server/llm/clef.ts`
- **2026-11-12-mcp-parity-design.md** (1 connections) — `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- **배경** (1 connections) — `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- **범위 밖** (1 connections) — `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- **HANDOFF_REPLY** (1 connections) — `src/server/chat/ask.ts`
- **src_server_chat_pipeline_guardemit** (1 connections)

## Relationships

- [ValidationError](ValidationError.md) (13 shared connections)
- [textTurn.ts](textTurn.ts.md) (13 shared connections)
- [pipeline.ts](pipeline.ts.md) (12 shared connections)
- [runChatTurn](runChatTurn.md) (12 shared connections)
- [chat/route.ts](chat-route.ts.md) (11 shared connections)
- [turnShell.ts](turnShell.ts.md) (10 shared connections)
- [domain/types.ts](domain-types.ts.md) (8 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (7 shared connections)
- [prompt.ts](prompt.ts.md) (5 shared connections)
- [sessions.ts](sessions.ts.md) (4 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)
- [domain/assumptions.ts](domain-assumptions.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-12-mcp-parity-design.md`
- `src/domain/assumptions.ts`
- `src/domain/missing.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/glossary.ts`
- `src/server/llm/clef.ts`

## Audit Trail

- EXTRACTED: 142 (94%)
- INFERRED: 9 (6%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*