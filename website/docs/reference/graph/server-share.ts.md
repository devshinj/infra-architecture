---
title: "server/share.ts"
sidebar_position: 13
---
# server/share.ts

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> 58 nodes · cohesion 0.07

## Key Concepts

- **server/share.ts** (65 connections) — `src/server/share.ts`
- **NotFoundError** (61 connections) — `src/server/projects.ts`
- **domain/share.ts** (28 connections) — `src/domain/share.ts`
- **share/[token]/page.tsx** (23 connections) — `src/app/(app)/share/[token]/page.tsx`
- **mcpKeys.ts** (20 connections) — `src/server/mcpKeys.ts`
- **receiveShareLink()** (15 connections) — `src/server/share.ts`
- **share/[token]/actions.ts** (13 connections) — `src/app/(app)/share/[token]/actions.ts`
- **createShareLink()** (13 connections) — `src/server/share.ts`
- **assertUuid()** (12 connections) — `src/server/projects.ts`
- **SharePage()** (11 connections) — `src/app/(app)/share/[token]/page.tsx`
- **Task 1: 공유 받기 실패 안내, 미리보기 형식 검사, 받은 구성도 이름 비교** (9 connections) — `docs/superpowers/plans/2026-12-18-deferred-polish.md`
- **listProjects()** (9 connections) — `src/server/projects.ts`
- **Review Focus** (8 connections) — `docs/superpowers/plans/2026-12-16-share-links.md`
- **deleteMcpKey()** (8 connections) — `src/server/mcpKeys.ts`
- **verifyMcpKey()** (8 connections) — `src/server/mcpKeys.ts`
- **createMcpKey()** (7 connections) — `src/server/mcpKeys.ts`
- **findUsableLink()** (7 connections) — `src/server/share.ts`
- **listShareLinks()** (7 connections) — `src/server/share.ts`
- **revokeShareLink()** (7 connections) — `src/server/share.ts`
- **receiveText.ts** (7 connections) — `src/ui/share/receiveText.ts`
- **deleteMcpKeyAction()** (6 connections) — `src/app/(app)/actions.ts`
- **receiveShareAction()** (6 connections) — `src/app/(app)/share/[token]/actions.ts`
- **previewShareLink()** (6 connections) — `src/server/share.ts`
- **Task 5: DB와 서버 — 망 지식 테이블, 기본 제공 채우기, 읽기·고치기** (5 connections) — `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- **Task 5: 보내는 화면 — 공유 링크 대화상자** (5 connections) — `docs/superpowers/plans/2026-12-16-share-links.md`
- *... and 33 more nodes in this community*

## Relationships

- [projects.ts](projects.ts.md) (19 shared connections)
- [(app)/actions.ts](app-actions.ts.md) (16 shared connections)
- [versions.ts](versions.ts.md) (14 shared connections)
- [mcp/apply.ts](mcp-apply.ts.md) (13 shared connections)
- [DiagramState](DiagramState.md) (12 shared connections)
- [schema.ts](schema.ts.md) (12 shared connections)
- [runs.ts](runs.ts.md) (9 shared connections)
- [share-actions.ts](share-actions.ts.md) (9 shared connections)
- [redirectToLogin](redirectToLogin.md) (8 shared connections)
- [auth.ts](auth.ts.md) (8 shared connections)
- [users.ts](users.ts.md) (8 shared connections)
- [password.ts](password.ts.md) (7 shared connections)

## Source Files

- `docs/superpowers/plans/2026-11-06-network-knowledge-link-guess.md`
- `docs/superpowers/plans/2026-11-09-mcp-server.md`
- `docs/superpowers/plans/2026-12-16-share-links.md`
- `docs/superpowers/plans/2026-12-18-deferred-polish.md`
- `docs/superpowers/specs/2026-12-16-accounts-admin-design.md`
- `src/app/(app)/actions.ts`
- `src/app/(app)/share/[token]/actions.ts`
- `src/app/(app)/share/[token]/page.tsx`
- `src/domain/share.ts`
- `src/server/mcpKeys.ts`
- `src/server/projects.ts`
- `src/server/share.ts`
- `src/ui/flows/useFlows.ts`
- `src/ui/share/receiveText.ts`

## Audit Trail

- EXTRACTED: 289 (86%)
- INFERRED: 48 (14%)
- AMBIGUOUS: 0 (0%)

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*