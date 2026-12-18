---
title: "ValidationError"
sidebar_position: 148
sidebar_label: "핵심 노드: ValidationError"
---
# ValidationError

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> God node · 99 connections · `src/server/projects.ts`

**Community:** [DiagramState](DiagramState.md)

## Connections by Relation

### calls
- getOwnedInfraDiagram() `EXTRACTED`
- explainTarget() `EXTRACTED`
- assertNotLearning() `EXTRACTED`
- runAskTurn() `EXTRACTED`
- runTurnShell() `EXTRACTED`
- startGuideStage() `EXTRACTED`
- restartTextStage() `EXTRACTED`
- rejectLinkGuessFor() `EXTRACTED`
- startGuide() `EXTRACTED`
- saveFieldsFor() `EXTRACTED`
- receiveShareLink() `EXTRACTED`
- createShareLink() `EXTRACTED`
- confirmAssumptionFor() `EXTRACTED`
- quitGuide() `EXTRACTED`
- setWarningIgnoredFor() `EXTRACTED`
- removeNoLinkFor() `EXTRACTED`
- addNetworkType() `EXTRACTED`
- insertCopy() `EXTRACTED`
- setZoneTypeFor() `EXTRACTED`
- createAccount() `EXTRACTED`
- *…and 32 more `calls` connection(s) not listed (lowest-degree first to go)*

### contains
- [projects.ts](projects.ts.md) `EXTRACTED`

### imports
- [(app)/actions.ts](app-actions.ts.md) `EXTRACTED`
- [pipeline.ts](pipeline.ts.md) `EXTRACTED`
- server/explain.ts `EXTRACTED`
- [start.ts](start.ts.md) `EXTRACTED`
- [chat/textTurn.ts](chat-textTurn.ts.md) `EXTRACTED`
- [ask.ts](ask.ts.md) `EXTRACTED`
- [runs.ts](runs.ts.md) `EXTRACTED`
- [server/share.ts](server-share.ts.md) `EXTRACTED`
- [users.ts](users.ts.md) `EXTRACTED`
- server/flows.ts `EXTRACTED`
- [server/network.ts](server-network.ts.md) `EXTRACTED`
- [samples.ts](samples.ts.md) `EXTRACTED`
- [glossary.ts](glossary.ts.md) `EXTRACTED`
- chat/route.ts `EXTRACTED`
- [server.ts](server.ts.md) `EXTRACTED`
- ask/route.ts `EXTRACTED`
- turnShell.ts `EXTRACTED`
- server/linkGuess.ts `EXTRACTED`
- diagramText.ts `EXTRACTED`
- [turnLog.ts](turnLog.ts.md) `EXTRACTED`
- *…and 13 more `imports` connection(s) not listed (lowest-degree first to go)*

### method
- .constructor() `EXTRACTED`

### references
- Task 8: 학습 중 가이드 밖 변경 막기 `INFERRED`
- Task 4: 방향 저장 `INFERRED`
- Task 7: 시작·그만두기·되돌리기 맞추기 `INFERRED`
- Task 4: 관리자 서버 모듈과 첫 관리자 명령 `INFERRED`
- Task 5: 단계 시작·처음부터 다시·그만두기 `INFERRED`
- Task 6: 노드 질문 차례 기록 `INFERRED`
- Task 7: 관리자 화면 `INFERRED`
- Task 2: 용어 사전 시드와 서버 함수 `INFERRED`
- Task 5: DB와 서버 — 망 지식 테이블, 기본 제공 채우기, 읽기·고치기 `INFERRED`
- Task 5: 설명 API `INFERRED`
- Task 4: 인프라 전용 기능을 서버에서 막는다 `INFERRED`
- [Review Focus](Review_Focus.md) `INFERRED`

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*