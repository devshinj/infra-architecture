# 실패 관측과 대화 저장 안전 (묶음 D) 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 대화·질문 차례마다 결과 한 줄을 `turn_logs` 표와 로그에 남기고, 조용히 넘어가던 AI 보조 실패에 원인을 적는다. DB 노출 판정은 바뀐 노드와 처음 보는 노드만 다시 판정한다. 같은 연결은 다시 만들지 않는다. 대화 차례 저장은 한 트랜잭션으로 묶고, 그사이 끼어든 쓰기는 덮지 않는다.

**Architecture:** 기록은 차례 안에서 채우는 작은 객체(`TurnRecorder`)에 모은다. `runChatTurn`과 `runAskTurn`의 `finally`에서 저장 트랜잭션 밖에 한 줄을 넣는다. 노출 판정 지문은 `DiagramState.exposedChecks`에 두어 버전과 함께 움직인다. 차례 끝 저장은 `db.transaction` 하나로 묶고, 실패해도 계속 가야 하는 흐름 저장은 중첩 트랜잭션(savepoint)으로 감싼다.

**Tech Stack:** Next.js 15, Drizzle + postgres.js, vitest(node·jsdom·integration), Docker compose.

**Spec:** `docs/superpowers/specs/2026-11-30-turn-observability-design.md`. 실행자는 이 계획과 설계를 함께 읽는다.

## Global Constraints

- 사용자 글, AI 답 글, 노드·영역·연결 이름은 기록(`turn_logs`, `[turn]` 줄, `gave up` 줄) 어디에도 넣지 않는다.
- 보관 기간은 90일이다(`created_at < now() - interval '90 days'`).
- 노출 판정 한도는 5개다(`CLEF_LIMIT`). 그 가운데 2개는 처음 보는 노드 몫이다.
- 지문은 `sha1(EXPOSED.instructions + "\n" + describeTarget(state, node))`의 hex 앞 16자다.
- stale 안내 문구: `다른 곳에서 구성도가 바뀌어 이번 변경을 저장하지 못했어요. 바뀐 구성도를 보고 다시 보내 주세요.`
- `gave up` 줄 형식: `console.warn("[<작업>] gave up", { stage, reason, ...(diagramId ? { diagramId } : {}) })`. `reason`은 `timeout` · `aborted` · `http <코드>` · `unreadable` · `error <이름>` 가운데 하나다.
- Docker 로그: `json-file`, `max-size: "10m"`, `max-file: "5"`, 모든 서비스.
- 저장소 맨 위 `.env`는 열지도, 읽지도 않는다. `npm run db:migrate`는 그 파일을 읽으므로 돌리지 않는다. 마이그레이션은 `npm run db:generate`로 만들고, 통합 테스트 setup이 테스트 DB에 적용한다.
- 포트 3000의 개발 서버는 건드리지 않는다. 백그라운드 서버를 남기지 않는다.
- 코드 주석과 사용자 문구는 한국어로 쓴다. 지금 파일들의 말투를 따른다.

## Review Focus

1. **점검 중에 멈춘 차례.** 사용자가 멈추거나 시간이 초과되면 `checkWarnings`가 판정 없이 돈다. 이때 `exposedChecks`는 그대로 남아야 하고, 비워지면 안 된다. 테스트는 Task 3에 둔다.
2. **`exposedChecks`가 없는 옛 버전.** 필드가 `undefined`면 모든 노드를 처음 보는 노드로 친다. 첫 차례는 5개를 판정해야 한다. 테스트는 Task 3에 둔다.
3. **이름이 없는 연결과 빈 이름의 연결.** `label` 없음과 `label: ""`은 같은 연결로 보고 거절한다. 테스트는 Task 2에 둔다.
4. **기록 insert가 실패하는 경우.** 사라진 구성도 id 같은 외래 키 위반이 나도 차례는 정상으로 끝나야 하고, `console.error` 한 줄만 남아야 한다. 테스트는 Task 4에 둔다.
5. **stale 차례.** 브라우저가 받는 이벤트는 `error` 다음 `done`(`version: null`, `status: "aborted"`)이다. DB에는 안내 메시지 하나만 남고, 버전과 흐름은 남지 않는다. 테스트는 Task 5에 둔다.

---

## 파일 지도

| 파일 | 할 일 |
|---|---|
| `src/server/llm/failReason.ts` (새 파일) | `failReason`, `logGaveUp` |
| `src/server/explain.ts`, `src/server/flowSuggest.ts`, `src/server/llm/clef.ts`, `src/server/chat/ask.ts`, `src/server/chat/warnings.ts` | `gave up` 줄 |
| `src/domain/apply.ts` | `add_edge` 중복 거절 |
| `src/domain/types.ts` | `DiagramState.exposedChecks?` |
| `src/server/chat/warnings.ts` | 지문, 대상 고르기, 돌려주는 값에 지문·판정 수 |
| `src/db/schema.ts`, `src/db/migrations/0013_*.sql` | `turn_logs` 표 |
| `src/server/chat/turnLog.ts` (새 파일) | 기록 객체(DB 없음): `startTurnLog`, `endStatus`, `rejectReasonOf`, `errorText` |
| `src/server/turnLogs.ts` (새 파일) | DB 쓰기: `writeTurnLog`, `purgeTurnLogs`, `startTurnLogPurge` |
| `src/server/chat/pipeline.ts` | 저장 트랜잭션, stale 처리, 지문 저장, 기록 연결 |
| `src/server/chat/ask.ts` | 기록 연결 |
| `src/instrumentation.ts`, `src/instrumentation-node.ts` | 90일 지우기 타이머 |
| `deploy/compose.yml`, `docs/deploy.md`, `src/server/mcp/apply.ts` | 로그 크기 제한, 조회 예시, 옛 주석 |

---

### Task 1: 실패 원인 한 줄 (`failReason`, `logGaveUp`)

