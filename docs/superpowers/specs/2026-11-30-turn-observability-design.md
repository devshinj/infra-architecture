# 실패 관측과 대화 저장 안전 (묶음 D) 설계

2026-11-30. 서비스 검토 뒤 개선 묶음 A~F 가운데 D다. A·B·C는 main(f7fb8ff)에 들어갔다. 브랜치는 `feat/turn-observability`, worktree는 `infra-observe`다.

## 왜

- 운영에서 AI 그리기가 어디서 틀리는지 볼 수 없다. 의도 판정, 건너뜀, 이어 쓰기가 각각 따로 로그에 찍히고, 걸린 시간은 어디에도 없다. 바쁨이나 오류로 응답 메시지가 남지 않은 차례는 흔적이 전혀 없다. Docker 로그는 크기 제한이 없어 끝없이 커지고, 지울 때는 한꺼번에 사라진다.
- 설명 만들기, 흐름 제안, Clef 판정, 경고 문구 만들기는 실패하면 `catch { return null }`로 조용히 넘어간다. AI 서버가 계속 실패해도 알 길이 없다.
- DB 노출 판정(`db_exposed`)은 매 차례 앞쪽 데이터 노드 5개만 다시 판정한다. 6번째부터는 한 번도 판정하지 않고, 바뀌지 않은 노드도 매번 다시 판정해 한도를 쓴다.
- id 없는 `add_edge`는 같은 두 노드 사이에 `-2`, `-3`을 붙여 연결을 하나 더 만든다. 이어 쓰기나 다그침 재시도가 이미 그린 연결을 다시 쓰면 똑같은 연결이 겹친다.
- 대화 차례는 버전, 흐름, 응답 메시지를 따로 저장한다. 중간에 실패하면 일부만 남는다. 잠금 연결이 차례 도중 끊기면 잠금이 풀리는데, 이때 저장 직전에 최신 버전을 확인하지 않아 다른 쓰기를 덮을 수 있다.

## 목표

- 대화·질문 차례마다 한 줄 기록이 DB에 남는다. SQL로 실패율, 느린 단계, 건너뜀 원인을 셀 수 있다.
- AI 보조 작업이 실패를 포기할 때 원인을 한 줄 남긴다.
- DB 노출 판정은 주변이 바뀐 노드와 아직 판정하지 않은 노드만 다시 한다. 구성도가 커도 결국 모든 데이터 노드를 판정한다.
- AI가 이미 있는 연결과 똑같은 연결을 다시 만들지 않는다.
- 대화 차례의 저장은 다 되거나 하나도 안 된다. 그사이 다른 쓰기가 끼어들었으면 덮지 않는다.
- 운영 Docker 로그에 크기 제한을 둔다.

## 하지 않는 것

- 관리 화면, 대시보드, 알림(메일·메신저). 기록은 SQL과 로그로 본다.
- 사용자 글, AI 답 글, 노드 이름을 기록에 넣는 일.
- AI 답 평가 단추와 노드 설명 한꺼번에 만들기. E 뒤로 미룬다(사용자 결정 4).
- 프롬프트 입력 크기 예산. 우선순위가 낮다(2026-11-03 실측).

## 사용자가 정한 것 (2026-11-30, "가")

| 항목 | 고른 것 |
|---|---|
| 차례 기록 둘 곳 | DB 표 하나 + 같은 줄을 로그에도 찍는다. 90일이 지나면 지운다. |
| DB 노출 판정의 "본 노드" 기억 | 노드별 지문을 구성도 상태(버전)에 함께 둔다 |
| 중복 연결 | 운영 DB 개수를 사용자가 세는 중이다. 그전에는 종류·이름까지 같은 연결만 막는다(정리 스크립트는 개수를 보고 정한다). |
| 덤 기능(평가 단추·설명 한꺼번에) | 이번엔 하지 않는다 |

검토 뒤 더 정한 것(2026-11-30, "확인" — 세 가지 모두 추천안):

