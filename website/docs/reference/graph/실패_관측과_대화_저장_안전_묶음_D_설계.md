---
title: "실패 관측과 대화 저장 안전 (묶음 D) 설계"
sidebar_position: 92
---
# 실패 관측과 대화 저장 안전 (묶음 D) 설계

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 15 nodes · cohesion 0.14

## Key Concepts

- **실패 관측과 대화 저장 안전 (묶음 D) 설계** (10 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **세부** (7 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **1. 차례 기록 (`turn_logs`)** (5 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **skipKey()** (5 connections) — `src/server/chat/skips.ts`
- **4. 중복 연결** (3 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **접근** (2 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **확인** (2 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **2026-11-30-turn-observability-design.md** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **7. 운영 로그 크기** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **목표** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **배포할 때 볼 것** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **빌더에게 남긴 것** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **사용자가 정한 것 (2026-11-30, "가")** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **왜** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- **하지 않는 것** (1 connections) — `docs/superpowers/specs/2026-11-30-turn-observability-design.md`

## Relationships

- [pipeline.ts](pipeline.ts.md) (4 shared connections)
- [chat/warnings.ts](chat-warnings.ts.md) (3 shared connections)
- [messenger-cloud.ts](messenger-cloud.ts.md) (1 shared connections)
- [ask.ts](ask.ts.md) (1 shared connections)
- [chat/route.ts](chat-route.ts.md) (1 shared connections)
- [applyCommand](applyCommand.md) (1 shared connections)
- [ValidationError](ValidationError.md) (1 shared connections)

## Source Files

- `docs/superpowers/specs/2026-11-30-turn-observability-design.md`
- `src/server/chat/skips.ts`

## Audit Trail

- EXTRACTED: 19 (70%)
- INFERRED: 8 (30%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*