**Files:**
- Create: `src/server/llm/failReason.ts`
- Modify: `src/server/explain.ts` (`complete` 253 근처, `easeScore` 274 근처, `generate` 안 `parseDraft`가 null인 곳)
- Modify: `src/server/flowSuggest.ts` (`complete` 111 근처, `pickFlows` 결과가 비었을 때)
- Modify: `src/server/llm/clef.ts:311` (`classifyIntent` catch)
- Modify: `src/server/chat/ask.ts:159` (의도 분류 catch)
- Modify: `src/server/chat/warnings.ts` (`writeTexts` catch; `judgeExposed` 한 줄은 Task 3에서 넣는다)
- Test: `tests/unit/failReason.test.ts` (새 파일)

**Interfaces:**
- Produces:
  - `failReason(err: unknown, callerSignal?: AbortSignal): string`
  - `logGaveUp(task: string, info: { stage: string; reason: string; diagramId?: string; failed?: number; reasons?: Record<string, number> }): void`

`failReason`은 아래 순서로 가른다.
1. `err.name`이 `AbortError`나 `TimeoutError`일 때: `callerSignal`이 abort됐고 그 `reason.name`이 `TimeoutError`가 아니면 `"aborted"`다. 그 밖에는 `"timeout"`이다. 호출자가 끊지 않았는데 abort가 났다면 안쪽 상한이 끊은 것이기 때문이다.
2. `err.status`가 숫자일 때: `` `http ${status}` ``. `ClefHttpError`와 OpenAI `APIError`가 여기에 걸린다.
3. 그 밖에는 `` `error ${err instanceof Error ? err.name : typeof err}` ``.

`logGaveUp`은 `console.warn(\`[${task}] gave up\`, info)` 한 줄이다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```ts
test("abort without caller abort is a timeout", () => {
  expect(failReason(new DOMException("x", "AbortError"))).toBe("timeout");
  expect(failReason(new DOMException("x", "AbortError"), new AbortController().signal)).toBe("timeout");
});
test("caller abort is aborted, caller timeout is timeout", () => {
  const c = new AbortController(); c.abort();
  expect(failReason(new DOMException("x", "AbortError"), c.signal)).toBe("aborted");
  const t = AbortSignal.abort(new DOMException("t", "TimeoutError"));
  expect(failReason(new DOMException("x", "AbortError"), t)).toBe("timeout");
});
test("http status and other errors", () => {
  expect(failReason(Object.assign(new Error("x"), { status: 503 }))).toBe("http 503");
  expect(failReason(new TypeError("x"))).toBe("error TypeError");
  expect(failReason("boom")).toBe("error string");
});
test("logGaveUp writes one warn line without extra fields", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  logGaveUp("explain", { stage: "complete", reason: "timeout" });
  expect(warn).toHaveBeenCalledWith("[explain] gave up", { stage: "complete", reason: "timeout" });
});
```

- [ ] **Step 2: 실행해 실패를 확인한다**

Run: `npx vitest run --project node tests/unit/failReason.test.ts`
Expected: FAIL. 모듈이 없다.

- [ ] **Step 3: `src/server/llm/failReason.ts`를 쓴다**

- [ ] **Step 4: 여섯 자리에 줄을 붙인다**

| 자리 | 호출 |
|---|---|
| `explain.ts` `complete` catch | `logGaveUp("explain", { stage: "complete", reason: failReason(err, signal) })` |
| `explain.ts` `easeScore` catch, 그리고 `answers`가 null이거나 `scoreValue`가 null일 때 | `stage: "ease"`. 앞은 `failReason`, 뒤는 `"unreadable"`. race에서 `ended`가 이겨 null이 된 경우는 `failReason(new DOMException("", "AbortError"), signal)`로 가른다. |
| `explain.ts` `generate` 안에서 `out`은 있는데 `parseDraft`가 null일 때 | `stage: "parse"`, `reason: "unreadable"` |
| `flowSuggest.ts` `complete` catch, `out`은 있는데 `pickFlows`가 빈 배열일 때 | `"flow-suggest"`, `stage` `"complete"`·`"parse"` |
| `clef.ts` `classifyIntent` catch | `"clef-intent"`, `stage: "classify"`. 바깥 `signal`을 넘긴다. |
| `ask.ts` 의도 분류 catch | `"ask-intent"`, `stage: "classify"`, `diagramId` |
| `warnings.ts` `writeTexts` catch | `"warning-text"`, `stage: "write"`. 넘길 신호는 바깥 `signal`이다. 안쪽 `timer`가 끊은 것은 `timeout`으로 나온다. |

`clef.ts`의 `classifyIntent`는 지금 `catch {}`에서 오류를 받지 않는다. `catch (err)`로 바꾼다.

- [ ] **Step 5: 테스트를 돌린다**

Run: `npx vitest run --project node tests/unit/failReason.test.ts tests/unit/clef.test.ts tests/unit/server-explain.test.ts tests/unit/server-flow-suggest.test.ts tests/unit/server-warnings.test.ts`
Expected: PASS. 기존 테스트에서 `console.warn`이 시끄러우면 그 테스트에만 spy를 둔다.

- [ ] **Step 6: Commit**

```bash
git add src/server/llm/failReason.ts tests/unit/failReason.test.ts src/server/explain.ts src/server/flowSuggest.ts src/server/llm/clef.ts src/server/chat/ask.ts src/server/chat/warnings.ts
git commit -m "feat(llm): AI 보조 작업이 포기할 때 원인을 한 줄 남긴다"
```

---

### Task 2: 같은 연결 다시 만들지 않기

**Files:**
- Modify: `src/domain/apply.ts:64-76` (`add_edge`)
- Test: `tests/unit/apply.test.ts`

