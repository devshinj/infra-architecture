# 배치 방향 고르기 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 구성도를 위→아래뿐 아니라 왼쪽→오른쪽으로도 배치하고, 대화("가로로 정렬", "가로로 너무 길어", "반대로")와 도구 띠 메뉴로 방향을 고르며, 고른 방향을 구성도마다 저장한다.

**Architecture:** ELK 에 `RIGHT` 를 넘기고, 결과를 가로·세로를 바꾼 "위→아래 기준 틀"로 옮겨 지금의 길찾기(`route()`)를 그대로 돌린 뒤 화면 틀로 되돌려 `assemble()` 한다(위→아래에서는 이음매가 항등). 방향 해석은 AI 없이 `domain/layoutRequest.ts` 가 하고, 서버는 `relayout` 이벤트에 방향을 싣는다. 화면은 `Canvas` 안의 `arrange(choice)` 한 곳에서 버튼 메뉴와 대화 요청을 받아, `fit` 이면 두 방향을 배치해 보이는 캔버스 비율에 가까운 쪽을 고른다.

**Tech Stack:** Next.js 15 / React 19, TypeScript, elkjs, Drizzle(PostgreSQL), vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-02-layout-direction-design.md`

## Global Constraints

- **위→아래 결과는 한 픽셀도 바뀌지 않는다.** Task 1 이 만드는 위→아래 지문(`tests/fixtures/layout/down-golden.json`)과 기존 `tests/fixtures/layout/baseline.json` 의 `default`·`expanded` 값은 이 계획 끝까지 그대로다. 하나라도 바뀌면 멈추고 알린다.
- 방향 값은 `"down" | "right"` 두 가지. 저장 칸 `diagrams.layout_direction`(text, NOT NULL, 기본값 `'down'`). 마이그레이션 번호 `0014`.
- **`npm run db:migrate` 를 돌리지 않는다. 저장소 루트 `.env` 를 열거나 읽지 않는다.** 마이그레이션 파일은 `npx drizzle-kit generate --name layout_direction` 으로 만든다(이 명령은 DB 에 붙지 않는다). 적용은 사용자가 한다.
- 3000 번 포트의 개발 서버를 끄지 않는다. 띄운 서버·백그라운드 작업은 끝나면 모두 내린다.
- `git stash` 를 맨몸으로 쓰지 않는다.
- 방향을 고르는 데 AI 를 부르지 않는다. 같은 글에는 늘 같은 결과.
- 답 문구(그대로):
  - `down`: `위에서 아래로 다시 정렬했어요.`
  - `right`: `왼쪽에서 오른쪽으로 다시 정렬했어요.`
  - `fit`: `화면에 맞는 방향으로 다시 정렬했어요.`
  - `unsupported`: `종류끼리 모으는 정렬은 아직 못 해요. '가로로 정렬'이나 '세로로 정렬'처럼 방향은 바꿀 수 있어요.`
- 메뉴 글(그대로): 단추 `자동 정렬`, 항목 `화면에 맞게` / `위→아래` / `왼쪽→오른쪽`.
- MCP 도구는 바꾸지 않는다.
- 주석·시험 이름은 지금 코드처럼 한국어로 쓴다.
- 커밋 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **배치가 아직 없을 때 온 `fit` 요청**(빈 구성도, 배치 계산 중, 캔버스 크기 0): 지금 방향을 그대로 쓰고 고정 위치만 지운다. 예외가 나지 않는다. → Task 6 시험.
2. **왼쪽→오른쪽에서 노드를 옮긴 뒤(고정 노드가 있는 배치)**: 고정 자리를 지키고 선은 꺾은선으로 다시 그리며 예외가 없다. → Task 2 시험.
3. **방향 저장 실패**(서버 동작이 실패를 돌려줌): 다른 서버 동작 실패처럼 오류를 보이고, 이번 화면은 고른 방향으로 남는다. → Task 6 시험.
4. **잘못된 방향 값이 서버 동작에 옴**(`"up"`, `null`, 객체): `ValidationError`, DB 값은 그대로. → Task 4 시험.
5. **방향어와 "끼리"가 섞인 글, 방향어 없는 불평**("서버끼리 가로로 정렬" → `unsupported`, "너무 길어서 보기 힘들어 다시 정렬해 줘" → `fit`). → Task 3 예문 표.

---

## 파일 지도

| 파일 | 할 일 |
|---|---|
| `src/domain/layoutRequest.ts` (새) | `LayoutDirection`·`ArrangeChoice`·`LayoutRequest` 타입, `parseLayoutRequest`, `isLayoutDirection` |
| `src/canvas/layout.ts` | `opts.direction`, ELK 방향, 기준 틀 이음매, 방향을 타는 7곳 |
| `src/canvas/layoutMetrics.ts` | `viewLayout`·`defaultViewLayout` 에 방향 인자 |
| `src/canvas/fitDirection.ts` (새) | `closerDirection`, `chooseFitDirection` |
| `src/canvas/ArrangeMenu.tsx` (새) | "자동 정렬 ▾" 메뉴 |
| `src/canvas/Canvas.tsx`, `useDiagramView.ts` | 방향 prop, `arrange(choice)`, `arrangeRequest` |
| `src/canvas/useCamera.ts`, `offscreen.ts`, `roving.ts` | 진입 줄, 아래쪽 표시, 열 단위 순서 |
| `src/canvas/usePopover.ts` | `moveMenuFocus` 가 `menuitemradio` 도 옮겨 다님 |
| `src/db/schema.ts`, `src/db/migrations/0014_layout_direction.sql` | `diagrams.layout_direction`, `turn_logs.layout_request` |
| `src/server/projects.ts`, `src/app/(app)/actions.ts` | `setLayoutDirection`, `setLayoutDirectionAction`, 조회·복제 |
| `src/server/chat/events.ts`, `pipeline.ts`, `src/server/llm/clef.ts` | `relayout.direction`, 답 문구, 기록, Clef 설명 |
| `src/ui/chat/useChatTurn.ts`, `src/ui/DiagramWorkspace.tsx`, 구성도 `page.tsx` | 방향 상태·저장, 대화 요청 전달 |

---

### Task 1: 위→아래 지문과 기준 틀 이음매

**Files:**
- Create: `src/domain/layoutRequest.ts` (이 Task 에서는 타입과 `isLayoutDirection` 만)
- Create: `tests/unit/layoutDownGolden.test.ts`, `tests/fixtures/layout/down-golden.json`
- Modify: `src/canvas/layout.ts:252` (`layoutDiagram`), `:313` (ELK 방향), `:499-502`·`:830-993` (이음매)
- Modify: `src/canvas/layoutMetrics.ts:127,142`
- Test: `tests/unit/layout.test.ts` (왼쪽→오른쪽 시험 추가)

**Interfaces:**
- Produces:
  - `export type LayoutDirection = "down" | "right";`
  - `export type ArrangeChoice = LayoutDirection | "fit";`
  - `export type LayoutRequest = LayoutDirection | "flip" | "fit" | "unsupported";`
  - `export function isLayoutDirection(v: unknown): v is LayoutDirection`
  - `layoutDiagram(g, pinned, opts: { reorder?: boolean; direction?: LayoutDirection } = {})` — `direction` 기본 `"down"`.
  - `viewLayout(g: DisplayGraph, direction: LayoutDirection = "down")`, `defaultViewLayout(state, direction: LayoutDirection = "down")`

- [ ] **Step 1: 지문 시험을 먼저 쓴다 (코드를 바꾸기 전)**

`tests/unit/layoutDownGolden.test.ts`: `baseline.json` 의 구성도마다 기본 화면(`defaultViewLayout(state)`)과 모두 펼친 화면(`viewLayout(buildDisplayGraph(st, { ...defaultDisplayOptions(st), collapsed: new Set() }))`)의 `Layout` 을 `JSON.stringify` 해 sha256 을 만든다. `down-golden.json` 의 `{ [name]: { default: hash, expanded: hash } }` 와 같아야 한다. 환경 변수 `UPDATE_GOLDEN=1` 이면 파일을 쓰고 통과한다. 시험 제한 시간은 `layoutRegression.test.ts` 와 같은 30초.

- [ ] **Step 2: 지금 코드로 지문을 만든다**

Run: `UPDATE_GOLDEN=1 npx vitest run tests/unit/layoutDownGolden.test.ts`
그다음 `npx vitest run tests/unit/layoutDownGolden.test.ts` → PASS.
커밋: `test(layout): 위→아래 배치 지문을 기록한다`

- [ ] **Step 3: 왼쪽→오른쪽 시험을 쓴다**

`tests/unit/layout.test.ts` 에 추가(위→아래를 전제한 34·49·58·84·93·109·128·431 줄 시험은 그대로 둔다). 각 시험은 `layoutDiagram(g, {}, { direction: "right" })`:
- 사슬 a→b→c(영역 없음): `a.x + a.width <= b.x`, `b.x + b.width <= c.x`(흐름이 왼쪽에서 오른쪽).
- 영역 안 노드: 노드 `y >= 영역.y + GROUP_PAD.top`(영역 이름 머리는 화면 위쪽).
- 외부 서비스 영역(`external_service`, 최상위)이 있는 구성도: 외부 영역 `y >= 본 구성 노드들의 가장 아래 끝`(본 구성 아래 한 줄).
- `direction` 을 안 주면 `{ direction: "down" }` 과 같은 결과(`toEqual`).

Run: `npx vitest run tests/unit/layout.test.ts` → 새 시험 FAIL.

- [ ] **Step 4: 이음매를 넣는다**

`layoutDiagram` 안에서:
- `runElk` 의 루트 `"elk.direction"` 을 `direction === "right" ? "RIGHT" : "DOWN"` 로.
- `const frame = direction === "right" ? transpose : identity` 꼴의 두 함수: `ElkRun`(rects·edges)과 `Routed`(rects·points) 의 모든 사각형 `x↔y, width↔height`, 모든 점 `x↔y`. 위→아래면 입력을 그대로 돌려준다(복사하지 않는다 — 지문이 같아야 한다).
- `main`·`laneRuns` 를 받자마자 기준 틀로 옮긴다(`route()` 와 `openGap` 은 기준 틀에서만 돈다).
- `assemble(x)` 를 부르는 세 곳(`assemble(best)`, `assemble(r)`, `assemble(route(next, roomFor))`)을 `assemble(toScreen(x))` 로 바꾼다.
- 983 줄의 막힌 이름 구간은 화면 좌표의 이름 자리를 기준 틀로 바꿔 잰다(위→아래면 지금과 같은 `p.y`, 왼쪽→오른쪽이면 `p.x`).

**ELK 확인(설계 위험 2):** s1·state-50 을 왼쪽→오른쪽으로 배치해 노드 겹침이 없고, Step 3 시험이 통과하는지 본다. 기준 틀에서 길찾기가 꺾은선(`degraded`)을 위→아래보다 눈에 띄게 많이 내면, ELK 에 `DOWN` 과 가로·세로를 바꾼 크기를 넘기고 결과를 돌리는 쪽으로 물러선다(이음매 위치는 같다). 어느 쪽을 썼는지 보고에 적는다.

- [ ] **Step 5: `viewLayout`·`defaultViewLayout` 에 `direction` 인자를 더한다**

- [ ] **Step 6: 시험**

Run: `npx vitest run tests/unit/layoutDownGolden.test.ts tests/unit/layout.test.ts tests/unit/layout-order.test.ts tests/unit/layoutRegression.test.ts`
Expected: 모두 PASS(지문·위→아래 기준선이 그대로).

- [ ] **Step 7: 커밋** — `feat(layout): 왼쪽→오른쪽 배치를 기준 틀 이음매로 넣는다`

---

### Task 2: 왼쪽→오른쪽에서 방향을 타는 곳과 기준선

**Files:**
- Modify: `src/canvas/layout.ts` — `NODE.layerGap` 쓰는 곳(ELK `spacing.nodeNodeBetweenLayers`), `rowSpacing`(296-304), `LABEL_ROOM`(63) 쓰는 곳, `nameBands`(587), 외부 열 오프셋(536)
- Modify: `tests/fixtures/layout/baseline.json` (`defaultRight`·`expandedRight` 추가), `tests/unit/layoutRegression.test.ts`
- Test: `tests/unit/layout.test.ts`

**Interfaces:**
- Consumes: Task 1 의 `layoutDiagram(..., { direction })`, `viewLayout(g, direction)`, `defaultViewLayout(state, direction)`.
- Produces: `baseline.json` 각 구성도에 `defaultRight: LayoutMetrics`, `expandedRight: LayoutMetrics`.

위→아래 값은 하나도 바꾸지 않는다. 아래는 모두 `direction === "right"` 일 때만 다른 값을 쓴다.

| 곳 | 왼쪽→오른쪽 |
|---|---|
| 층 사이 간격 | 층 사이 선이 가로라 이름 폭이 들어가야 한다. 값은 측정으로 정한다(이름 겹침 0 과 비율 사이에서 고른 값과 이유를 주석에 남긴다) |
| `rowSpacing` | 구성원이 세로로 쌓이므로 이름 상자 **높이** + 양쪽 `(NODE_RING + ROW_GAP)` |
| `LABEL_ROOM` | 기준 틀의 가로 토막은 화면의 세로 토막: 이름 상자 반 **폭** 기준 |
| `nameBands` | 기준 틀에서는 영역 왼쪽 `GROUP_PAD.top` 폭 띠(화면에서 위쪽 머리) |
| 외부 열 오프셋(536) | 기준 틀 축에 맞는 패딩(`GROUP_PAD.side`) |

- [ ] **Step 1: 고정 노드 시험을 쓴다 (Review Focus 2)**

`tests/unit/layout.test.ts`: 영역 둘·외부 영역 하나가 있는 구성도를 `{ direction: "right" }` 로, 노드 하나를 `pinned` 에 두고 배치한다. 그 노드 `x·y` 가 고정 값과 같고, 그 노드에 닿는 선은 끝점이 노드 상자 테두리 위에 있으며, 예외가 없다.

- [ ] **Step 2: 왼쪽→오른쪽 기준선 시험을 쓴다**

`layoutRegression.test.ts` 에 `test.each` 두 개를 더한다: `defaultViewLayout(load(name), "right")`, 모두 펼친 화면 `viewLayout(..., "right")`. 기대는 위→아래 시험과 같은 규칙: `labelViolations` 0, `labelMissing` 0, `throughNode` 0, 기본 화면 `parallelPx` 0, 펼친 화면 `parallelPx` ≤ 기준, `crossings`·`bends`·`zoneHeadCrossings` ≤ 기준. `baseline` 타입에 `defaultRight`·`expandedRight` 를 더한다. 파일 머리 주석에 왼쪽→오른쪽 기준선을 언제 어떻게 쟀는지 한 단락 더한다.

Run: `npx vitest run tests/unit/layoutRegression.test.ts` → 새 시험 FAIL(기준값 없음).

- [ ] **Step 3: 다섯 곳을 고치고, 이름 겹침 0·빠진 이름 0·노드 통과 0 이 될 때까지 값을 잰다**

모든 구성도의 기본·펼친 화면을 왼쪽→오른쪽으로 잰다(`measureLayout`, 측정용 스크립트는 커밋하지 않는다). 층 간격은 후보 값 두세 개를 재서 `aspect` 와 이름 겹침을 표로 보고에 남긴다.

- [ ] **Step 4: 잰 값을 `baseline.json` 의 `defaultRight`·`expandedRight` 에 적는다** (위→아래 값은 건드리지 않는다)

- [ ] **Step 5: 시험**

Run: `npx vitest run tests/unit/layoutDownGolden.test.ts tests/unit/layout.test.ts tests/unit/layout-order.test.ts tests/unit/layoutRegression.test.ts`
Expected: 모두 PASS. `git diff tests/fixtures/layout/baseline.json` 에 위→아래 값 변화가 없다.

- [ ] **Step 6: 커밋** — `feat(layout): 왼쪽→오른쪽 배치의 층 간격·이름 자리를 맞추고 기준선을 잰다`

---

### Task 3: 정렬 요청 해석

**Files:**
- Modify: `src/domain/layoutRequest.ts`
- Test: `tests/unit/layoutRequest.test.ts` (새)

**Interfaces:**
- Produces: `export function parseLayoutRequest(text: string): LayoutRequest`

규칙(설계 "대화" 절): `unsupported` 를 먼저 본다 → `flip` → 불평(방향어 + 길어·넓어·늘어져·퍼져 → 반대 방향) → 방향어(가로·옆으로·좌우·왼쪽에서 오른쪽 → `right`, 세로·위아래·위에서 아래 → `down`) → 그 밖 `fit`. 정규식 세부는 구현자가 정하되 아래 표를 모두 통과해야 한다.

- [ ] **Step 1: 예문 표 시험을 쓴다**

```ts
const CASES: [string, LayoutRequest][] = [
  // 사용자가 실제로 보낸 세 문장
  ["정렬을 보기쉽게 다시 해줘", "fit"],
  ["가로로 정렬", "right"],
  ["서버끼리 정렬", "unsupported"],
  // 방향
  ["옆으로 펼쳐 줘", "right"],
  ["왼쪽에서 오른쪽으로 배치해 줘", "right"],
  ["좌우로 놓아 줘", "right"],
  ["세로로 정렬해 줘", "down"],
  ["위에서 아래로 다시 배치", "down"],
  ["위아래로 정렬", "down"],
  // 불평은 반대 방향
  ["가로로 너무 길어", "down"],
  ["옆으로 너무 넓어서 보기 힘들어", "down"],
  ["세로로 너무 길어져서 다시 정렬해 줘", "right"],
  ["위아래로 늘어져 있어", "right"],
  // 뒤집기
  ["반대로 정렬해 줘", "flip"],
  ["방향 돌려서 다시 배치", "flip"],
  ["뒤집어 줘", "flip"],
  // 못 하는 것이 먼저
  ["서버끼리 가로로 정렬", "unsupported"],
  ["종류별로 모아서 정렬해 줘", "unsupported"],
  ["DB 들 묶어서 배치해 줘", "unsupported"],
  // 방향 말 없음
  ["다시 정렬", "fit"],
  ["자동 정렬", "fit"],
  ["너무 길어서 보기 힘들어 다시 정렬해 줘", "fit"],
  ["보기 좋게 다시 배치해 줘", "fit"],
];
test.each(CASES)("%s → %s", (text, want) => expect(parseLayoutRequest(text)).toBe(want));
```

Run: `npx vitest run tests/unit/layoutRequest.test.ts` → FAIL.

- [ ] **Step 2: `parseLayoutRequest` 를 쓴다**

- [ ] **Step 3: 시험** — 같은 명령 → PASS

- [ ] **Step 4: 커밋** — `feat(chat): 정렬 요청 글에서 배치 방향을 읽는다`

---

### Task 4: 방향 저장

**Files:**
- Modify: `src/db/schema.ts:84-100` (`diagrams.layoutDirection`), `:312-347` (`turnLogs.layoutRequest`)
- Create: `src/db/migrations/0014_layout_direction.sql`, `src/db/migrations/meta/0014_snapshot.json`, `meta/_journal.json` 갱신 (`npx drizzle-kit generate --name layout_direction`)
- Modify: `src/server/projects.ts:124-139` (`getOwnedDiagram` 이 `layoutDirection` 도 고름), `:312` (`insertCopy`), `:340-348` (`duplicateDiagram`), 새 `setLayoutDirection`
- Modify: `src/app/(app)/actions.ts` (새 `setLayoutDirectionAction`, `clearPinnedAction` 옆)
- Test: `tests/integration/` 의 구성도 저장 시험 파일(지금 `savePinnedPositions`·`duplicateDiagram` 을 시험하는 파일에 더한다)

**Interfaces:**
- Consumes: `isLayoutDirection`, `LayoutDirection`, `LayoutRequest` (Task 1·3).
- Produces:
  - `diagrams.layoutDirection: text("layout_direction").$type<LayoutDirection>().notNull().default("down")`
  - `turnLogs.layoutRequest: text("layout_request").$type<LayoutRequest>()` (NULL 허용, `layout` 경로에서만 채움)
  - `getOwnedDiagram(...)` 결과에 `layoutDirection: LayoutDirection`
  - `export async function setLayoutDirection(userId: string, diagramId: string, direction: unknown): Promise<void>` — `isLayoutDirection` 이 아니면 `ValidationError("배치 방향이 올바르지 않습니다")`, 소유 확인은 `getOwnedDiagram`, `updatedAt` 도 갱신(고정 위치 저장과 같음).
  - `export async function setLayoutDirectionAction(diagramId: string, direction: LayoutDirection): Promise<ActionResult>` — `runResult` 로 감싸고 `refreshDiagram()`.
  - `insertCopy(projectId, base, keepBase = false, layoutDirection: LayoutDirection = "down")`

- [ ] **Step 1: 통합 시험을 쓴다**
  - 새 구성도의 `getOwnedDiagram(...).layoutDirection` 은 `"down"`.
  - `setLayoutDirection(owner, id, "right")` 뒤 `"right"`.
  - 남의 구성도 → `NotFoundError`, 값 그대로.
  - `"up"`, `null`, `{}` → `ValidationError`, 값 그대로 (Review Focus 4).
  - `"right"` 인 구성도를 `duplicateDiagram` → 사본도 `"right"`.

Run: `npm run test:int -- <그 파일>` → FAIL. (5433 테스트 DB 가 없으면 `DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/infrasketch_test` 를 앞에 붙인다.)

- [ ] **Step 2: 스키마 두 칸을 더하고 마이그레이션을 만든다**

Run: `npx drizzle-kit generate --name layout_direction`
Expected: `0014_layout_direction.sql` 에 `ALTER TABLE "diagrams" ADD COLUMN "layout_direction" text DEFAULT 'down' NOT NULL;` 와 `ALTER TABLE "turn_logs" ADD COLUMN "layout_request" text;` 두 줄만 있다. 다른 줄이 생기면 멈추고 알린다.

- [ ] **Step 3: `getOwnedDiagram`·`insertCopy`·`duplicateDiagram`·`setLayoutDirection`·`setLayoutDirectionAction` 을 쓴다**

- [ ] **Step 4: 시험**

Run: `npm run test:int -- <그 파일>` 그리고 `npx tsc --noEmit`
Expected: PASS, 타입 오류 없음.

- [ ] **Step 5: 커밋** — `feat(db): 구성도마다 배치 방향을 저장한다 (마이그레이션 0014)`

---

### Task 5: 대화의 정렬 경로

**Files:**
- Modify: `src/server/chat/events.ts:97`
- Modify: `src/server/chat/pipeline.ts:57`, `:320-325`
- Modify: `src/server/llm/clef.ts:130`, `tests/fixtures/intent/cases.json`
- Test: `tests/integration/pipeline.test.ts:31,495-509`

**Interfaces:**
- Consumes: `parseLayoutRequest`, `getOwnedDiagram(...).layoutDirection`, `turnLogs.layoutRequest`.
- Produces:
  - `ChatEvent` 의 `| { t: "relayout"; direction?: ArrangeChoice }` — 값이 없으면(옛 서버) 받는 쪽이 저장된 방향으로 다시 정렬한다.
  - `export function layoutReply(r: ArrangeChoice | "unsupported"): string` — Global Constraints 의 네 문구. `LAYOUT_REPLY` 는 지운다.

- [ ] **Step 1: 통합 시험을 고치고 더한다**

`LAYOUT_TEXT` 상수를 지우고 `layoutReply` 를 불러 쓴다. 모두 `clef: fakeClef({ intent: "layout", confidence: 0.8 })`, `qwen: neverQwen`:
- "가로로 정렬" → 이벤트 `["start","say","relayout","done"]`, `relayout.direction === "right"`, say 는 `layoutReply("right")`, 버전 수 그대로.
- "구성도 좀 정리해줘"(기존 시험) → `direction: "fit"`, say 는 `layoutReply("fit")`.
- 저장 방향 `"right"` 인 구성도(`setLayoutDirection` 으로 둔다)에 "반대로 정렬해 줘" → `direction: "down"`, say 는 `layoutReply("down")`.
- "서버끼리 정렬" → 이벤트 `["start","say","done"]`(relayout 없음), say 는 `layoutReply("unsupported")`.
- 차례 기록 줄의 `route === "layout"`, `layoutRequest` 가 각각 `"right"`·`"fit"`·`"flip"`·`"unsupported"`(지금 이 파일이 turn_logs 를 읽는 방식대로).

Run: `npm run test:int -- tests/integration/pipeline.test.ts` → FAIL.

- [ ] **Step 2: `events.ts`·`pipeline.ts` 를 고친다**

`layout` 경로: `const req = parseLayoutRequest(clean)`; `flip` 이면 `getOwnedDiagram(args.userId, diagramId)` 의 `layoutDirection` 을 뒤집는다; `log.set({ route: "layout", layoutRequest: req })`; 답을 `says` 에 넣고 `say` 를 보낸 뒤, `unsupported` 가 아니면 `emit({ t: "relayout", direction })`. AI·버전은 지금처럼 없다.

- [ ] **Step 3: 시험** — 같은 명령 → PASS

- [ ] **Step 4: 커밋** — `feat(chat): 정렬 요청에 방향을 싣고 한 일을 그대로 답한다`

- [ ] **Step 5: 의도 평가 문장을 먼저 더하고 따로 커밋한다**

`tests/fixtures/intent/cases.json` 에 `want: "layout"`, `qwen: { expect: "skip" }` 로 세 줄: `l-horizontal` "가로로 정렬", `l-too-long` "세로로 너무 길어 다시 정렬해 줘", `l-by-kind` "서버끼리 정렬". 커밋: `test(intent): 방향 정렬 요청 문장을 평가에 더한다` (이 커밋이 "바꾸기 전" 비교점이다.)

- [ ] **Step 6: Clef `layout` 설명을 고친다**

`clef.ts:130` 의 설명에 "가로·세로 방향을 바꾸거나 한쪽으로 길어진 배치를 고쳐 달라는 요청"을 더한다. 문구는 짧게 둔다(길면 다른 문장 확신도가 떨어진다). 이 설명을 스냅숏으로 잡는 단위 시험이 있으면 함께 갱신한다.

Run: `npm test` → PASS.
커밋: `feat(chat): 의도 판정의 재정렬 설명에 방향 바꾸기를 더한다`

- [ ] **Step 7: 사용자가 돌릴 평가 명령을 보고에 적는다 (구현자는 돌리지 않는다)**

사내망 밖에서, Step 5 커밋과 Step 6 커밋에서 각각:
```
CLEF_API_URL=https://open-llm.cudo.co.kr:7777 npx tsx --env-file=../infra-architecture/.env scripts/eval-intent.ts --clef-only
```
기대: 바꾼 뒤 새 세 문장이 `layout` 이고, 다른 문장은 바꾸기 전보다 나빠지지 않는다.

---

### Task 6: 화면 — 방향 상태, 메뉴, 화면에 맞게

**Files:**
- Create: `src/canvas/fitDirection.ts`, `src/canvas/ArrangeMenu.tsx`
- Modify: `src/canvas/useDiagramView.ts:31,57` (방향 인자)
- Modify: `src/canvas/Canvas.tsx:42-109` (props), `:236`, `:324-327` (단추 → 메뉴)
- Modify: `src/canvas/usePopover.ts:67`
- Modify: `src/ui/DiagramWorkspace.tsx:87,154,157,459,1077-1082,1223-1225`
- Modify: `src/ui/chat/useChatTurn.ts:85-86,242-243`
- Modify: `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx:52`
- Test: `tests/unit/fitDirection.test.ts`(새), `tests/unit/ArrangeMenu.test.tsx`(새), `tests/unit/DiagramWorkspace.test.tsx:115-133`, `tests/unit/useChatTurn.test.tsx:54`, Canvas 시험 파일(지금 "자동 정렬" 단추를 누르는 시험이 있으면 그 파일)

**Interfaces:**
- Consumes: `layoutDiagram(..., { direction })`, `setLayoutDirectionAction`, `relayout.direction`, `getOwnedDiagram(...).layoutDirection`.
- Produces:
  - `export function closerDirection(aspects: Record<LayoutDirection, number>, target: number, current: LayoutDirection): LayoutDirection` — `|ln(aspect) − ln(target)|` 가 작은 쪽, 같으면 `current`. 값이 0·무한·NaN 이면 `current`.
  - `export async function chooseFitDirection(display: DisplayGraph, visible: { width: number; height: number }, current: LayoutDirection): Promise<LayoutDirection>` — 두 방향을 `layoutDiagram(display, {}, { direction })` 으로 배치해 `closerDirection`. 보이는 크기가 0 이면 배치하지 않고 `current`.
  - `useDiagramView(state, pinned, opts, direction: LayoutDirection = "down")`
  - `CanvasProps`: `onAutoArrange()` 를 지우고 `direction: LayoutDirection`, `onArrange(direction: LayoutDirection): void`, `arrangeRequest?: { choice: ArrangeChoice; token: number }` 를 둔다. `autoArrangeDisabled` 는 그대로.
  - `ArrangeMenu` props: `{ direction: LayoutDirection; disabled: boolean; compact?: boolean; onChoose(choice: ArrangeChoice): void }`. `화면에 맞게` 는 `role="menuitem"`, `위→아래`·`왼쪽→오른쪽` 은 `role="menuitemradio"` + `aria-checked`(지금 방향). 모양·키보드는 `ExportMenu` 와 같게(`usePopover`, `canvas__pop`).
  - `useChatTurn` 의 `onRelayout?(direction?: ArrangeChoice): void`
  - `DiagramWorkspaceProps.initialDirection?: LayoutDirection` (기본 `"down"`)

흐름:
- `Canvas` 안 `arrange(choice)`: `fit` 이면 `rootRef` 크기에서 `insets`(왼·오른·위·아래)를 뺀 보이는 크기와 `view.baseDisplay` 로 `chooseFitDirection` 을 부른다(`baseDisplay` 가 없으면 `props.direction`). 그 결과나 고른 방향으로 `props.onArrange(dir)`. 메뉴 선택과 `arrangeRequest` 토큰 변화가 모두 이 함수를 부른다.
- `DiagramWorkspace.onArrange(dir)`: 지금 `onAutoArrange` 가 하던 일(고정 위치 비우기·`setTrunk(null)`·`setArranged`·`clearPinnedAction`)에 더해 `setDirection(dir)`, 바뀌었으면 `setLayoutDirectionAction(diagramId, dir)`; 실패하면 `setError(r.error)`(고정 위치 저장과 같은 방식), 화면 방향은 그대로 둔다.
- 대화: `onRelayout: (d) => setArrangeRequest({ choice: d ?? direction, token: n + 1 })` — 값 없는 옛 이벤트는 저장된 방향.
- 이력 보기·비교·이미지 내보내기는 같은 `Canvas` 에 같은 `direction` 이 가므로 따로 손대지 않는다. 좁은 화면 「보기」 메뉴에는 자동 정렬이 없으므로 손대지 않는다.

- [ ] **Step 1: 시험을 쓴다**
  - `fitDirection.test.ts`: `closerDirection({down: 0.5, right: 3}, 1.6, "down")` → `"right"`; `({down: 1.6, right: 0.4}, 1.6, "right")` → `"down"`; 같은 거리(`{down: 0.8, right: 3.2}`, target `1.6`) → `current`; `target` 0·NaN → `current`. `chooseFitDirection` 은 보이는 크기 `{width: 0, height: 500}` 이면 `current` 이고 배치를 부르지 않는다(`layoutDiagram` 을 vi.mock 으로 세어 본다).
  - `ArrangeMenu.test.tsx`: 단추 이름 `자동 정렬`, 열면 세 항목, 지금 방향 항목만 `aria-checked="true"`, 고르면 `onChoose` 가 `"fit"`/`"down"`/`"right"` 로 불리고 메뉴가 닫힌다, `disabled` 면 단추가 막힌다, 화살표로 세 항목을 옮겨 다닌다.
  - `DiagramWorkspace.test.tsx`(115-133 시험을 바꾼다; 이 파일의 Canvas 모의 객체가 `onArrange`·`direction`·`arrangeRequest` 를 받게 고친다): `initialDirection="down"` 에서 `onRelayout("right")` → 모의 Canvas 가 받은 `arrangeRequest.choice === "right"`; 모의 Canvas 가 `onArrange("right")` 를 부르면 고정 위치 `{}`, `clearPinnedAction("d")`, `setLayoutDirectionAction("d", "right")`, 넘기는 `direction === "right"`; `onRelayout()`(값 없음) → `choice === "right"`(저장된 방향); `setLayoutDirectionAction` 이 `{ ok: false, error: "x" }` 면 오류 글 `x` 가 보이고 `direction` 은 `"right"` 그대로(Review Focus 3).
  - Canvas 시험: 구성도가 비어 있을 때 `arrangeRequest={ choice: "fit", token: 1 }` → `onArrange(props.direction)` 이 한 번 불리고 예외가 없다(Review Focus 1).
  - `useChatTurn.test.tsx:54`: `{ t: "relayout", direction: "right" }` → `onRelayout("right")`; 값 없는 이벤트 → `onRelayout(undefined)`.

Run: `npx vitest run tests/unit/fitDirection.test.ts tests/unit/ArrangeMenu.test.tsx tests/unit/DiagramWorkspace.test.tsx tests/unit/useChatTurn.test.tsx` → FAIL.

- [ ] **Step 2: `fitDirection.ts`·`ArrangeMenu.tsx`·`moveMenuFocus`(`menuitemradio` 포함) 를 쓴다**

- [ ] **Step 3: `useDiagramView`·`Canvas`·`useChatTurn`·`DiagramWorkspace`·`page.tsx`(`initialDirection={d.layoutDirection}`) 를 고친다**

- [ ] **Step 4: 시험**

Run: `npm test` 그리고 `npx tsc --noEmit` 그리고 `npm run lint`
Expected: 모두 통과.

- [ ] **Step 5: 커밋** — `feat(canvas): 자동 정렬 메뉴로 배치 방향을 고르고 대화 요청을 같은 길로 받는다`

---

### Task 7: 카메라 첫 화면, 화면 밖 표시, 키보드 순서

**Files:**
- Modify: `src/canvas/useCamera.ts:116-121,212` (+ `CameraInput` 에 `direction`)
- Modify: `src/canvas/offscreen.ts` (아래쪽 표시)와 그 표시를 그리는 곳·`canvas.css` 의 `.canvas__offscreen`
- Modify: `src/canvas/roving.ts:32-48`과 `readingOrder` 를 부르는 곳
- Test: `tests/unit/useCamera.test.ts`(또는 `topRow` 를 시험하는 파일), `tests/unit/offscreen.test.ts`, `tests/unit/roving.test.ts`

**Interfaces:**
- Consumes: Canvas 의 `direction` prop(Task 6).
- Produces:
  - `export function leftColumn(rects: Iterable<Rect>): Rect | null` — 가장 왼쪽 노드와 왼쪽 끝이 반 폭 안에 있는 것들을 감싸는 상자(`topRow` 의 거울).
  - `export function entryLine(rects: Iterable<Rect>, direction: LayoutDirection): Rect | null` — `down` 이면 `topRow`, `right` 면 `leftColumn`. `apply` 의 `anchor` 가 이것을 쓴다.
  - `OffscreenHint.side: "left" | "right" | "bottom"`. `bottom` 표시는 화면 x 가운데를 띠 안으로 맞춘 `x: number` 를 더 갖는다(왼·오른 표시는 지금처럼 `y`). 묶음의 화면 위쪽 끝이 띠 아래 끝 − `PEEK_PX` 보다 아래면 `bottom`. 왼·오른 판정이 먼저다(지금 결과 그대로).
  - `readingOrder(items: NavItem[], direction: LayoutDirection = "down")` — `right` 면 왼쪽에서 오른쪽으로 열을 나누고(`ROW_TOLERANCE` 같은 값) 열 안에서는 위에서 아래, 영역이 안쪽 것보다 먼저.

- [ ] **Step 1: 시험을 쓴다**
  - `entryLine(rects, "down")` 은 `topRow(rects)` 와 같다; `"right"` 는 맨 왼쪽 열만 감싼다(x 0 과 x 10 인 두 상자 + x 400 인 상자 → 앞의 둘).
  - `offscreenHints`: 띠 아래로 나간 묶음 하나 → `side: "bottom"`, 글 `「{이름} {노드 수}」`, `x` 가 띠 안. 오른쪽으로 나간 묶음은 지금처럼 `right`.
  - `readingOrder(items, "right")`: 열 둘(왼쪽 위·아래, 오른쪽 위·아래) → 왼위, 왼아래, 오위, 오아래. `"down"` 은 지금 결과와 같다.

Run: 해당 시험 파일들 → FAIL.

- [ ] **Step 2: 세 곳을 고치고 Canvas 에서 `direction` 을 넘긴다**

- [ ] **Step 3: 시험**

Run: `npm test` 그리고 `npx tsc --noEmit`
Expected: 통과.

- [ ] **Step 4: 커밋** — `feat(canvas): 왼쪽→오른쪽 배치의 첫 화면·화면 밖 표시·키보드 순서를 맞춘다`

---

### Task 8: 눈으로 보기와 배치 시간 기록

**Files:**
- Modify: `docs/superpowers/specs/2026-12-02-layout-direction-design.md` (끝에 "구현 기록" 절)
- 측정·그림 스크립트는 scratchpad 에 두고 커밋하지 않는다.

- [ ] **Step 1: 그림으로 본다**

s1·state-50·state-100 의 기본 화면을 두 방향으로 `layoutDiagram` 해 노드·영역·선·평소 이름을 SVG 로 그리고, 프로젝트의 Playwright 로 PNG 를 찍어 본다. 볼 것: 이름 겹침, 영역 이름표 자리, 외부 서비스 줄이 본 구성 아래에 있는지, 선이 노드를 지나지 않는지. 이상한 곳이 있으면 Task 2 로 돌아가 고친다.

- [ ] **Step 2: 시간을 잰다**

state-50·state-100·state-200 기본 화면에서 `chooseFitDirection` 한 번(두 방향 배치)의 시간을 다섯 번 재 가운데 값을 적는다. 1초를 넘으면 보고에 눈에 띄게 적는다(설계상 받아들이되 기록).

- [ ] **Step 3: 설계 문서 끝에 "구현 기록"을 적는다**

ELK 방식(그대로 `RIGHT` 인지 물러선 방식인지), 고른 층 간격·`LABEL_ROOM`·`rowSpacing` 값과 이유, 왼쪽→오른쪽 기준선의 비율(state-50·state-100 의 위→아래 대비), `fit` 시간, 보조 연결 꺾는 순서를 손봤는지.

- [ ] **Step 4: 전체 시험**

Run: `npm test` 그리고 `npm run test:int` 그리고 `npx tsc --noEmit` 그리고 `npm run lint`
Expected: 모두 통과. `tests/unit/layoutDownGolden.test.ts` 통과(위→아래 그대로).

- [ ] **Step 5: 커밋** — `docs: 배치 방향 구현 기록`

- [ ] **Step 6: 사용자에게 넘길 것을 보고에 적는다**

실제 앱 확인은 사용자 몫이다(마이그레이션 0014 를 먼저 적용해야 이 브랜치 서버가 뜬다 — `getOwnedDiagram` 이 새 칸을 읽는다). 볼 것: 대화로 "가로로 정렬"·"가로로 너무 길어"·"반대로"·"서버끼리 정렬", 메뉴 세 항목, 다시 열어도 방향 유지, 복제한 구성도의 방향, 카메라 첫 화면, 화면 밖 아래쪽 표시, 이력 보기에서 메뉴가 막히는지.
