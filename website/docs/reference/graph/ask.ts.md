---
title: "ask.ts"
sidebar_position: 4
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 79 nodes · cohesion 0.06

## Key Concepts

- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **chat/route.ts** (40 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **ask/route.ts** (33 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **turnShell.ts** (33 connections) — `src/server/chat/turnShell.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **ChatEvent** (23 connections) — `src/server/chat/events.ts`
- **runTurnShell()** (22 connections) — `src/server/chat/turnShell.ts`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (15 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **deps.ts** (14 connections) — `src/server/chat/deps.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **TurnRecorder** (14 connections) — `src/server/chat/turnLog.ts`
- **defaultChatDeps()** (13 connections) — `src/server/chat/deps.ts`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **sessionPayload()** (11 connections) — `src/server/chat/events.ts`
- **runTextTurn()** (11 connections) — `src/server/chat/textTurn.ts`
- **sessionTurn()** (11 connections) — `src/server/chat/turnShell.ts`
- **writeTurnLog()** (11 connections) — `src/server/turnLogs.ts`
- **ref_zod** (10 connections)
- **Task 2: 질문 차례(서버)** (9 connections) — `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- **Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)** (9 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **POST()** (9 connections) — `src/app/api/diagrams/[id]/chat/route.ts`
- **POST()** (8 connections) — `src/app/api/diagrams/[id]/ask/route.ts`
- **createSession()** (8 connections) — `src/server/chat/sessions.ts`
- **stream.ts** (8 connections) — `src/server/chat/stream.ts`
- *... and 54 more nodes in this community*

## Relationships

- [pipeline.ts](pipeline.ts.md) (45 shared connections)
- [DiagramState](DiagramState.md) (30 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (30 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (21 shared connections)
- [turn.ts](turn.ts.md) (19 shared connections)
- [turnLog.ts](turnLog.ts.md) (16 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (10 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (9 shared connections)
- [flowSuggest.ts](flowSuggest.ts.md) (9 shared connections)
- [파일 구조](파일_구조.md) (9 shared connections)
- [server/share.ts](server-share.ts.md) (7 shared connections)
- [prompt.ts](prompt.ts.md) (6 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3c1-explanations-glossary.md`
- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-19-learning-mode-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/app/api/diagrams/[id]/ask/route.ts`
- `src/app/api/diagrams/[id]/chat/route.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/deps.ts`
- `src/server/chat/events.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/stream.ts`
- `src/server/chat/textTurn.ts`
- `src/server/chat/turnLog.ts`
- `src/server/chat/turnShell.ts`
- `src/server/chat/userTurns.ts`
- `src/server/turnLogs.ts`

## Audit Trail

- EXTRACTED: 362 (81%)
- INFERRED: 84 (19%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*