**Interfaces:**
- Produces: id 없는 `add_edge`에서, 출발·도착·`edgeKind`·이름(`label ?? ""`)이 모두 같은 연결이 이미 있으면 `fail(state, "same edge exists")`를 돌려준다. 끝점 검사 뒤, 한도 검사 뒤에 본다.

- [ ] **Step 1: 실패하는 테스트를 쓴다** (`describe("add_edge duplicates")`)

| 테스트 | 기대 |
|---|---|
| `refuses an id-less edge identical to an existing one` | 같은 from/to/edge_kind/label을 두 번 → 두 번째 `{ ok: false, error: "same edge exists" }`, 연결 수 1 |
| `treats missing label and empty label as the same` | 처음은 `label` 없이, 둘째는 `label: ""` → 거절 |
| `allows a different kind or label between the same nodes` | `https` 다음 `ssh`, `"A"` 다음 `"B"` → 둘 다 ok, id `e-a-b`와 `e-a-b-2` |
| `allows an identical edge when an id is given` | 둘째에 `id: "e2"` → ok |
| `does not treat the reverse direction as the same` | `a→b` 다음 `b→a` → ok |

- [ ] **Step 2: 실행해 실패를 확인한다**

Run: `npx vitest run --project node tests/unit/apply.test.ts`
Expected: 첫 두 테스트 FAIL

- [ ] **Step 3: `add_edge` 분기에 검사를 넣는다** (`id === undefined`일 때만)

- [ ] **Step 4: 관련 테스트를 돌린다**

Run: `npx vitest run --project node tests/unit/apply.test.ts tests/unit/edgeCoalesce.test.ts tests/unit/pipeline-continue.test.ts`
Expected: PASS. 같은 연결을 일부러 두 번 넣던 옛 테스트가 깨지면, 새 규칙이 맞는지 확인한 뒤 그 테스트의 기대를 고친다.

- [ ] **Step 5: Commit**

```bash
git add src/domain/apply.ts tests/unit/apply.test.ts
git commit -m "fix(domain): id 없는 add_edge 가 똑같은 연결을 다시 만들지 않는다"
```

---

### Task 3: DB 노출 판정 지문

**Files:**
- Modify: `src/domain/types.ts` (`DiagramState`에 `exposedChecks?: Record<string, string>`, 주석 한 줄)
- Modify: `src/server/chat/warnings.ts`
- Test: `tests/unit/server-warnings.test.ts`

**Interfaces:**
- Consumes: Task 1의 `failReason`, `logGaveUp`
- Produces:
  - `exposedFingerprint(state: DiagramState, node: DNode): string`: 위 Global Constraints의 sha1 앞 16자. `node:crypto`의 `createHash`를 쓴다.
  - `pickExposedTargets(eligible: DNode[], fingerprints: Map<string, string>, checks: Record<string, string> | undefined, limit: number): { targets: DNode[]; carried: DNode[]; pending: number }`
    - `changed`는 지문이 있었는데 달라진 노드, `fresh`는 지문이 없던 노드다. 둘 다 `eligible` 순서를 따른다.
    - `freshQuota = min(EXPOSED_FRESH_SLOTS, limit)`로 둔다. `EXPOSED_FRESH_SLOTS`는 2다.
    - `takeFresh = min(fresh.length, freshQuota + max(0, (limit - freshQuota) - changed.length))`
    - `takeChanged = min(changed.length, limit - takeFresh)`
    - `targets`는 앞 `takeChanged`개의 `changed` 다음에 앞 `takeFresh`개의 `fresh`를 둔다.
    - `carried`는 `eligible` 가운데 `targets`에 들지 않은 노드다(지문이 같은 노드와 한도에 밀린 노드).
    - `pending`은 후보(`changed` + `fresh`) 가운데 고르지 못한 수다.
  - `checkWarnings`가 돌려주는 값을 `{ warnings; fresh; exposedChecks: Record<string, string>; exposed: { judged: number; failed: number; pending: number } }`로 바꾼다.
    - `judged`는 판정에 성공한 수, `failed`는 실패한 수다. 실패에는 시간 초과·오류·읽을 수 없는 답이 모두 들어간다.
    - 새 `exposedChecks`는 다음 순서로 만든다. 먼저 `state.exposedChecks`에서 `eligible`에 남은 id만 남긴다. 그다음 판정에 성공한 노드의 지문을 덮어 쓴다. 성공에는 확률이 문턱 아래인 경우도 들어간다.
    - `signal`이 이미 abort된 길과 `judgeExposed`가 throw한 길은 `exposedChecks: { ...(state.exposedChecks ?? {}) }`와 판정 수 0, `pending`은 후보 수를 돌려준다.
  - `checkCodeWarnings`(MCP용)는 지금 모양 그대로 둔다.
  - `judgeExposed`에서 판정이 하나라도 실패하면 단계마다 한 줄을 남긴다: `logGaveUp("exposed", { stage: "judge", reason: <가장 많은 원인>, failed, reasons })`. 거절된 settle은 `failReason(reason, signal)`, 받았지만 확률이 null이면 `"unreadable"`로 센다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

`describe("exposed fingerprints")` 안에 둔다. 기존 테스트의 가짜 `decide`(28행)를 쓴다.

