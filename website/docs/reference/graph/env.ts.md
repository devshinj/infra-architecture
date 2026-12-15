---
title: "env.ts"
sidebar_position: 72
---
# env.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 18 nodes · cohesion 0.18

## Key Concepts

- **env.ts** (13 connections) — `src/env.ts`
- **env** (7 connections) — `src/env.ts`
- **config.ts** (7 connections) — `src/server/llm/config.ts`
- **llmConfig** (7 connections) — `src/server/llm/config.ts`
- **llm/health.ts** (7 connections) — `src/server/llm/health.ts`
- **llm/health/route.ts** (6 connections) — `src/app/api/llm/health/route.ts`
- **mailer.ts** (5 connections) — `src/server/auth/mailer.ts`
- **checkLlmHealth()** (5 connections) — `src/server/llm/health.ts`
- **GET()** (3 connections) — `src/app/api/llm/health/route.ts`
- **parseEnv()** (3 connections) — `src/env.ts`
- **normalizeQwenBaseUrl()** (3 connections) — `src/server/llm/config.ts`
- **Qwen URL 정규화** (2 connections) — `docs/superpowers/specs/2026-10-29-infra-architecture-visualizer-design.md`
- **probe()** (2 connections) — `src/server/llm/health.ts`
- **ref_nodemailer** (1 connections)
- **AUTH_SECRET_MIN** (1 connections) — `src/env.ts`
- **envSchema** (1 connections) — `src/env.ts`
- **LlmHealth** (1 connections) — `src/server/llm/health.ts`
- **resetHealthCacheForTest()** (1 connections) — `src/server/llm/health.ts`

## Relationships

- [reset.ts](reset.ts.md) (6 shared connections)
- [chat/route.ts](chat-route.ts.md) (4 shared connections)
- [sessions.ts](sessions.ts.md) (2 shared connections)
- [instrumentation-node.ts](instrumentation-node.ts.md) (2 shared connections)
- [ValidationError](ValidationError.md) (2 shared connections)
- [read.ts](read.ts.md) (2 shared connections)
- [InfraSketch 설계 문서](InfraSketch_설계_문서.md) (1 shared connections)
- [ResetPasswordForm.tsx](ResetPasswordForm.tsx.md) (1 shared connections)
- [auth.ts](auth.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-10-29-infra-architecture-visualizer-design.md`
- `src/app/api/llm/health/route.ts`
- `src/env.ts`
- `src/server/auth/mailer.ts`
- `src/server/llm/config.ts`
- `src/server/llm/health.ts`

## Audit Trail

- EXTRACTED: 48 (100%)
- INFERRED: 0 (0%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*