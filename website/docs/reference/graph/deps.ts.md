---
title: "deps.ts"
sidebar_position: 89
---
# deps.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 17 nodes · cohesion 0.19

## Key Concepts

- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **config.ts** (7 connections) — `src/server/llm/config.ts`
- **llmConfig** (7 connections) — `src/server/llm/config.ts`
- **llm/health.ts** (7 connections) — `src/server/llm/health.ts`
- **llm/health/route.ts** (6 connections) — `src/app/api/llm/health/route.ts`
- **checkLlmHealth()** (5 connections) — `src/server/llm/health.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **GET()** (3 connections) — `src/app/api/llm/health/route.ts`
- **parseEnv()** (3 connections) — `src/env.ts`
- **resolveDeps()** (3 connections) — `src/server/explain.ts`
- **resolveDeps()** (3 connections) — `src/server/flowSuggest.ts`
- **normalizeQwenBaseUrl()** (3 connections) — `src/server/llm/config.ts`
- **setChatDepsForTest()** (2 connections) — `src/server/chat/deps.ts`
- **probe()** (2 connections) — `src/server/llm/health.ts`
- **LlmHealth** (1 connections) — `src/server/llm/health.ts`
- **resetHealthCacheForTest()** (1 connections) — `src/server/llm/health.ts`

## Relationships

- [chat/route.ts](chat-route.ts.md) (6 shared connections)
- [qwen.ts](qwen.ts.md) (4 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (4 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (4 shared connections)
- [reset.ts](reset.ts.md) (3 shared connections)
- [clef.ts](clef.ts.md) (3 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (2 shared connections)
- [3C-1 계획 작업 목록](3C-1_계획_작업_목록.md) (1 shared connections)
- [NetworkKnowledgePage.tsx](NetworkKnowledgePage.tsx.md) (1 shared connections)
- [ref_react](ref_react.md) (1 shared connections)
- [auth.ts](auth.ts.md) (1 shared connections)
- [ask.ts](ask.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `src/app/api/llm/health/route.ts`
- `src/env.ts`
- `src/server/chat/deps.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/config.ts`
- `src/server/llm/health.ts`

## Audit Trail

- EXTRACTED: 55 (95%)
- INFERRED: 3 (5%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*