| 테스트 | 기대 |
|---|---|
| `fingerprint changes when a neighbour edge or ancestor label changes` | 연결을 하나 더하거나 상위 영역 이름을 바꾸면 지문이 달라진다. 관계없는 노드를 더하면 같다. 길이 16 |
| `old state without exposedChecks judges five and records five` | 데이터 노드 7개, `exposedChecks` 없음 → `decide` 5번, `Object.keys(r.exposedChecks).length === 5`, `exposed.pending === 2` |
| `second pass judges only the remaining two` | 첫 결과의 `exposedChecks`를 상태에 넣고 다시 → `decide` 2번, 지문 7개 |
| `unchanged nodes carry their previous warning without judging` | 지문이 모두 같으면 `decide` 0번, 이전 `db_exposed` 경고가 그대로 |
| `renaming a zone over many nodes still judges two never-seen nodes` | 지문 있는 노드 6개가 모두 바뀌고 처음 보는 노드 3개 → `targets`는 바뀐 노드 3개와 처음 보는 노드 2개, `pending` 4 (`pickExposedTargets`를 바로 부른다) |
| `few changed nodes give their slots to never-seen nodes` | 바뀐 노드 1개, 처음 보는 노드 6개 → 바뀐 노드 1개와 처음 보는 노드 4개 |
| `below-threshold success still records a fingerprint; failure does not` | 확률 0.1인 노드는 지문이 생기고 경고는 없다. `decide`가 throw한 노드는 지문이 없다. `console.warn`에 `"[exposed] gave up"` 한 번 |
| `prunes fingerprints of removed or db_public nodes` | 상태에서 지운 노드와 `db_public`이 걸린 노드의 id가 `exposedChecks`에서 빠진다 |
| `aborted signal keeps exposedChecks unchanged` | abort된 신호 → `exposedChecks`가 입력과 같고 `decide` 0번 |

- [ ] **Step 2: 실행해 실패를 확인한다**

Run: `npx vitest run --project node tests/unit/server-warnings.test.ts`
Expected: 새 테스트 FAIL

- [ ] **Step 3: `warnings.ts`를 고친다**

`judgeExposed`가 `{ warnings, checks, judged, failed, pending }`을 돌려주게 바꾼다. 한도 밖 노드를 고르던 `eligible.slice(limit)`를 `pickExposedTargets`로 바꾼다.

- [ ] **Step 4: 호출자 타입을 맞춘다**

`checkWarnings`를 부르는 곳은 `pipeline.ts`와 테스트뿐이다. 이 Task에서 `pipeline.ts`는 지문을 상태에 넣기만 한다. 빈 객체면 필드를 뺀다. 판정 수는 Task 5에서 기록에 넣는다. `tests/unit/pipeline-continue.test.ts`의 `checkWarnings` mock도 새 모양을 돌려주게 고친다.

```ts
const { exposedChecks: _old, ...rest } = state;
state = { ...rest, warnings: checked.warnings, ...(Object.keys(checked.exposedChecks).length ? { exposedChecks: checked.exposedChecks } : {}) };
```

- [ ] **Step 5: 테스트를 돌린다**

Run: `npx vitest run --project node tests/unit/server-warnings.test.ts tests/unit/pipeline-continue.test.ts tests/unit/pipeline-sessions.test.ts && npx tsc --noEmit`
Expected: PASS, 타입 오류 0

- [ ] **Step 6: Commit**

```bash
git add src/domain/types.ts src/server/chat/warnings.ts src/server/chat/pipeline.ts tests/unit/server-warnings.test.ts tests/unit/pipeline-continue.test.ts
git commit -m "feat(warnings): DB 노출은 바뀐 노드와 처음 보는 노드만 다시 판정한다"
```

---

### Task 4: `turn_logs` 표와 기록 객체

**Files:**
- Modify: `src/db/schema.ts` (끝에 `turnLogs`)
- Create: `src/db/migrations/0013_turn_logs.sql`와 meta. `npx drizzle-kit generate --name turn_logs`로 만든다.
- Create: `src/server/chat/turnLog.ts` (DB 없음)
- Create: `src/server/turnLogs.ts` (DB)
- Test: `tests/unit/turnLog.test.ts`, `tests/integration/turn-logs.test.ts`

**Interfaces:**
- 표 `turn_logs`는 설계 §1의 열 그대로다. drizzle 이름은 camelCase로 쓴다.
  - `userId`: `uuid().notNull().references(users.id, { onDelete: "cascade" })`
  - `diagramId`: `uuid()`, null 허용, `references(diagrams.id, { onDelete: "set null" })`
  - `kind`, `route`, `status`, `rejectReason`, `intent`, `clefIntent`, `clefWhy`, `error`: `text`. 앞의 넷은 `$type<…>()`로 타입을 준다.
  - `clefConfidence`: `real`
  - `*Ms`와 수 열: `integer`. `retried`는 `boolean`이다.
  - `skipCounts`: `jsonb.$type<Record<string, number>>()`
  - `version`, `nodes`, `edges`: `integer`
  - 인덱스: `turn_logs_created_at_idx (created_at)`, `turn_logs_user_created_idx (user_id, created_at)`
  - `kind`, `route`, `status`, `totalMs`만 not null이다. 나머지는 null 허용이다.
- `src/server/chat/turnLog.ts`:
  ```ts
  export type TurnKind = "chat" | "ask";
  export type TurnRoute = "draw" | "answer" | "history" | "layout" | "clarify" | "guide" | "none";
  export type TurnStatus = "complete" | "aborted" | "timeout" | "error" | "stale" | "busy" | "ai_unavailable" | "session_gone" | "rejected";
  export type RejectReason = "not_found" | "learning" | "not_diagram_session" | "node_gone";
  export type TurnLogRow = typeof turnLogs.$inferInsert; // id·createdAt 제외하고 채운다
  export interface TurnRecorder {
    set(fields: Partial<TurnLogRow>): void;
    time<T>(key: "classifyMs" | "modelMs" | "checkMs" | "saveMs", fn: () => Promise<T>): Promise<T>;
    fail(err: unknown): void;            // status 가 아직 없으면 "error" + error 글
    reject(err: unknown): boolean;       // rejectReasonOf 가 사유를 주면 rejected 로 두고 true
    row(): TurnLogRow;                   // totalMs 를 채우고, route 가 없으면 "none", status 가 없으면 "error"
  }
  export function startTurnLog(kind: TurnKind, userId: string, diagramId: string, now?: () => number): TurnRecorder;
  export function endStatus(s: "complete" | "aborted" | "error", outer: AbortSignal, timeout: AbortSignal): TurnStatus; // aborted 이면서 timeout.aborted && !outer.aborted → "timeout"
  export function rejectReasonOf(err: unknown): RejectReason | null; // NotFoundError → not_found, ValidationError(LEARNING_LOCKED_MESSAGE) → learning, 그 밖 ValidationError → not_diagram_session
  export function errorText(err: unknown): string; // `${name}: ${message}` 앞 200자
  ```
  - `reject`가 `not_found`를 주면 `diagramId`를 null로 둔다.
  - `time`은 `fn`이 throw해도 걸린 시간을 적는다.
  - `turnLog.ts`가 `turnLogs`에서 쓰는 것은 타입뿐이다(`import type`). DB는 불러오지 않는다.
