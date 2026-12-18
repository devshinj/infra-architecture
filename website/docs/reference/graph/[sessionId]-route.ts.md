---
title: "[sessionId]/route.ts"
sidebar_position: 11
---
# [sessionId]/route.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 67 nodes · cohesion 0.05

## Key Concepts

- **auth** (46 connections) — `src/auth.ts`
- **[sessionId]/route.ts** (34 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **sessions.ts** (32 connections) — `src/server/chat/sessions.ts`
- **explain/route.ts** (18 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **sessions/route.ts** (18 connections) — `src/app/api/diagrams/[id]/sessions/route.ts`
- **suggest/route.ts** (17 connections) — `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- **GET()** (8 connections) — `src/app/api/diagrams/[id]/sessions/route.ts`
- **guard()** (7 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **PATCH()** (7 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **config.ts** (7 connections) — `src/server/llm/config.ts`
- **llmConfig** (7 connections) — `src/server/llm/config.ts`
- **llm/health.ts** (7 connections) — `src/server/llm/health.ts`
- **DELETE()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **failed()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **GET()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **json()** (6 connections) — `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- **llm/health/route.ts** (6 connections) — `src/app/api/llm/health/route.ts`
- **asRow()** (6 connections) — `src/server/chat/sessions.ts`
- **listSessionPage()** (6 connections) — `src/server/chat/sessions.ts`
- **checkLlmHealth()** (5 connections) — `src/server/llm/health.ts`
- **GET()** (4 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **POST()** (4 connections) — `src/app/api/diagrams/[id]/explain/route.ts`
- **foldTitle()** (4 connections) — `src/server/chat/sessions.ts`
- **isDbTimestamp()** (4 connections) — `src/server/chat/sessions.ts`
- **parseCursor()** (4 connections) — `src/server/chat/sessions.ts`
- *... and 42 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (30 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (8 shared connections)
- [server/share.ts](server-share.ts.md) (6 shared connections)
- [DiagramState](DiagramState.md) (6 shared connections)
- [auth.ts](auth.ts.md) (6 shared connections)
- [schema.ts](schema.ts.md) (6 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (5 shared connections)
- [ref_react](ref_react.md) (5 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (5 shared connections)
- [lines.ts](lines.ts.md) (5 shared connections)
- [account.ts](account.ts.md) (5 shared connections)
- [projects.ts](projects.ts.md) (4 shared connections)

## Source Files

- `docs/superpowers/specs/2026-10-29-infra-architecture-visualizer-design.md`
- `src/app/api/diagrams/[id]/explain/route.ts`
- `src/app/api/diagrams/[id]/flows/suggest/route.ts`
- `src/app/api/diagrams/[id]/sessions/[sessionId]/route.ts`
- `src/app/api/diagrams/[id]/sessions/route.ts`
- `src/app/api/llm/health/route.ts`
- `src/auth.ts`
- `src/db/schema.ts`
- `src/env.ts`
- `src/server/chat/sessions.ts`
- `src/server/flowSuggest.ts`
- `src/server/flows.ts`
- `src/server/llm/config.ts`
- `src/server/llm/health.ts`

## Audit Trail

- EXTRACTED: 229 (99%)
- INFERRED: 3 (1%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*