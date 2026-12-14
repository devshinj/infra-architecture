---
title: "pipeline.ts"
sidebar_position: 15
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 49 nodes · cohesion 0.08

## Key Concepts

- **pipeline.ts** (140 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (61 connections) — `src/server/chat/pipeline.ts`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- **StaleVersionError** (11 connections) — `src/server/versions.ts`
- **endStatus()** (10 connections) — `src/server/chat/turnLog.ts`
- **Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **streamFailure()** (9 connections) — `src/server/chat/pipeline.ts`
- **turnSignals()** (8 connections) — `src/server/chat/pipeline.ts`
- **lockLatestNumber()** (8 connections) — `src/server/versions.ts`
- **세부** (7 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **ChatSessionTarget** (7 connections) — `src/server/chat/turnShell.ts`
- **Task 6: 노드 질문 차례 기록** (6 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **5·6. 차례 저장을 한 번에, 최신 확인** (6 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **5.6 대화: AI 가 그리고 고치기 [설계자 판단]** (6 connections) — `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **.set()** (6 connections) — `src/server/chat/turnLog.ts`
- **ChatTurnResult** (6 connections) — `src/server/chat/turnShell.ts`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- *... and 24 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (39 shared connections)
- [textTurn.ts](textTurn.ts.md) (25 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (18 shared connections)
- [ValidationError](ValidationError.md) (17 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (16 shared connections)
- [sessions.ts](sessions.ts.md) (13 shared connections)
- [ask/route.ts](ask-route.ts.md) (9 shared connections)
- [clarify.ts](clarify.ts.md) (9 shared connections)
- [runChatTurn](runChatTurn.md) (8 shared connections)
- [turn.ts](turn.ts.md) (8 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (8 shared connections)
- [guides/apply.ts](guides-apply.ts.md) (8 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/domain/assumptions.ts`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/glossary.ts`
- `src/server/llm/clef.ts`
- `src/server/versions.ts`

## Audit Trail

- EXTRACTED: 297 (82%)
- INFERRED: 67 (18%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*