- `src/server/turnLogs.ts`:
  - `writeTurnLog(rec: TurnRecorder): Promise<void>`: `row()`를 insert하고 `console.info("[turn]", row)`를 찍는다. insert가 실패하면 `console.error("turn log insert failed", errorText(err))`만 남기고 throw하지 않는다.
  - `TURN_LOG_KEEP_DAYS = 90`
  - `purgeTurnLogs(now?: Date): Promise<number>`: 지운 행 수를 돌려준다.
  - `startTurnLogPurge(): void`: 바로 한 번, 그 뒤 24시간마다 돈다. `setInterval(...).unref()`. 실패하면 `console.error`만 남긴다.

- [ ] **Step 1: 단위 테스트를 쓴다** (`tests/unit/turnLog.test.ts`)

| 테스트 | 기대 |
|---|---|
| `endStatus splits timeout from user abort` | `aborted` + 상한만 abort → `"timeout"`. 바깥도 abort → `"aborted"`. `complete`·`error` → 그대로 |
| `rejectReasonOf maps errors` | `new NotFoundError()` → `not_found`, `new ValidationError(LEARNING_LOCKED_MESSAGE)` → `learning`, `new ValidationError("x")` → `not_diagram_session`, `new Error()` → null |
| `reject not_found clears diagramId` | `row().diagramId === null`, `status "rejected"`, `rejectReason "not_found"` |
| `fail keeps an earlier status and trims error to 200` | `set({status:"stale"})` 다음 `fail(err)` → status `stale`. 300자 메시지 → `error.length === 200` |
| `time records ms even when fn throws` | 가짜 `now`로 120ms → `classifyMs === 120`, 예외는 그대로 올라간다 |
| `row defaults route none and status error, fills totalMs` | |

- [ ] **Step 2: 실행해 실패를 확인한다**

Run: `npx vitest run --project node tests/unit/turnLog.test.ts`
Expected: FAIL. 모듈이 없다.

- [ ] **Step 3: 스키마를 쓰고 마이그레이션을 만든다**

Run: `npx drizzle-kit generate --name turn_logs`
Expected: `src/db/migrations/0013_turn_logs.sql`에 `CREATE TABLE "turn_logs"`, 외래 키 둘, 인덱스 둘이 생긴다. SQL을 열어 `ON DELETE cascade`와 `set null`을 확인한다.

- [ ] **Step 4: `turnLog.ts`와 `turnLogs.ts`를 쓴다**

- [ ] **Step 5: 통합 테스트를 쓴다** (`tests/integration/turn-logs.test.ts`)

| 테스트 | 기대 |
|---|---|
| `writeTurnLog inserts one row` | `makeOwnedDiagram` 뒤 기록 → 행 1, 열 값이 일치 |
| `writeTurnLog swallows a foreign key failure` | 없는 uuid를 `diagramId`로 → throw 없음, `console.error` 한 번 |
| `purgeTurnLogs deletes rows older than 90 days only` | `created_at`이 91일 전인 행과 89일 전인 행 → 1을 돌려주고 89일 전 행만 남는다 |
| `deleting the diagram keeps the row with null diagram_id; deleting the user removes it` | |

- [ ] **Step 6: 테스트를 돌린다**

Run: `npx vitest run --project node tests/unit/turnLog.test.ts && npx vitest run --project integration tests/integration/turn-logs.test.ts`
Expected: PASS. 통합 테스트가 DB에 붙지 못하면 로컬 Docker Postgres(`docker compose up -d db`, 맨 위 개발용)가 떠 있는지 먼저 확인한다.

- [ ] **Step 7: Commit**

```bash
git add src/db/schema.ts src/db/migrations src/server/chat/turnLog.ts src/server/turnLogs.ts tests/unit/turnLog.test.ts tests/integration/turn-logs.test.ts
git commit -m "feat(db): 차례 기록 표 turn_logs 와 기록 객체·90일 지우기"
```

---

### Task 5: 대화 차례를 한 트랜잭션으로 저장하고 기록에 연결

**Files:**
- Modify: `src/server/chat/pipeline.ts` (`runChatTurn`, `sessionTurn`, `lockedTurn`)
- Test: `tests/integration/pipeline.test.ts`, `tests/unit/pipeline-continue.test.ts`, `tests/unit/pipeline-sessions.test.ts`

**Interfaces:**
- Consumes:
  - Task 3: `checkWarnings(...)`가 돌려주는 `exposedChecks`와 `exposed`
  - Task 4: `startTurnLog`, `endStatus`, `TurnRecorder`, `writeTurnLog`
  - 기존: `lockLatestNumber`, `StaleVersionError`(`@/server/versions`), `db`(`@/db/client`), `createMessage(..., tx)`, `applyFlowOps(..., { tx })`, `rewriteFlows(..., { tx })`
- Produces: `export const STALE_TURN_MESSAGE`. 문구는 Global Constraints에 있다.

**고칠 것**

