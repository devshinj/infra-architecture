---
title: "applyCommand"
sidebar_position: 33
---
# applyCommand

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 43 nodes · cohesion 0.09

## Key Concepts

- **applyCommand()** (32 connections) — `src/domain/apply.ts`
- **domain/apply.ts** (30 connections) — `src/domain/apply.ts`
- **guides/apply.ts** (22 connections) — `src/domain/guides/apply.ts`
- **isFlowCommand()** (15 connections) — `src/domain/commands.ts`
- **parseCommand()** (13 connections) — `src/domain/commands.ts`
- **Task 2: 단계 적용(순수 함수)과 대본 검사 틀** (11 connections) — `docs/superpowers/plans/2026-11-19-learning-mode.md`
- **isStructural()** (10 connections) — `src/domain/commands.ts`
- **toFlowOp()** (10 connections) — `src/domain/commands.ts`
- **checkCommands()** (9 connections) — `src/server/mcp/apply.ts`
- **pickFlows()** (8 connections) — `src/server/flowSuggest.ts`
- **Global Constraints** (7 connections) — `docs/superpowers/plans/2026-11-09-mcp-server.md`
- **Claude Code 연동(MCP 서버) — 설계** (7 connections) — `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- **applyCommands()** (7 connections) — `src/domain/apply.ts`
- **freeEdgeId()** (7 connections) — `src/domain/apply.ts`
- **has()** (7 connections) — `src/domain/apply.ts`
- **pruneEmptyGroups()** (7 connections) — `src/domain/apply.ts`
- **applyGuideStep()** (7 connections) — `src/domain/guides/apply.ts`
- **Task 5: 대화 차례의 흐름 명령** (6 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **흐름 보기와 망 경계 표시 Implementation Plan** (5 connections) — `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- **confirmEnvironment()** (5 connections) — `src/domain/guides/apply.ts`
- **구조 변경은 applyCommand 로만** (4 connections) — `docs/superpowers/plans/2026-10-29-infrasketch-phase1-foundation-canvas.md`
- **idTaken()** (4 connections) — `src/domain/apply.ts`
- **removeGroups()** (4 connections) — `src/domain/apply.ts`
- **keepStepText()** (4 connections) — `src/domain/flows.ts`
- **buildGuideState()** (4 connections) — `src/domain/guides/apply.ts`
- *... and 18 more nodes in this community*

## Relationships

- [mcp/apply.ts](mcp-apply.ts.md) (17 shared connections)
- [pipeline.ts](pipeline.ts.md) (15 shared connections)
- [start.ts](start.ts.md) (10 shared connections)
- [domain/linkGuess.ts](domain-linkGuess.ts.md) (9 shared connections)
- [domain/types.ts](domain-types.ts.md) (8 shared connections)
- [edgeCoalesce.ts](edgeCoalesce.ts.md) (6 shared connections)
- [DiagramWorkspace.tsx](DiagramWorkspace.tsx.md) (6 shared connections)
- [ValidationError](ValidationError.md) (5 shared connections)
- [samples.ts](samples.ts.md) (5 shared connections)
- [Review Focus](Review_Focus.md) (4 shared connections)
- [authoring.ts](authoring.ts.md) (4 shared connections)
- [domain/explain.ts](domain-explain.ts.md) (3 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-29-infrasketch-phase1-foundation-canvas.md`
- `docs/superpowers/plans/2026-11-05-flows-and-network-boundaries.md`
- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-11-19-learning-mode.md`
- `docs/superpowers/specs/2026-11-06-mcp-server-design.md`
- `src/domain/apply.ts`
- `src/domain/commands.ts`
- `src/domain/flows.ts`
- `src/domain/guides/apply.ts`
- `src/server/flowSuggest.ts`
- `src/server/mcp/apply.ts`

## Audit Trail

- EXTRACTED: 157 (80%)
- INFERRED: 39 (20%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*