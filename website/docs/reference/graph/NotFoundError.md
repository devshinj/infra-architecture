---
title: "NotFoundError"
sidebar_position: 153
sidebar_label: "핵심 노드: NotFoundError"
---
# NotFoundError

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> God node · 52 connections · `src/server/projects.ts`

**Community:** [users.ts](users.ts.md)

## Connections by Relation

### calls
- getOwnedDiagram() `EXTRACTED`
- runAskTurn() `EXTRACTED`
- runTurnShell() `EXTRACTED`
- requireAdmin() `EXTRACTED`
- withOwnedFlow() `EXTRACTED`
- updateNetworkType() `EXTRACTED`
- assertUuid() `EXTRACTED`
- sendPasswordMail() `EXTRACTED`
- assertOwnedProject() `EXTRACTED`
- countNetworkTypeUsageAction() `EXTRACTED`
- deleteInvitedAccount() `EXTRACTED`
- deleteMcpKey() `EXTRACTED`
- updateTerm() `EXTRACTED`
- getOwnedType() `EXTRACTED`
- findTarget() `EXTRACTED`
- grantAdminByUsername() `EXTRACTED`
- deleteNetworkRule() `EXTRACTED`

### contains
- [projects.ts](projects.ts.md) `EXTRACTED`

### imports
- (app)/actions.ts `EXTRACTED`
- [ask.ts](ask.ts.md) `EXTRACTED`
- [users.ts](users.ts.md) `EXTRACTED`
- server/flows.ts `EXTRACTED`
- [server/network.ts](server-network.ts.md) `EXTRACTED`
- [glossary.ts](glossary.ts.md) `EXTRACTED`
- [chat/route.ts](chat-route.ts.md) `EXTRACTED`
- server.ts `EXTRACTED`
- admin/actions.ts `EXTRACTED`
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) `EXTRACTED`
- \[diagramId\]/page.tsx `EXTRACTED`
- ask/route.ts `EXTRACTED`
- turnShell.ts `EXTRACTED`
- turnLog.ts `EXTRACTED`
- mcpKeys.ts `EXTRACTED`
- explain/route.ts `EXTRACTED`
- sessions/route.ts `EXTRACTED`
- text/route.ts `EXTRACTED`
- [suggest/route.ts](suggest-route.ts.md) `EXTRACTED`
- flows/route.ts `EXTRACTED`
- *…and 2 more `imports` connection(s) not listed (lowest-degree first to go)*

### method
- .constructor() `EXTRACTED`

### references
- Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결 `INFERRED`
- Task 4: 방향 저장 `INFERRED`
- Task 4: 관리자 서버 모듈과 첫 관리자 명령 `INFERRED`
- 로그인·세션에 미치는 것 `INFERRED`
- Task 6: 읽기 서비스와 안내서 `INFERRED`
- Task 7: 관리자 화면 `INFERRED`
- Task 4: 서버 설명 생성 `INFERRED`
- Task 2: 용어 사전 시드와 서버 함수 `INFERRED`
- Task 5: DB와 서버 — 망 지식 테이블, 기본 제공 채우기, 읽기·고치기 `INFERRED`
- 작은 것 (1번 점검) `INFERRED`
- Task 3: 키 만들기·확인 `INFERRED`

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*