1. **`runChatTurn`**
   - 맨 앞에서 `const log = startTurnLog("chat", args.userId, args.diagramId)`를 만든다.
   - 함수 전체를 `try { … } catch (err) { if (!log.reject(err)) log.fail(err); throw err; } finally { await writeTurnLog(log); }`로 감싼다.
   - 바쁨이면 `log.set({ status: "busy" })`, 세션이 없어졌으면 `log.set({ status: "session_gone" })`.
   - `log`는 `sessionTurn` → `lockedTurn`에 인자로 넘긴다.
2. **`lockedTurn`에서 기록에 넣을 것**
   - `route`
     - 학습 차례가 처리하면(`guided.handled`) `"guide"`. 이때 `status: "complete"`도 같이 둔다.
     - Qwen이 없으면 `"none"`. 이때 `status: "ai_unavailable"`.
     - 그 밖에는 `"history"`·`"layout"`·`"clarify"`·`"answer"`·`"draw"`.
   - 의도 판정
     - `intent`, `clefIntent`, `clefConfidence`, `clefWhy`를 지금 `[chat] intent` 줄과 같은 값으로 둔다.
     - 걸린 시간은 `classifyMs`.
     - `[chat] intent` 줄은 지운다.
   - Qwen 단계
     - try 블록 전체를 `log.time("modelMs", …)`로 감싼다.
     - `continuations`는 `draw` 안에서 `part`가 늘 때마다 센다.
     - 다그침 재시도를 했으면 `retried: true`.
     - `plainLines`도 넣는다. `[chat] plain text shown as say` 줄은 지운다.
   - 경고 점검
     - `checkWarnings`를 `log.time("checkMs", …)`로 감싼다.
     - `exposedJudged`, `exposedFailed`, `exposedPending`.
   - 끝에 넣을 것
     - `applied`, `changed`, `skipped`, `flowsSaved`, `skipCounts: tally.counts()`(비었으면 넣지 않는다)
     - `version`, `nodes`, `edges`
     - `status: endStatus(status, args.signal, timeout)`
     - `[chat] skipped` 줄은 지운다.
   - 이어 쓰기·재시도 진행 줄과 오류 줄은 그대로 둔다.
3. **저장 트랜잭션.** 지금 `createVersion`(508)부터 `createMessage`(562)까지를 아래 하나로 바꾼다. `settleTurn`과 `checkWarnings`는 트랜잭션 앞에 그대로 둔다.
   ```ts
   const startNumber = latest?.number ?? 0;
   await log.time("saveMs", () => db.transaction(async (tx) => {
     if (changed + assumed > 0) version = (await createVersion(diagramId, state, { …지금 값, tx, expectedLatest: startNumber })).number;
     else if (pendingFlowOps.length > 0) await lockLatestNumber(tx, diagramId, startNumber);
     if (splits.length > 0) { try { await tx.transaction((sp) => rewriteFlows(diagramId, …, { tx: sp })); } catch (err) { console.error("chat split flow steps failed", err); } }
     if (pendingFlowOps.length > 0) { try { const r = await tx.transaction((sp) => applyFlowOps(diagramId, state, pendingFlowOps, "ai", { tx: sp })); … } catch (err) { …지금과 같은 skip… } }
     // skipped·missing·content·meta 를 여기서 계산한다(흐름 거절 건너뜀이 들어간 뒤).
     assistant = await createMessage(diagramId, "assistant", content, meta, sessionId, tx);
   }));
   ```
   트랜잭션 밖으로 나온 뒤에 `warnings`와 `done`을 보낸다.
4. **stale 처리.** 트랜잭션을 `try`로 감싸고 `StaleVersionError`만 잡는다. 다른 오류는 그대로 올라간다.
   - `version = null`로 되돌린다.
   - 트랜잭션 밖에서 `createMessage(diagramId, "assistant", STALE_TURN_MESSAGE, { …intent, applied, changed, skipped, version: null, status: "error", says: [STALE_TURN_MESSAGE], ...counts() }, sessionId)`를 남긴다.
   - `emit({ t: "error", message: STALE_TURN_MESSAGE })`를 보낸다.
   - `emit(doneEvent({ version: null, status: "aborted", applied, changed, skipped, missing, ...counts(), assistantMessageId }))`를 보낸다.
   - 기록에는 `status: "stale"`, `error: errorText(err)`, `version: null`을 넣고 `return`한다.
5. **단위 테스트 mock 맞추기.** `pipeline-continue`와 `pipeline-sessions`의 단위 테스트에 아래 mock을 더한다. 단위 테스트는 DB에 붙지 못한다.
   - `vi.mock("@/db/client", () => ({ db: { transaction: async (fn) => fn(fakeTx) } }))`. 여기서 `fakeTx = { transaction: async (fn) => fn(fakeTx) }`다.
   - `vi.mock("@/server/turnLogs", () => ({ writeTurnLog: vi.fn(async () => {}) }))`
   - 기존 `@/server/versions` mock에 `lockLatestNumber: vi.fn(async () => 0)`와 `StaleVersionError`(진짜 클래스)를 더한다.

- [ ] **Step 1: 통합 테스트를 쓴다** (`tests/integration/pipeline.test.ts`, `describe("turn save and log")`)

`turn_logs`에서 `userId`로 읽는 작은 함수 `logsOf(userId)`를 파일 안에 둔다.

