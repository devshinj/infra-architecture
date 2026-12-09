---
title: "Task 2: 서버 점검 — Clef 판정과 Qwen 문구"
sidebar_position: 71
---
# Task 2: 서버 점검 — Clef 판정과 Qwen 문구

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 18 nodes · cohesion 0.13

## Key Concepts

- **Task 2: 서버 점검 — Clef 판정과 Qwen 문구** (10 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **파일 구조** (8 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **noulProbability()** (8 connections) — `src/server/llm/clef.ts`
- **guide/judge.ts** (7 connections) — `src/server/guide/judge.ts`
- **askClef()** (7 connections) — `src/server/guide/judge.ts`
- **.decide()** (6 connections) — `src/server/llm/clef.ts`
- **InfraSketch 3B단계: 경고·구성 패턴 구현 계획** (5 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 3: 대화 차례에 점검 단계 넣기** (4 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **buildWarningMessages()** (4 connections) — `src/server/chat/prompt.ts`
- **Task 6: smoke 와 가짜 AI 서버** (3 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Global Constraints** (2 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **2026-10-30-infrasketch-phase3b-warnings.md** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **3C 로 넘기는 것** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Review Focus** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 1: 경고 규칙과 구성 패턴(도메인)** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **Task 7: E2E — 경고 흐름** (1 connections) — `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- **GUIDE_CLEF_CAP_MS** (1 connections) — `src/server/guide/judge.ts`
- **QUESTIONS** (1 connections) — `src/server/guide/judge.ts`

## Relationships

- [chat/warnings.ts](chat-warnings.ts.md) (5 shared connections)
- [failReason](failReason.md) (3 shared connections)
- [turn.ts](turn.ts.md) (3 shared connections)
- [pipeline.ts](pipeline.ts.md) (3 shared connections)
- [domain/warnings.ts](domain-warnings.ts.md) (2 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (2 shared connections)
- [ClefClient](ClefClient.md) (2 shared connections)
- [clef.ts](clef.ts.md) (2 shared connections)
- [applyCommand](applyCommand.md) (1 shared connections)
- [useChatTurn.ts](useChatTurn.ts.md) (1 shared connections)
- [createJsonlParser](createJsonlParser.md) (1 shared connections)
- [domain/explain.ts](domain-explain.ts.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-10-30-infrasketch-phase3b-warnings.md`
- `src/server/chat/prompt.ts`
- `src/server/guide/judge.ts`
- `src/server/llm/clef.ts`

## Audit Trail

- EXTRACTED: 29 (57%)
- INFERRED: 22 (43%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*