| 항목 | 고른 것 |
|---|---|
| 처음 보는 노드가 밀리는 문제 | 판정 5개 가운데 2개는 처음 보는 노드 몫. 처음 보는 노드가 모자라면 남는 몫은 바뀐 노드에 쓴다. |
| 잠금 전에 거절되는 차례 | `rejected` 상태로 남긴다. 남의 구성도(NotFound)면 구성도 id를 적지 않는다. |
| 흐름만 바꾼 차례의 최신 확인 | 대화 차례는 확인한다(트랜잭션 안에서 번호를 한 번 더 본다). MCP는 지금 규칙(구성만 지킨다)을 그대로 둔다. |

## 접근

| 갈래 | 고른 것 | 다른 길과 이유 |
|---|---|---|
| 차례 기록 | 새 표 `turn_logs`, 차례 끝에 한 줄 insert | 로그만 남기면 회전에 밀려 사라지고 집계가 어렵다. 응답 메시지 meta에 두면 대화를 지울 때 같이 사라지고, 응답 없는 차례가 남지 않는다. |
| 판정 기억 | `DiagramState.exposedChecks`(노드 id → 지문) | 따로 표를 두면 되돌리기·가져오기 때 상태와 어긋난다. 상태에 두면 버전과 함께 움직인다. |
| 한 번에 저장 | 차례 끝 저장을 `db.transaction` 하나로 묶고, 실패해도 계속 가야 하는 흐름 저장은 savepoint(중첩 트랜잭션)로 감싼다 | Postgres는 트랜잭션 안에서 문장 하나가 실패하면 나머지가 모두 막힌다. 지금처럼 catch하고 계속 가려면 savepoint가 있어야 한다. |
| 최신 확인 | `createVersion`의 `expectedLatest`(MCP와 같은 것)에 차례 시작 때 읽은 번호를 준다 | 새 장치를 만들 필요가 없다. |

## 세부

### 1. 차례 기록 (`turn_logs`)

마이그레이션 `0013`으로 표 하나를 만든다.

| 열 | 내용 |
|---|---|
| `id` uuid, `created_at` timestamptz | |
| `user_id` | users, 계정을 지우면 함께 지운다(cascade) |
| `diagram_id` | diagrams, 구성도를 지워도 기록은 남긴다(set null). 남의 구성도라 `rejected`된 차례는 null로 둔다. |
| `reject_reason` | `rejected`일 때만: `not_found` · `learning` · `not_diagram_session` · `node_gone` |
| `kind` | `chat`(구성도 대화·학습) · `ask`(노드 질문) |
| `route` | 차례가 탄 길: `draw` · `answer` · `history` · `layout` · `clarify` · `guide`(학습 차례가 직접 처리) · `none`(AI 없음·바쁨 등 길에 들지 못함) |
| `status` | `complete` · `aborted`(사용자가 끊음) · `timeout` · `error` · `stale` · `busy` · `ai_unavailable` · `session_gone` · `rejected`(잠금 전에 거절: 남의 구성도, 학습 중 세션 지정, 대화 세션이 아님, 질문하던 노드가 사라짐) |
| `intent`, `clef_intent`, `clef_confidence`, `clef_why` | 지금 `[chat] intent` 로그가 찍는 값 그대로 |
| `classify_ms`, `model_ms`, `check_ms`, `save_ms`, `total_ms` | 의도 판정 / Qwen 호출 전체(이어 쓰기·재시도 포함) / 경고 점검 / 저장 트랜잭션 / 차례 전체 |
| `applied`, `changed`, `skipped`, `flows_saved`, `continuations`, `retried`, `plain_lines` | 지금 응답 meta와 로그에 흩어진 수 |
| `skip_counts` jsonb | `skipKey`별 개수. `skipKey`는 이미 AI가 쓴 속성 이름과 id를 지운다. |
| `exposed_judged`, `exposed_failed`, `exposed_pending` | 이번 차례에 판정한 노드 수 / 판정이 실패한 수 / 한도에 밀려 다음으로 넘긴 수 |
| `version`, `nodes`, `edges` | 이번 차례가 **만든** 버전 번호(만들지 않았거나 stale이면 null)와 차례 끝 크기 (설계자 판단: "버전을 만든 차례 비율"을 `version is not null`로 바로 센다) |
| `error` text | `error`·`stale` 상태일 때만. 오류 이름과 메시지 앞 200자. 사용자 글은 들어가지 않는다. |