| 테스트 | 기대 |
|---|---|
| `a complete draw turn writes one complete log row` | `status "complete"`, `route "draw"`, `version`이 새 번호, `applied > 0`, `modelMs`와 `totalMs`가 null이 아님, `clefWhy` 있음 |
| `busy turn logs busy` | `holdDiagramLock`을 쥔 채 → `status "busy"`, `route "none"` |
| `no qwen logs ai_unavailable` | `qwen: null` → `status "ai_unavailable"` |
| `stream error logs error; timeout logs timeout` | `fakeQwen` `failAfter` → `"error"`, `turnTimeoutMs` 짧게와 `hang` → `"timeout"` |
| `someone else's diagram logs rejected without diagram_id` | 다른 사용자의 `diagramId`로 → `NotFoundError`가 올라가고, 행의 `status "rejected"`, `rejectReason "not_found"`, `diagramId null` |
| `assistant message failure rolls back the version` | `vi.spyOn(messagesModule, "createMessage")`로 `role === "assistant"`일 때 reject → 차례가 throw하고, 새 버전 없음, 행 `status "error"` |
| `flow save SQL failure keeps version and message (savepoint)` | `vi.spyOn(flowsModule, "applyFlowOps").mockImplementation(async (_d, _s, _o, _src, opts) => { await opts!.tx!.execute(sql\`select 1/0\`); throw new Error("unreachable"); })` → 버전과 응답 메시지가 남고, `skip` 이벤트 `"건너뜀: 흐름을 저장하지 못했어요"` |
| `stale structure turn saves only the notice` | `fakeQwen`의 `gate`로 Qwen을 멈춰 둔 사이 `createVersion(diagramId, s, { source: "form" })` → 차례 뒤 최신 버전이 끼워 넣은 것, 마지막 assistant 메시지 내용이 `STALE_TURN_MESSAGE`이고 `meta.status "error"`, 이벤트가 `error` 다음 `done{version:null,status:"aborted"}`, 행 `status "stale"` |
| `stale flow-only turn saves no flow` | 흐름 명령만 내는 차례에서 같은 끼워 넣기 → `listFlows`가 비었고, 안내 메시지와 `stale` 행 |
| `exposed fingerprints fill over turns` | 데이터 노드 7개 상태. 1차례 뒤 최신 상태 `exposedChecks` 5개, 2차례(데이터 노드와 이어지지 않은 노드 하나 추가) 뒤 7개, 3차례(노드 하나 이름 바꾸기) 때 `decide` 1번 |

이에 더해 `tests/unit/DiagramWorkspace.test.tsx`에 `a stale turn's done (version null, aborted) still reloads from the server`를 둔다. `onDone({ t: "done", version: null, status: "aborted", applied: 3, changed: 3, skipped: 0 })` 뒤 서버 다시 읽기(그 파일 mock의 `getDiagramAction` 같은 읽기 호출, 또는 `hookState.refresh`)가 한 번 더 불려야 한다. 브라우저 코드는 바꾸지 않을 것으로 보지만, 실패하면 그때 고친다.

- [ ] **Step 2: 실행해 실패를 확인한다**

Run: `npx vitest run --project integration tests/integration/pipeline.test.ts -t "turn save and log"`
Expected: FAIL

- [ ] **Step 3: `pipeline.ts`를 위 "고칠 것" 대로 바꾼다**

- [ ] **Step 4: 테스트를 돌린다**

Run: `npx vitest run --project integration tests/integration/pipeline.test.ts tests/integration/flows.test.ts tests/integration/link-guess.test.ts tests/integration/session-race.test.ts && npx vitest run --project node tests/unit/pipeline-continue.test.ts tests/unit/pipeline-sessions.test.ts && npx tsc --noEmit`
Expected: PASS. 옛 테스트가 `[chat] intent`나 `[chat] skipped` 로그를 보고 있었으면 `[turn]` 줄이나 `turn_logs` 행을 보도록 바꾼다.

- [ ] **Step 5: Commit**

```bash
git add src/server/chat/pipeline.ts tests/integration/pipeline.test.ts tests/unit/pipeline-continue.test.ts tests/unit/pipeline-sessions.test.ts
git commit -m "feat(chat): 차례 저장을 한 트랜잭션으로 묶고 끼어든 쓰기는 덮지 않으며 차례마다 기록을 남긴다"
```

---

### Task 6: 노드 질문 차례 기록

**Files:**
- Modify: `src/server/chat/ask.ts`
- Test: `tests/integration/ask.test.ts`

**Interfaces:**
- Consumes: Task 4의 `startTurnLog("ask", …)`, `writeTurnLog`, `endStatus`

**고칠 것**
- `runAskTurn`도 `runChatTurn`과 같은 `try`/`catch`/`finally`로 감싼다.
- 사유는 이렇게 정한다.
  - 노드가 사라진 경우(`gone`)는 잠금 앞이든 뒤든 `rejected`와 `node_gone`이다.
  - 세션의 노드가 맞지 않아 나는 `ValidationError`는 `not_diagram_session`으로 둔다. 이 세션이 이 길에 맞지 않는다는 뜻이다(설계자 판단).
- 바쁨은 `busy`, 세션이 없어지면 `session_gone`, Qwen이 없으면 `ai_unavailable`이다.
- 구성 변경으로 넘긴 경우(handoff)는 `route "answer"`, `status "complete"`이고, `modelMs`는 비운다.
- 답한 경우는 `route "answer"`다. `modelMs`, `classifyMs`, `intent`를 넣고, `status`는 `endStatus(...)`로 정한다.
- `nodes`, `edges`, `version: null`을 넣는다.

- [ ] **Step 1: 통합 테스트를 쓴다** (`describe("ask turn log")`)

| 테스트 | 기대 |
|---|---|
| `answered ask logs complete with kind ask` | `kind "ask"`, `route "answer"`, `status "complete"` |
| `missing node logs rejected node_gone` | |
| `busy ask logs busy` | |

- [ ] **Step 2: 실패를 확인한다.** `npx vitest run --project integration tests/integration/ask.test.ts -t "ask turn log"` → FAIL

- [ ] **Step 3: `ask.ts`를 고친다**

- [ ] **Step 4: 테스트를 돌린다.** `npx vitest run --project integration tests/integration/ask.test.ts && npx vitest run --project node tests/unit/ask-route.test.ts` → PASS

- [ ] **Step 5: Commit**

```bash
git add src/server/chat/ask.ts tests/integration/ask.test.ts
git commit -m "feat(chat): 노드 질문 차례도 차례 기록을 남긴다"
```

