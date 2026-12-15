---
title: "qwen.ts"
sidebar_position: 59
---
# qwen.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 25 nodes · cohesion 0.13

## Key Concepts

- **qwen.ts** (15 connections) — `src/server/llm/qwen.ts`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **config.ts** (7 connections) — `src/server/llm/config.ts`
- **llmConfig** (7 connections) — `src/server/llm/config.ts`
- **llm/health.ts** (7 connections) — `src/server/llm/health.ts`
- **llm/health/route.ts** (6 connections) — `src/app/api/llm/health/route.ts`
- **ChatMessage** (6 connections) — `src/server/llm/qwen.ts`
- **createQwenClient()** (6 connections) — `src/server/llm/qwen.ts`
- **checkLlmHealth()** (5 connections) — `src/server/llm/health.ts`
- **Task 5: 설명 API** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- **GET()** (3 connections) — `src/app/api/llm/health/route.ts`
- **parseEnv()** (3 connections) — `src/env.ts`
- **resolveDeps()** (3 connections) — `src/server/explain.ts`
- **resolveDeps()** (3 connections) — `src/server/flowSuggest.ts`
- **normalizeQwenBaseUrl()** (3 connections) — `src/server/llm/config.ts`
- **abortError()** (3 connections) — `src/server/llm/qwen.ts`
- **attempt()** (3 connections) — `src/server/llm/qwen.ts`
- **setChatDepsForTest()** (2 connections) — `src/server/chat/deps.ts`
- **probe()** (2 connections) — `src/server/llm/health.ts`
- **isRetryable()** (2 connections) — `src/server/llm/qwen.ts`
- **ref_openai** (1 connections)
- **LlmHealth** (1 connections) — `src/server/llm/health.ts`
- **resetHealthCacheForTest()** (1 connections) — `src/server/llm/health.ts`
- **RETRY_DELAYS** (1 connections) — `src/server/llm/qwen.ts`

## Relationships

- [chat/route.ts](chat-route.ts.md) (6 shared connections)
- [설명 생성과 품질 검사](설명_생성과_품질_검사.md) (6 shared connections)
- [schema.ts](schema.ts.md) (5 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (4 shared connections)
- [env.ts](env.ts.md) (3 shared connections)
- [auth](auth.md) (2 shared connections)
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) (2 shared connections)
- [pipeline.ts](pipeline.ts.md) (2 shared connections)
- [InfraSketch 설계 문서](InfraSketch_설계_문서.md) (2 shared connections)
- [prompt.ts](prompt.ts.md) (2 shared connections)
- [diagramText.ts](diagramText.ts.md) (2 shared connections)
- [textTurn.ts](textTurn.ts.md) (2 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `src/app/api/llm/health/route.ts`
- `src/env.ts`
- `src/server/chat/deps.ts`
- `src/server/explain.ts`
- `src/server/flowSuggest.ts`
- `src/server/llm/config.ts`
- `src/server/llm/health.ts`
- `src/server/llm/qwen.ts`

## Audit Trail

- EXTRACTED: 79 (96%)
- INFERRED: 3 (4%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*