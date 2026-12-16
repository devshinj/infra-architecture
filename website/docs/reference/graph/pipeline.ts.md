---
title: "pipeline.ts"
sidebar_position: 15
---
# pipeline.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 48 nodes · cohesion 0.08

## Key Concepts

- **pipeline.ts** (140 connections) — `src/server/chat/pipeline.ts`
- **lockedTurn()** (61 connections) — `src/server/chat/pipeline.ts`
- **guides/apply.ts** (22 connections) — `src/domain/guides/apply.ts`
- **isFlowCommand()** (15 connections) — `src/domain/commands.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **Task 2: 단계 적용(순수 함수)과 대본 검사 틀** (11 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- **isStructural()** (10 connections) — `src/domain/commands.ts`
- **toFlowOp()** (10 connections) — `src/domain/commands.ts`
- **checkCommands()** (9 connections) — `src/server/mcp/apply.ts`
- **Global Constraints** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **applyGuideStep()** (7 connections) — `src/domain/guides/apply.ts`
- **Task 5: 대화 차례의 흐름 명령** (6 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **detectForks()** (6 connections) — `src/domain/clarify.ts`
- **warningDelta()** (6 connections) — `src/domain/warnings.ts`
- **resolveIntent()** (6 connections) — `src/server/chat/intent.ts`
- **confirmEnvironment()** (5 connections) — `src/domain/guides/apply.ts`
- **skips.ts** (5 connections) — `src/server/chat/skips.ts`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **Intent** (5 connections) — `src/server/llm/clef.ts`
- **choicesOf()** (4 connections) — `src/domain/clarify.ts`
- **validChoices()** (4 connections) — `src/domain/clarify.ts`
- **keepStepText()** (4 connections) — `src/domain/flows.ts`
- **buildGuideState()** (4 connections) — `src/domain/guides/apply.ts`
- *... and 23 more nodes in this community*

## Relationships

- [ask.ts](ask.ts.md) (35 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (22 shared connections)
- [turn.ts](turn.ts.md) (20 shared connections)
- [ValidationError](ValidationError.md) (13 shared connections)
- [applyCommand](applyCommand.md) (12 shared connections)
- [clarify.ts](clarify.ts.md) (11 shared connections)
- [commands.ts](commands.ts.md) (10 shared connections)
- [prompt.ts](prompt.ts.md) (8 shared connections)
- [DiagramState](DiagramState.md) (8 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (8 shared connections)
- [display.ts](display.ts.md) (7 shared connections)
- [server/flows.ts](server-flows.ts.md) (7 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `src/domain/apply.ts`
- `src/domain/assumptions.ts`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/guides/apply.ts`
- `src/domain/warnings.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/skips.ts`
- `src/server/glossary.ts`
- `src/server/llm/clef.ts`
- `src/server/mcp/apply.ts`

## Audit Trail

- EXTRACTED: 315 (89%)
- INFERRED: 40 (11%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*