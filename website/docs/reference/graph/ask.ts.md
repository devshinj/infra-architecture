---
title: "ask.ts"
sidebar_position: 3
---
# ask.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 107 nodes · cohesion 0.05

## Key Concepts

- **pipeline.ts** (140 connections) — `src/server/chat/pipeline.ts`
- **ask.ts** (73 connections) — `src/server/chat/ask.ts`
- **lockedTurn()** (61 connections) — `src/server/chat/pipeline.ts`
- **turnShell.ts** (33 connections) — `src/server/chat/turnShell.ts`
- **runAskTurn()** (23 connections) — `src/server/chat/ask.ts`
- **turnLog.ts** (22 connections) — `src/server/chat/turnLog.ts`
- **runTurnShell()** (22 connections) — `src/server/chat/turnShell.ts`
- **getNetworkKnowledge()** (22 connections) — `src/server/network.ts`
- **파일 지도** (19 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **askInSession()** (19 connections) — `src/server/chat/ask.ts`
- **Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기** (17 connections) — `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- **runChatTurn()** (17 connections) — `src/server/chat/pipeline.ts`
- **Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결** (16 connections) — `docs/superpowers/plans/2026-11-30-turn-observability.md`
- **listMessages()** (16 connections) — `src/server/chat/messages.ts`
- **turnLogs.ts** (16 connections) — `src/server/turnLogs.ts`
- **getSession()** (14 connections) — `src/server/chat/sessions.ts`
- **TurnRecorder** (14 connections) — `src/server/chat/turnLog.ts`
- **intent.ts** (13 connections) — `src/server/chat/intent.ts`
- **rewriteFlows()** (12 connections) — `src/server/flows.ts`
- **StaleVersionError** (12 connections) — `src/server/versions.ts`
- **Task 6: 대화 차례 — 프롬프트, 종류 검사, 망연계 추정 기록, 흐름 나누기, 경고 점검** (11 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **lockedAsk()** (11 connections) — `src/server/chat/ask.ts`
- **sessionPayload()** (11 connections) — `src/server/chat/events.ts`
- **sessionTurn()** (11 connections) — `src/server/chat/turnShell.ts`
- **matchUserTerms()** (11 connections) — `src/server/glossary.ts`
- *... and 82 more nodes in this community*

## Relationships

- [DiagramState](DiagramState.md) (40 shared connections)
- [start.ts](start.ts.md) (38 shared connections)
- [chat/textTurn.ts](chat-textTurn.ts.md) (23 shared connections)
- [파일 구조](파일_구조.md) (22 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (22 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (21 shared connections)
- [chat/route.ts](chat-route.ts.md) (21 shared connections)
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) (20 shared connections)
- [prompt.ts](prompt.ts.md) (14 shared connections)
- [versions.ts](versions.ts.md) (13 shared connections)
- [failReason](failReason.md) (12 shared connections)
- [NetworkKnowledgePage.tsx](NetworkKnowledgePage.tsx.md) (12 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-01-infrasketch-phase3c2-ask-node.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-30-turn-observability.md`
- `docs/superpowers/plans/2026-12-10-diagram-kinds-stage1.md`
- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md`
- `src/db/schema.ts`
- `src/domain/assumptions.ts`
- `src/domain/clarify.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/linkGuess.ts`
- `src/server/chat/ask.ts`
- `src/server/chat/events.ts`
- `src/server/chat/intent.ts`
- `src/server/chat/messages.ts`
- `src/server/chat/pipeline.ts`
- `src/server/chat/prompt.ts`
- `src/server/chat/sessions.ts`
- `src/server/chat/skips.ts`

## Audit Trail

- EXTRACTED: 569 (81%)
- INFERRED: 131 (19%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*