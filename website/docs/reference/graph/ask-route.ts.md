---
title: "ask/route.ts"
sidebar_position: 10
---
# ask/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 54 nodes · cohesion 0.06

## Key Concepts

- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **auth** (38 connections) — `src/auth.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **explain/route.ts** (18 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **ref_zod** (10 connections)
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- **streamTurn()** (7 connections) — `src/server/chat/stream.ts`
- **config.ts** (7 connections) — `src/server/llm/config.ts`
- **llmConfig** (7 connections) — `src/server/llm/config.ts`
- **llm/health.ts** (7 connections) — `src/server/llm/health.ts`
- **llm/health/route.ts** (6 connections) — `src/app/api/llm/health/route.ts`
- **userId()** (6 connections) — `src/app/(app)/actions.ts`
- **checkLlmHealth()** (5 connections) — `src/server/llm/health.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **GET()** (4 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **POST()** (4 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **message.ts** (4 connections) — `src/domain/message.ts`
- **MESSAGE_MAX** (4 connections) — `src/domain/message.ts`
- **NODE_GONE_MESSAGE** (4 connections) — `src/server/chat/events.ts`
- **failure()** (3 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **GET()** (3 connections) — `src/app/api/llm/health/route.ts`
- *... and 29 more nodes in this community*

## Relationships

- [sessions.ts](sessions.ts.md) (15 shared connections)
- [ask.ts](ask.ts.md) (14 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (10 shared connections)
- [pipeline.ts](pipeline.ts.md) (9 shared connections)
- [ValidationError](ValidationError.md) (8 shared connections)
- [DiagramState](DiagramState.md) (8 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (8 shared connections)
- [auth.ts](auth.ts.md) (5 shared connections)
- [textTurn.ts](textTurn.ts.md) (5 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (5 shared connections)
- [reset.ts](reset.ts.md) (4 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `docs/superpowers/specs/2026-10-29-infra-architecture-visualizer-design.md`
- `src/app/(app)/actions.ts`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/app/api/diagrams/[id]/explain/route.ts`
- `src/app/api/llm/health/route.ts`
- `src/auth.ts`
- `src/domain/message.ts`
- `src/env.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/deps.ts`
- `src/server/chat/events.ts`
- `src/server/chat/stream.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/config.ts`
- `src/server/llm/health.ts`

## Audit Trail

- EXTRACTED: 213 (96%)
- INFERRED: 8 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*