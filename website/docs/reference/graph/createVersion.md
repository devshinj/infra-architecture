---
title: "createVersion()"
sidebar_position: 155
sidebar_label: "핵심 노드: createVersion()"
---
# createVersion()

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> God node · 54 connections · `src/server/versions.ts`

**Community:** [DiagramState](DiagramState.md)

## Connections by Relation

### calls
- [lockedTurn()](lockedTurn.md) `EXTRACTED`
- lockedTextTurn() `EXTRACTED`
- stepTurn() `EXTRACTED`
- lockedApply() `EXTRACTED`
- restartTextStage() `EXTRACTED`
- rejectLinkGuessFor() `EXTRACTED`
- saveDiagramText() `EXTRACTED`
- saveFieldsFor() `EXTRACTED`
- receiveShareLink() `EXTRACTED`
- restoreMcpVersion() `EXTRACTED`
- createDiagram() `EXTRACTED`
- duplicateDiagram() `EXTRACTED`
- confirmGuideEnv() `EXTRACTED`
- confirmAssumptionFor() `EXTRACTED`
- stepTurn() `EXTRACTED`
- setWarningIgnoredFor() `EXTRACTED`
- removeNoLinkFor() `EXTRACTED`
- setZoneTypeFor() `EXTRACTED`
- confirmLinkGuessFor() `EXTRACTED`
- importSample() `EXTRACTED`
- *…and 5 more `calls` connection(s) not listed (lowest-degree first to go)*

### contains
- [versions.ts](versions.ts.md) `EXTRACTED`

### imports
- [pipeline.ts](pipeline.ts.md) `EXTRACTED`
- [projects.ts](projects.ts.md) `EXTRACTED`
- [mcp/apply.ts](mcp-apply.ts.md) `EXTRACTED`
- [start.ts](start.ts.md) `EXTRACTED`
- [chat/textTurn.ts](chat-textTurn.ts.md) `EXTRACTED`
- [turn.ts](turn.ts.md) `EXTRACTED`
- [server/share.ts](server-share.ts.md) `EXTRACTED`
- guide/textTurn.ts `EXTRACTED`
- [samples.ts](samples.ts.md) `EXTRACTED`
- server/linkGuess.ts `EXTRACTED`
- diagramText.ts `EXTRACTED`
- fields.ts `EXTRACTED`
- textSamples.ts `EXTRACTED`
- server/assumptions.ts `EXTRACTED`
- zoneType.ts `EXTRACTED`
- ignore.ts `EXTRACTED`

### references
- Task 6: 가이드 차례와 대화 경로 연결 `INFERRED`
- File Structure `INFERRED`
- Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결 `INFERRED`
- Task 6: 글 단계 학습 차례 `INFERRED`
- Task 5: MCP 고치기·되돌리기 서비스 `INFERRED`
- 5.2 저장 \[설계자 판단\] `INFERRED`
- Task 3: 링크로 받기 (서버) `INFERRED`
- 받는 쪽 `INFERRED`
- 변경 이력과 비파괴 되돌리기 `EXTRACTED`
- Global Constraints `INFERRED`
- Task 3: 대화 차례에 점검 단계 넣기 `INFERRED`
- 접근 `INFERRED`

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*