- 인덱스는 `created_at` 하나와 `(user_id, created_at)` 하나를 둔다.
- 적는 곳은 `runChatTurn`과 `runAskTurn`이다. 차례가 어떻게 끝나든(바쁨·세션 없음·예외 포함) `finally`에서 한 줄을 적는다. 기록을 모으는 작은 객체(`TurnLog`)를 차례 안에서 채워 가고, 마지막에 한 번 넣는다.
- 기록 insert는 저장 트랜잭션 밖에서 한다. 저장이 실패해도 기록은 남아야 하고, 기록이 실패해도 차례는 끝나야 한다. 기록에 실패하면 `console.error` 한 줄만 남긴다.
- 같은 값을 `console.info("[turn]", {...})`로 한 줄 찍는다. 지금 흩어진 `[chat] intent`, `[chat] skipped`, `[chat] plain text shown as say` 세 줄은 이 줄로 합친다. 이어 쓰기·재시도 진행 줄과 오류 줄은 그대로 둔다.
- 90일 보관: 서버가 켜질 때(`instrumentation-node`) 한 번, 그 뒤 24시간마다 `created_at < now() - 90일` 행을 지운다. 실패하면 로그만 남긴다. 테스트 환경(`NODE_ENV=test`)에서는 타이머를 켜지 않는다.
- `docs/deploy.md`에 자주 쓸 조회 셋을 적는다. 최근 7일 상태별 수, 단계별 지연 상위 10%(p90), 건너뜀 원인 상위 10개다.

### 2. 원인 없이 사라지는 실패

포기하는 자리마다 `console.warn` 한 줄을 남긴다. 형식은 `[<작업>] gave up { stage, reason, diagramId? }`이다.

- `reason`은 `timeout` · `aborted` · `http <상태 코드>` · `unreadable`(답을 읽지 못함) · `error <오류 이름>` 가운데 하나다.
- 사용자 글, 모델 답, 노드 이름은 넣지 않는다.

| 자리 | 작업 이름 |
|---|---|
| `explain.ts` `complete()`·`easeScore()`, 답을 읽지 못한 경우 | `explain` |
| `flowSuggest.ts` `complete()`, 답을 읽지 못한 경우 | `flow-suggest` |
| `clef.ts` `classifyIntent` catch | `clef-intent` |
| `chat/ask.ts` 의도 분류 catch | `ask-intent` |
| `chat/warnings.ts` `judgeExposed`의 실패한 판정, `writeTexts` catch | `exposed`, `warning-text` |

`judgeExposed`는 한 차례에 판정을 최대 5번 한다. 노드마다 찍지 않고 단계마다 한 줄로 모은다(`{ failed: n, reasons: {timeout: 2, ...} }`). 같은 수는 차례 기록의 `exposed_failed`에도 들어간다.

`reason`을 가르려면 실패를 분류하는 작은 함수 하나(`failReason(err, signal)`)를 `src/server/llm/`에 둔다. `ClefHttpError`·Qwen HTTP 오류의 상태 코드, `AbortError`와 시간 초과를 가른다.

### 3. DB 노출 판정

- `DiagramState`에 `exposedChecks?: Record<string, string>`를 더한다. 노드 id마다 마지막으로 판정에 성공한 입력의 지문을 둔다.
- 지문은 `sha1(EXPOSED.instructions + "\n" + describeTarget(state, node))`의 앞 16자다. 판정 문구가 바뀌면 모두 다시 판정한다.
- `judgeExposed`가 대상을 고르는 법:
  1. 판정할 데이터 노드(지금 규칙 그대로: `DATA_KINDS`이고 `db_public`이 걸리지 않은 것) 가운데 지문이 없거나 다른 노드만 후보로 둔다.
  2. 후보를 두 무리로 나눈다. 지문이 있었는데 달라진 노드(주변이 바뀐 것)와 지문이 없던 노드(처음 보는 것)다. 각 무리 안에서는 상태에 들어간 순서를 따른다.
  3. 한도 5개 가운데 2개는 처음 보는 노드 몫, 3개는 바뀐 노드 몫이다. 한쪽이 모자라면 남는 몫은 다른 쪽에 쓴다. 영역 이름 하나를 바꿔 그 아래 노드가 모두 "바뀐 노드"가 되어도, 처음 보는 노드는 차례마다 2개씩 판정된다.
  4. 지문이 같은 노드와 한도에 밀린 노드는 이전 경고를 그대로 이어 받는다(지금 `carryExposed`).