---

### Task 7: 서버가 켜질 때 90일 지우기

**Files:**
- Modify: `src/instrumentation.ts`, `src/instrumentation-node.ts`
- Test: `tests/unit/instrumentation.test.ts` (새 파일)

**Interfaces:**
- Consumes: Task 4의 `startTurnLogPurge`
- Produces:
  - `instrumentation-node.ts`에 `startBackgroundJobs(): Promise<void>`를 둔다. 안에서 `@/server/turnLogs`를 동적 import해 `startTurnLogPurge()`를 부른다.
  - `register()`의 순서:
    1. nodejs가 아니거나 빌드 단계면 끝낸다.
    2. `instrumentation-node`를 import한다.
    3. production이면 `checkProductionEnv()`를 부른다.
    4. `NODE_ENV !== "test"`면 `startBackgroundJobs()`를 부른다.

- [ ] **Step 1: 테스트를 쓴다.** `./instrumentation-node`를 mock하고, 환경 변수를 바꿔 가며 확인한다.

| 조건 | `checkProductionEnv` | `startBackgroundJobs` |
|---|---|---|
| production | 불림 | 불림 |
| development | 불리지 않음 | 불림 |
| test | 불리지 않음 | 불리지 않음 |
| `NEXT_RUNTIME=edge` | 불리지 않음 | 불리지 않음 |
| `NEXT_PHASE=phase-production-build` | 불리지 않음 | 불리지 않음 |

- [ ] **Step 2: 실패를 확인한다.** `npx vitest run --project node tests/unit/instrumentation.test.ts` → FAIL

- [ ] **Step 3: 고친다**

- [ ] **Step 4: 테스트를 돌린다.** `npx vitest run --project node tests/unit/instrumentation.test.ts tests/unit/env.test.ts` → PASS

- [ ] **Step 5: Commit**

```bash
git add src/instrumentation.ts src/instrumentation-node.ts tests/unit/instrumentation.test.ts
git commit -m "feat(ops): 서버가 켜질 때와 하루마다 90일 지난 차례 기록을 지운다"
```

---

### Task 8: 운영 로그 크기, 조회 예시, 옛 주석

**Files:**
- Modify: `deploy/compose.yml`
  - 맨 위에 `x-logging: &logging` 앵커를 둔다. `driver: json-file`, `options: { max-size: "10m", max-file: "5" }`.
  - `db`, `app`, `caddy`, `backup`, `tools`에 `logging: *logging`을 넣는다.
- Modify: `docs/deploy.md`
  - 「자주 쓰는 명령」에 "서비스마다 로그 최대 50MB(10MB × 5)"를 적는다.
  - 새 절 「차례 기록 보기」를 만들고, `docker compose exec db psql -U infrasketch -d infrasketch -c "…"` 꼴로 조회 셋을 적는다.
    1. 최근 7일 `kind, status`별 수
    2. 최근 7일 `classify_ms`, `model_ms`, `check_ms`, `save_ms`, `total_ms`의 p90(`percentile_cont(0.9) within group (order by …)`)
    3. 최근 7일 `skip_counts` 키별 합 상위 10개(`jsonb_each_text`)
  - 배포 절차에 마이그레이션 `0013` 한 줄을 넣는다.
- Modify: `src/server/mcp/apply.ts:240-241`, `:287`
  - "잠금 없이 버전을 만드는 브라우저 쓰기" 주석을 지금 코드에 맞게 고친다.
  - 지금은 모든 버전 쓰기가 `withDiagramLock`을 거친다. 이 확인은 잠금 연결이 끊겨 잠금이 풀린 경우를 막는 보험이다.
  - 코드는 바꾸지 않는다.

- [ ] **Step 1: compose를 검사한다**

Run: `MSYS_NO_PATHCONV=1 POSTGRES_PASSWORD=x APP_URL=http://localhost AUTH_SECRET=0123456789abcdef0123456789abcdef docker compose -f deploy/compose.yml config`
Expected: 서비스 다섯 모두에 `logging: driver: json-file, options: max-file: "5", max-size: 10m`이 나온다. 필수 변수 오류가 더 나오면 `deploy/.env.example`에 있는 이름의 가짜 값을 명령에 더한다. 비밀값 파일은 열지 않는다.

- [ ] **Step 2: 로컬 Docker로 띄워 확인한다**

`COMPOSE_PROJECT_NAME=infrasketch-verify`로, 메모리의 지난 검증 방식대로 포트 8088에 띄운다. 그다음 이렇게 확인한다.
- `docker inspect infrasketch-verify-app-1 --format '{{json .HostConfig.LogConfig}}'` → `{"Type":"json-file","Config":{"max-file":"5","max-size":"10m"}}`
- 마이그레이션을 적용한 뒤 `\d turn_logs`

확인이 끝나면 `docker compose down -v`로 모두 지운다.

- [ ] **Step 3: Commit**

```bash
git add deploy/compose.yml docs/deploy.md src/server/mcp/apply.ts
git commit -m "chore(deploy): 컨테이너 로그를 10MB×5 로 묶고 차례 기록 조회 예시를 적는다"
```

---

### Task 9: 전체 확인

- [ ] **Step 1:** `npx tsc --noEmit && npm run lint` → 오류 0
- [ ] **Step 2:** `npm test` → PASS
- [ ] **Step 3:** `npm run test:int` → PASS
- [ ] **Step 4:** `git diff main --stat`에 `.env`나 비밀값 파일이 없는지 본다.
- [ ] **Step 5:** 사용자에게 보고한다. docs 사이트 갱신(`infra-architecture-docs` worktree에서 `architecture.md`와 `getting-started.md`, `npm run docs:refresh && npm run build`)은 사용자가 main에 합치라고 한 뒤 `git merge main`으로 한다. 지금 이 브랜치에서는 하지 않는다.
