---
title: "createVersion()"
sidebar_position: 151
sidebar_label: "핵심 노드: createVersion()"
---
# createVersion()

> 이 문서는 graphify 가 코드에서 자동 생성했습니다. 직접 고치지 마세요. `INFERRED` 로 표시된 관계는 추론이므로 코드로 확인하세요.

> God node · 43 connections · `src/server/versions.ts`

**Community:** [ValidationError](ValidationError.md)

## Connections by Relation

### calls
- [lockedTurn()](lockedTurn.md) `EXTRACTED`
- lockedTextTurn() `EXTRACTED`
- lockedApply() `EXTRACTED`
- stepTurn() `EXTRACTED`
- rejectLinkGuessFor() `EXTRACTED`
- saveFieldsFor() `EXTRACTED`
- saveDiagramText() `EXTRACTED`
- restoreMcpVersion() `EXTRACTED`
- createDiagram() `EXTRACTED`
- confirmGuideEnv() `EXTRACTED`
- duplicateDiagram() `EXTRACTED`
- confirmAssumptionFor() `EXTRACTED`
- setWarningIgnoredFor() `EXTRACTED`
- removeNoLinkFor() `EXTRACTED`
- setZoneTypeFor() `EXTRACTED`
- confirmLinkGuessFor() `EXTRACTED`
- importSample() `EXTRACTED`
- createDiagramWithFreeName() `EXTRACTED`
- lockLatestNumber() `EXTRACTED`
- restoreVersion() `EXTRACTED`
- *…and 1 more `calls` connection(s) not listed (lowest-degree first to go)*

### contains
- [versions.ts](versions.ts.md) `EXTRACTED`

### imports
- [pipeline.ts](pipeline.ts.md) `EXTRACTED`
- [projects.ts](projects.ts.md) `EXTRACTED`
- [mcp/apply.ts](mcp-apply.ts.md) `EXTRACTED`
- [turn.ts](turn.ts.md) `EXTRACTED`
- [textTurn.ts](textTurn.ts.md) `EXTRACTED`
- samples.ts `EXTRACTED`
- server/linkGuess.ts `EXTRACTED`
- diagramText.ts `EXTRACTED`
- fields.ts `EXTRACTED`
- server/assumptions.ts `EXTRACTED`
- zoneType.ts `EXTRACTED`
- ignore.ts `EXTRACTED`

### references
- [Task 6: 가이드 차례와 대화 경로 연결](Task_6-_가이드_차례와_대화_경로_연결.md) `INFERRED`
- File Structure `INFERRED`
- Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결 `INFERRED`
- Task 5: MCP 고치기·되돌리기 서비스 `INFERRED`
- 5.2 저장 \[설계자 판단\] `INFERRED`
- 변경 이력과 비파괴 되돌리기 `EXTRACTED`
- [Global Constraints](Global_Constraints.md) `INFERRED`
- Task 3: 대화 차례에 점검 단계 넣기 `INFERRED`
- 접근 `INFERRED`

---

*Part of the graphify knowledge wiki. See [index](index.md) to navigate.*