- 판정에 성공하면 확률이 문턱 아래라 경고가 없더라도 지문을 적는다. 실패하면 적지 않아 다음 차례에 다시 본다.
- 상태에 없는 노드와 더는 판정 대상이 아닌 노드의 지문은 지운다.
- `checkWarnings`는 새 `exposedChecks`도 돌려준다. 대화 차례는 이것을 상태에 넣어 버전으로 저장한다.
- 다른 쓰기는 `exposedChecks`를 건드리지 않는다. MCP, 화면 입력, 되돌리기, 학습 차례가 여기에 해당한다. 이들이 노드 주변을 바꾸면 지문이 어긋나 다음 대화 차례에 다시 판정한다.
- MCP 읽기는 상태 필드를 골라 내보내므로 `exposedChecks`가 나가지 않는다. 구성도 파일 내보내기가 생기면(E) 그때 뺀다.

### 4. 중복 연결

- `applyCommand`의 `add_edge`에 규칙을 하나 더한다. `id`가 없고, 출발·도착·`edgeKind`·이름(없으면 빈 글)이 모두 같은 연결이 이미 있으면 `fail(state, "same edge exists")`로 거절한다.
- 대화에서는 지금 건너뜀 경로를 타서 "건너뜀: 적용할 수 없는 명령(add_edge) …"로 보이고, `skipKey`는 `apply add_edge same edge exists`가 된다.
- MCP도 같은 `applyCommand`를 쓰므로 Claude Code에 거절 사유로 돌아간다.
- 같은 두 노드 사이라도 종류나 이름이 다른 연결(HTTPS와 SSH)은 지금처럼 만든다. id를 준 `add_edge`도 지금 그대로다.
- 이미 쌓인 중복을 정리할 스크립트는 만들지 않는다(2026-11-30: 지금 운영 DB가 없다. 로컬 개발 DB도 완전히 같은 연결은 0개다). 예전 운영 DB나 백업을 다시 쓰게 되면 그때 한 번 센다. 완전 중복이 있으면 미리보기와 `--apply`가 있는 정리 스크립트(`scripts/dedupe-edges.ts`, `backfill-message-commands.ts`와 같은 꼴)를 따로 만든다.

### 5·6. 차례 저장을 한 번에, 최신 확인

`lockedTurn`의 차례 끝을 다음 순서로 바꾼다.

1. AI 단계(그리기·답하기)
2. 경고 점검(`checkWarnings`, AI 호출이라 트랜잭션 밖)
3. **저장 트랜잭션 하나**
   - 버전 만들기(구성이 바뀐 차례만): `expectedLatest`는 차례 시작 때 읽은 번호다. 처음 버전이면 0이다.
   - 구성은 그대로이고 흐름만 바꾼 차례: 버전을 만들지 않지만, 흐름을 저장하기 전에 `lockLatestNumber(tx, diagramId, 시작 번호)`로 같은 확인을 한다. 어긋나면 아래 stale 처리를 그대로 탄다. 흐름도 바꾸지 않는 차례(답하기·되묻기 등)는 확인하지 않는다.
   - 망연계 단계 나누기(`rewriteFlows`): savepoint 안에서 한다. 실패하면 로그를 남기고 계속한다(지금과 같은 결과).
   - 흐름 저장(`applyFlowOps`): savepoint 안에서 한다. 실패하면 건너뜀 하나로 알리고 계속한다(지금과 같은 결과).
   - 응답 메시지 만들기
4. `warnings`·`done` 보내기, 차례 기록 남기기

`StaleVersionError`가 나면 다음과 같이 처리한다.

