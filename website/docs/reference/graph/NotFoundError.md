---
title: "NotFoundError"
sidebar_position: 153
sidebar_label: "핵심 노드: NotFoundError"
---
# NotFoundError

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> God node · 61 connections · `src/server/projects.ts`

**Community:** [server/share.ts](server-share.ts.md)

## Connections by Relation

### calls
- [getOwnedDiagram()](getOwnedDiagram.md) `EXTRACTED`
- runAskTurn() `EXTRACTED`
- runTurnShell() `EXTRACTED`
- receiveShareLink() `EXTRACTED`
- createShareLink() `EXTRACTED`
- assertOwnedProject() `EXTRACTED`
- assertUuid() `EXTRACTED`
- requireAdmin() `EXTRACTED`
- withOwnedFlow() `EXTRACTED`
- updateNetworkType() `EXTRACTED`
- sendPasswordMail() `EXTRACTED`
- countNetworkTypeUsageAction() `EXTRACTED`
- deleteInvitedAccount() `EXTRACTED`
- deleteMcpKey() `EXTRACTED`
- updateTerm() `EXTRACTED`
- revokeShareLink() `EXTRACTED`
- getOwnedType() `EXTRACTED`
- findTarget() `EXTRACTED`
- grantAdminByUsername() `EXTRACTED`
- ensureReceivedProject() `EXTRACTED`
- *…and 1 more `calls` connection(s) not listed (lowest-degree first to go)*

### contains
- [projects.ts](projects.ts.md) `EXTRACTED`

### imports
- [(app)/actions.ts](app-actions.ts.md) `EXTRACTED`
- [ask.ts](ask.ts.md) `EXTRACTED`
- [server/share.ts](server-share.ts.md) `EXTRACTED`
- [users.ts](users.ts.md) `EXTRACTED`
- server/flows.ts `EXTRACTED`
- [server/network.ts](server-network.ts.md) `EXTRACTED`
- [glossary.ts](glossary.ts.md) `EXTRACTED`
- chat/route.ts `EXTRACTED`
- [server.ts](server.ts.md) `EXTRACTED`
- \[diagramId\]/page.tsx `EXTRACTED`
- [\[sessionId\]/route.ts]([sessionId]-route.ts.md) `EXTRACTED`
- ask/route.ts `EXTRACTED`
- turnShell.ts `EXTRACTED`
- [turnLog.ts](turnLog.ts.md) `EXTRACTED`
- mcpKeys.ts `EXTRACTED`
- explain/route.ts `EXTRACTED`
- sessions/route.ts `EXTRACTED`
- text/route.ts `EXTRACTED`
- actionResult.ts `EXTRACTED`
- suggest/route.ts `EXTRACTED`
- *…and 4 more `imports` connection(s) not listed (lowest-degree first to go)*

### method
- .constructor() `EXTRACTED`

### references
- Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결 `INFERRED`
- Task 4: 방향 저장 `INFERRED`
- Task 4: 관리자 서버 모듈과 첫 관리자 명령 `INFERRED`
- Task 3: 링크로 받기 (서버) `INFERRED`
- Task 1: 공유 받기 실패 안내, 미리보기 형식 검사, 받은 구성도 이름 비교 `INFERRED`
- 로그인·세션에 미치는 것 `INFERRED`
- Task 6: 읽기 서비스와 안내서 `INFERRED`
- Task 4: 서버 설명 생성 `INFERRED`
- Task 7: 관리자 화면 `INFERRED`
- Task 2: 용어 사전 시드와 서버 함수 `INFERRED`
- Task 5: DB와 서버 — 망 지식 테이블, 기본 제공 채우기, 읽기·고치기 `INFERRED`
- 작은 것 (1번 점검) `INFERRED`
- Task 3: 키 만들기·확인 `INFERRED`
- Task 2: 링크 만들기·목록·멈추기·미리보기 (서버) `INFERRED`

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*