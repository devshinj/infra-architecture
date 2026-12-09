---
title: "layout.ts"
sidebar_position: 6
---
# layout.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 68 nodes · cohesion 0.05

## Key Concepts

- **layout.ts** (88 connections) — `src/canvas/layout.ts`
- **layoutDiagram()** (38 connections) — `src/canvas/layout.ts`
- **textWidth()** (17 connections) — `src/canvas/text.ts`
- **runElk()** (13 connections) — `src/canvas/layout.ts`
- **text.ts** (13 connections) — `src/canvas/text.ts`
- **elbowRoute()** (10 connections) — `src/canvas/elbow.ts`
- **useDiagramView()** (9 connections) — `src/canvas/useDiagramView.ts`
- **구현 기록 (2026-12-07)** (7 connections) — `docs/superpowers/specs/2026-12-02-layout-direction-design.md`
- **countCrossings()** (6 connections) — `src/canvas/geometry.ts`
- **crossings()** (6 connections) — `src/canvas/layout.ts`
- **openGap()** (6 connections) — `src/canvas/layout.ts`
- **elbow.ts** (5 connections) — `src/canvas/elbow.ts`
- **collapsedGroupWidth()** (5 connections) — `src/canvas/layout.ts`
- **truncate()** (5 connections) — `src/canvas/text.ts`
- **Task 5: 모든 선 16px 간격과 교차** (4 connections) — `docs/superpowers/plans/2026-11-16-edge-routing-readability.md`
- **왜 하는가** (4 connections) — `docs/superpowers/specs/2026-11-16-edge-routing-readability-design.md`
- **설계에 없던 것으로 구현하며 정한 것** (4 connections) — `docs/superpowers/specs/2026-12-02-layout-direction-design.md`
- **azChipWidth()** (4 connections) — `src/canvas/layout.ts`
- **nodeWidth()** (4 connections) — `src/canvas/layout.ts`
- **numberedClasses()** (4 connections) — `src/canvas/layout.ts`
- **charWidth()** (4 connections) — `src/canvas/text.ts`
- **ratio()** (4 connections) — `src/canvas/text.ts`
- **Task 6: 영역 이름 크기 보정과 접힌 상자 폭** (3 connections) — `docs/superpowers/plans/2026-11-04-layout-harmony-stage1.md`
- **ELK 방식** (3 connections) — `docs/superpowers/specs/2026-12-02-layout-direction-design.md`
- **tagDetail()** (3 connections) — `src/canvas/EdgeLayer.tsx`
- *... and 43 more nodes in this community*

## Relationships

- [layoutMetrics.ts](layoutMetrics.ts.md) (32 shared connections)
- [layoutRequest.ts](layoutRequest.ts.md) (17 shared connections)
- [Canvas.tsx](Canvas.tsx.md) (13 shared connections)
- [edgeLabels.ts](edgeLabels.ts.md) (12 shared connections)
- [useCamera.ts](useCamera.ts.md) (9 shared connections)
- [catalog.ts](catalog.ts.md) (8 shared connections)
- [EdgeLayer.tsx](EdgeLayer.tsx.md) (6 shared connections)
- [exportImage.ts](exportImage.ts.md) (5 shared connections)
- [InfraSketch 설계 문서](InfraSketch_설계_문서.md) (2 shared connections)
- [연결선 경로와 가독성 — 줄기 펼치기·겹치지 않는 이름·선 간격](연결선_경로와_가독성_—_줄기_펼치기·겹치지_않는_이름·선_간격.md) (1 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (1 shared connections)
- [getOwnedDiagram](getOwnedDiagram.md) (1 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-04-layout-harmony-stage1.md`
- `docs/superpowers/plans/2026-11-16-edge-routing-readability.md`
- `docs/superpowers/specs/2026-11-16-edge-routing-readability-design.md`
- `docs/superpowers/specs/2026-12-02-layout-direction-design.md`
- `src/canvas/EdgeLayer.tsx`
- `src/canvas/elbow.ts`
- `src/canvas/geometry.ts`
- `src/canvas/layout.ts`
- `src/canvas/text.ts`
- `src/canvas/useDiagramView.ts`

## Audit Trail

- EXTRACTED: 194 (87%)
- INFERRED: 30 (13%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*