- 트랜잭션 전체를 되돌린다. 버전, 흐름, 응답 메시지가 모두 남지 않는다.
- 트랜잭션 밖에서 짧은 응답 메시지를 하나 남긴다. 문구는 "다른 곳에서 구성도가 바뀌어 이번 변경을 저장하지 못했어요. 바뀐 구성도를 보고 다시 보내 주세요."이고, meta는 `status: "error"`, `version: null`이다.
- `error` 이벤트로 같은 문구를 보내고, `done`은 `version: null`, `status: "aborted"`로 보낸다.
- 브라우저는 `done`을 받으면 이미 `refreshFromServer()`를 부르므로, 화면에 그렸던 명령은 서버의 최신 상태로 바뀐다. 따로 고칠 것이 없는지 E2E가 아닌 단위 테스트로 확인한다.
- 차례 기록은 `status: "stale"`로 남긴다.

그 밖의 오류(DB 끊김 등)로 저장 트랜잭션이 실패하면 지금처럼 예외가 올라간다. 라우트가 오류 이벤트를 보내고, 차례 기록은 `error`로 남는다.

`src/server/mcp/apply.ts`에 "잠금 없이 버전을 만드는 브라우저 쓰기"가 있다는 옛 주석이 남아 있다. 지금은 모든 버전 쓰기가 `withDiagramLock`을 거치므로, 그 주석을 지금 코드에 맞게 고친다(설계자 판단).

학습 차례(`guide/turn.ts`)는 이미 트랜잭션 안에서 버전·메시지를 함께 저장하므로 바꾸지 않는다. 노드 질문(`ask`)은 버전을 만들지 않으므로 최신 확인이 필요 없다.

### 7. 운영 로그 크기

`deploy/compose.yml`의 모든 서비스에 아래 설정을 공통으로 둔다(`x-logging` 앵커).

```yaml
logging:
  driver: json-file
  options: { max-size: "10m", max-file: "5" }
```

서비스마다 최대 50MB이고, `docs/deploy.md`의 「자주 쓰는 명령」에 그 사실을 적는다.

## 확인

- 단위 테스트
  - `failReason` 분류
  - 지문 계산과 대상 고르기(바뀐 것 먼저, 처음 보는 것 다음, 한도, 지문 지우기)
  - `add_edge` 중복 거절(같은 것은 거절, 종류·이름이 다르면 허용, id를 주면 허용)
  - 차례 기록 객체의 상태 판정(timeout과 aborted 구분, rejected 사유 등)
  - 대상 고르기: 영역 이름을 바꿔 바뀐 노드가 5개를 넘어도 처음 보는 노드가 차례마다 2개씩 판정된다
  - `refreshFromServer`가 `version: null`인 `done`에도 불리는지
- 통합 테스트
  - `turn_logs` 한 줄: 완료, 바쁨, AI 없음, 오류, stale
  - 90일 지우기
  - 저장 트랜잭션: 메시지 insert가 실패하면 버전도 남지 않는다
  - 흐름 저장이 실패해도 버전·메시지는 남는다(savepoint)
  - stale: 차례 도중 다른 버전을 끼워 넣으면 덮지 않고 안내 메시지만 남는다(구성 변경 차례, 흐름만 바꾼 차례 둘 다)
  - rejected: 남의 구성도 차례는 `diagram_id` 없이 한 줄이 남는다
  - DB 노출: 노드 7개 구성도에서 두 차례 만에 7개 모두 지문이 생기고, 셋째 차례는 바뀐 노드만 판정한다
- 로컬 Docker(`deploy/`)로 띄워 `docker inspect`에서 로그 설정을 확인한다.
- docs 사이트(`architecture.md`, `getting-started.md`)를 고치고 그래프를 다시 만든다(docs worktree 규칙).

## 배포할 때 볼 것

- 마이그레이션 `0013`이 생긴다. `deploy.sh`가 적용한다. 옛 방식으로 운영 중이면 `db:migrate`를 직접 한 번 돌린다.
- `exposedChecks`가 없는 옛 버전에서 첫 대화 차례는 데이터 노드 5개를 판정한다. 그다음 차례부터 나머지를 차례로 판정한다.

## 빌더에게 남긴 것

`TurnLog` 객체의 모양, 기록 insert 위치의 세부, 조회 예시 SQL 문구, 안내 문구 다듬기, 테스트 파일 나누기.
