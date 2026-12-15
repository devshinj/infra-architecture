# 학습 과정(한 서비스를 여러 다이어그램 단계로) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 학습 주제 하나가 설계 순서의 단계(업무 흐름·시스템 구성·주고받는 순서·상태 변화·저장할 데이터) 여러 개를 갖고, 글(Mermaid) 단계도 구성도 학습처럼 "목표 → 답 → 판정 → 그림 갱신"으로 배우며, 글 다이어그램 다섯 종류에 샘플을 하나씩 준다. 첫 범위는 쇼핑몰.

**Architecture:** 기존 학습 틀(`src/domain/guides`, `src/server/guide`, `guide_runs`)을 넓힌다. 주제(`Guide`)에 `textStages` 를 더하고, 진행 상태에 `stage` 칸(마이그레이션 0016)을 더해 "단계 하나 = 다이어그램 하나 = 진행 상태 하나"를 유지한다. 글 다이어그램 대화(`runTextTurn`)의 잠금 안에서 학습 차례(`runTextGuideTurn`)를 먼저 돌리고, 판정은 구성도의 `findConflict`·`askClef`·`decideStep` 을 그대로 쓴다. 주제 전체 진행은 저장하지 않고 진행 상태들을 모아 계산한다.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Drizzle ORM + PostgreSQL(drizzle-kit), vitest(node·jsdom·integration 프로젝트), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-learning-course-design.md` (커밋 543a475)

## Global Constraints

- 단계 순서·이름(화면 글 그대로): `flow` 업무 흐름(flowchart) → `infra` 시스템 구성(infra) → `sequence` 주고받는 순서(sequence) → `state` 상태 변화(state) → `er` 저장할 데이터(er). 클래스는 학습 단계에 없다.
- 판정은 `findConflict` → `askClef`(최대 3초) → `decideStep`(match ≥ `GUIDE_MIN_CONFIDENCE` 0.6, question ≥ `GUIDE_QUESTION_WINS` 0.85)을 그대로 쓴다.
- 글 단계 대본에도 `GUIDE_LIMITS`(say 160, note 120, notes 3, miss 100, goal 30)를 적용한다.
- 글 대본의 모든 걸음 `text` 와 글 샘플은 `validateMermaid(kind, text)` 를 통과하고, 통과 뒤 정규화된 글이 원문과 같아야 한다.
- 글 단계 이름·구성 요소는 환경 중립(역할 이름). 제품 이름(ALB·L4 등) 금지. 단계끼리 같은 이름: 고객·상품·장바구니·주문·결제·재고·배송, 웹 서버·주문 API·재고 서비스·결제 대행사·주문 DB·알림(메시지 큐).
- 학습 중(active) 글 다이어그램은 대화·코드 탭·MCP `set_diagram_text`·샘플 불러오기로 글이 바뀌지 않는다. 문구는 `LEARNING_LOCKED_MESSAGE`.
- 기존 `guide_runs` 행은 `stage = 'infra'` 로 읽혀 지금처럼 돈다. 구성도만 있는 7개 주제의 화면은 지금과 같다.
- 화면 글은 한국어 "~요" 말씨, 12px 미만 글자 금지(`tests/unit/tokens.test.ts`), `DESIGN.md` 를 따른다.
- 커밋 끝줄: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `git stash` 맨손 사용 금지. 포트 3000 개발 서버는 끄지 않는다. 루트 `.env` 는 읽지 않는다.

## Review Focus

1. **옛 진행 상태**: 마이그레이션 전 만든 `guide_runs` 행(stage 없음)과 `marks[].env` 가 있는 행이 구성도 학습으로 그대로 이어지고, 범위 검사(`outOfRange`)가 quit 로 바꾸지 않는다 → Task 2 통합 시험.
2. **학습 중 다른 길의 글 변경**: MCP `set_diagram_text`·코드 탭 PUT·글 샘플 불러오기가 학습 중에 거절된다 → Task 7·10 통합 시험.
3. **학습 전 버전으로 되돌리기**: 글 단계에서 버전 1(빈 글)로 되돌리면 진행이 0걸음으로 돌아가고(환경 묻기 상태가 아님) 다음 답이 1걸음으로 판정된다 → Task 7 통합 시험.
4. **질문에 블록이 섞인 답**: 학습 중 질문 답에 Mermaid 블록이 와도 새 버전이 생기지 않는다 → Task 6 통합 시험.
5. **글 단계 진행 카드의 환경 고르기**: 글 단계는 `env` 가 늘 null 이지만 진행 카드가 환경 단추를 보이거나 "환경 고르기 전"으로 세지 않는다 → Task 3 단위 시험·Task 8 화면 시험.

---

## 파일 구조

| 파일 | 책임 |
|---|---|
| `src/domain/guides/types.ts` (수정) | `GuideStageId`, `GUIDE_STAGES`, `TextGuideStep`, `TextGuideStage`, `Guide.textStages` |
| `src/domain/guides/index.ts` (수정) | `guideStages`, `textStageOf` |
| `src/domain/guides/course.ts` (새) | 진행 상태들을 단계 줄(`CourseRow[]`)로 모으기(순수) |
| `src/domain/guides/view.ts`·`progress.ts` (수정) | `GuideView.stage`, 글 단계 total·현재 걸음, `stepCount` |
| `src/domain/guides/shop-text.ts` (새) | 쇼핑몰 글 단계 넷의 대본 |
| `src/db/schema.ts`, `src/db/migrations/0016_*.sql` | `guide_runs.stage`, `GuideMark.env` nullable |
| `src/server/guide/runs.ts` (수정) | stage 읽고 쓰기, 단계별 범위 검사, 주제 진행 읽기 |
| `src/server/guide/start.ts` (수정) | `startGuideStage`, `restartTextStage`, `quitGuide`(글 포함), 되돌리기 맞추기 글 단계 분기 |
| `src/server/guide/textTurn.ts` (새) | `runTextGuideTurn` |
| `src/server/chat/textPrompt.ts`·`textTurn.ts` (수정) | 답만 하는 프롬프트, 학습 차례 연결 |
| `src/server/diagramText.ts`, `src/server/mcp/apply.ts`, `src/app/api/diagrams/[id]/text/route.ts` (수정) | 학습 중 저장 거절 |
| `src/domain/samples/text.ts`·`src/server/textSamples.ts` (새) | 글 샘플 목록·가져오기 |
| `src/app/(app)/actions.ts` (수정) | `startGuideStageAction`, `restartGuideStageAction`, `importTextSampleAction` |
| `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`, `src/app/(app)/learn/page.tsx` (수정) | 글 학습 상태·단계 줄 넘기기 |
| `src/ui/guide/CourseStrip.tsx` (새), `GuideCard.tsx`·`GuideDone.tsx`·`GuidePicker.tsx` (수정) | 단계 줄, 다음 단계, 처음부터 다시, 주제 카드 단계 줄 |
| `src/ui/textDiagram/TextDiagramWorkspace.tsx`·`useTextTurn.ts`, `src/ui/chat/lines.ts` (수정) | 글 학습 화면 연결, 샘플 고르기 |
| `scripts/eval-guide.ts`, `tests/fixtures/guide/cases-shop-text.json` | 글 걸음 판정 평가 |
| `tests/e2e/fake-llm.ts`, `tests/e2e/learning-course.spec.ts` | E2E |

---

### Task 1: 단계 목록과 대본 타입

**Files:**
- Modify: `src/domain/guides/types.ts`, `src/domain/guides/index.ts`
- Test: `tests/unit/guide-stages.test.ts` (새)

**Interfaces:**
- Produces:
  - `type GuideStageId = "flow" | "infra" | "sequence" | "state" | "er"`; `type TextStageId = Exclude<GuideStageId, "infra">`
  - `const GUIDE_STAGES: readonly { id: GuideStageId; title: string; kind: DiagramKind }[]` (Global Constraints 순서·이름)
  - `interface TextGuideStep { id; goal; example; keywords: string[][]; conflicts?; text: string; say; notes?: GuideNote[]; miss }`
  - `interface TextGuideStage { intro: string; recap?: string; steps: TextGuideStep[]; outro: string }`
  - `Guide.textStages?: Partial<Record<TextStageId, TextGuideStage>>`
  - `guideStages(g: Guide): GuideStageId[]` (`index.ts`) — `GUIDE_STAGES` 순서에서 있는 단계만. `infra` 는 `guideEnvs(g).length > 0` 일 때.
  - `textStageOf(g: Guide, stage: GuideStageId): TextGuideStage | undefined` — `infra` 면 undefined.
  - `stageDef(stage: GuideStageId)` → `GUIDE_STAGES` 항목.
- `judge.ts` 의 `findConflict`·`decideStep` 인자 타입을 `Pick<GuideStep, "conflicts" | "keywords">` 로 넓혀 `TextGuideStep` 도 받게 한다(동작 그대로).

- [ ] **Step 1: 실패하는 시험 작성** — `tests/unit/guide-stages.test.ts`:
  - `GUIDE_STAGES.map(s => s.id)` 가 `["flow","infra","sequence","state","er"]`, 제목이 `["업무 흐름","시스템 구성","주고받는 순서","상태 변화","저장할 데이터"]`, kind 가 `["flowchart","infra","sequence","state","er"]`.
  - `textStages` 없는 주제(예 `getGuide("messenger")`)의 `guideStages` 는 `["infra"]`.
  - 가짜 주제 `{ ...SHOP, textStages: { sequence: stub, er: stub } }` 의 `guideStages` 는 `["infra","sequence","er"]`, `variants: {}` 이면 `["sequence","er"]`.
  - `textStageOf(fake, "infra")` 는 undefined, `textStageOf(fake, "sequence")` 는 stub.
  - `decideStep("…", { keywords: [["주문"]] }, { match: null, question: null })` 가 타입 오류 없이 돈다(키워드 맞음 → match).
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/unit/guide-stages.test.ts` → FAIL(없는 export).
- [ ] **Step 3: 구현** — 위 Interfaces 그대로. `DiagramKind` 는 `@/domain/diagramKinds` 에서 가져온다(타입만, 순환 없음 확인).
- [ ] **Step 4: 통과 확인** — 같은 명령 PASS, `npx tsc --noEmit -p .` 0.
- [ ] **Step 5: 커밋** — `feat(guide): 학습 단계 목록과 글 단계 대본 타입`.

---

### Task 2: 진행 상태의 단계 칸 (마이그레이션 0016)

**Files:**
- Modify: `src/db/schema.ts`(`guideRuns`, `GuideMark`), `src/server/guide/runs.ts`
- Create: `src/db/migrations/0016_guide_run_stage.sql`(+ meta, `npm run db:generate` 로 만들고 이름을 이것으로)
- Test: `tests/integration/guide-runs.test.ts`(추가)

**Interfaces:**
- Consumes: Task 1 `GuideStageId`, `textStageOf`.
- Produces:
  - 표: `guideRuns.stage: text("stage").$type<GuideStageId>().notNull().default("infra")`. SQL 은 `ALTER TABLE "guide_runs" ADD COLUMN "stage" text DEFAULT 'infra' NOT NULL;` 하나.
  - `GuideMark.env: GuideEnv | null`.
  - `GuideRun.stage: GuideStageId`.
  - `createGuideRun(run: Pick<GuideRun, "diagramId" | "guideId" | "env"> & { stage?: GuideStageId }, tx?)` — 기본 `"infra"`, 덮어쓸 때도 stage 를 쓴다.
  - `saveGuideRun` 이 stage 도 저장.
  - `outOfRange(run)`: `stage === "infra"` 면 지금 규칙. 글 단계면 `textStageOf(guide, stage)` 가 없거나 `run.step >= steps.length` 면 true.
  - `listGuideRuns(userId)` 결과에 `stage`, `kind`(다이어그램 종류), `updatedAt: Date` 를 더한다.
- `env === null` 인 글 단계 run 은 `step !== 0` 이어도 범위 밖이 아니다(지금 `if (run.env === null) return run.step !== 0` 은 infra 에만 적용).

- [ ] **Step 1: 실패하는 시험** — `tests/integration/guide-runs.test.ts` 에:
  - "stage 를 주지 않고 만든 진행 상태는 infra 로 읽힌다"(기존 `createGuideRun` 호출, `getGuideRun().stage === "infra"`).
  - "옛 행: SQL 로 stage 없이 넣은 행(`insert … (diagram_id, guide_id, env, step, …)`)도 infra 로 읽히고 `getLiveGuideRun` 이 quit 로 바꾸지 않는다"(env `cloud`, step 3, marks 에 env 있는 기록).
  - "글 단계: `createGuideRun({ …, env: null, stage: "sequence" })` 뒤 step 2 로 저장해도 범위 안이면 active 로 남고, step 이 걸음 수 이상이면 quit". 쇼핑몰 글 대본이 아직 없으므로 `getGuide` 대신 시험용 주제를 넣을 수 있게 `getLiveGuideRun(diagramId, tx?, guides = getGuide)` 처럼 대본 찾기 주입을 더하거나, Task 4 뒤로 이 사례를 미룬다(구현자 선택, 미루면 Task 4 에서 추가).
  - `listGuideRuns` 가 stage·kind·updatedAt 을 돌려준다.
- [ ] **Step 2: 실패 확인** — `npm run test:int -- tests/integration/guide-runs.test.ts` → FAIL.
- [ ] **Step 3: 구현** — schema → `npm run db:generate`(파일 이름을 `0016_guide_run_stage.sql` 로, journal tag 도 맞춤) → runs.ts. 통합 시험 DB 는 시험이 마이그레이션을 적용한다(폴더별 시험 DB).
- [ ] **Step 4: 통과 확인** — 같은 명령 PASS, 기존 `guide-*.test.ts`(통합·단위) 모두 PASS.
- [ ] **Step 5: 커밋** — `feat(guide): 진행 상태에 학습 단계 칸(0016)`.

---

### Task 3: 진행 보기와 단계 줄 모으기

**Files:**
- Modify: `src/domain/guides/view.ts`, `src/domain/guides/progress.ts`
- Create: `src/domain/guides/course.ts`
- Test: `tests/unit/guide-course.test.ts`(새), `tests/unit/guide-badges.test.ts`(추가)

**Interfaces:**
- Consumes: Task 1·2.
- Produces:
  - `GuideView` 에 `stage: GuideStageId`, `stageTitle: string` 를 더한다. `guideView(run: {guideId; env; step; status; stage?}, guide)` — stage 기본 `"infra"`. 글 단계면 `total = textStageOf(...).steps.length`, `current` 는 그 걸음의 goal·example, `envChoices` 는 `[]`.
  - `stepCount(v)`: `v.stage === "infra" && v.env === null` 일 때만 null(글 단계는 env null 이어도 센다). `Pick` 에 `stage` 추가.
  - `course.ts`:
    ```ts
    export type CourseStatus = "todo" | "active" | "done";
    export interface CourseRow { stage: GuideStageId; title: string; kind: DiagramKind; status: CourseStatus; progress: string; diagramId: string | null; href: string | null }
    export interface CourseRunInput { stage: GuideStageId; status: "active" | "done" | "quit"; diagramId: string; href: string; updatedAt: Date; view: GuideView }
    export function courseRows(guide: Guide, runs: CourseRunInput[]): CourseRow[] | null
    ```
    단계가 둘 미만이면 null. 단계마다 quit 를 뺀 run 중 `updatedAt` 이 가장 늦은 것. progress 는 done `"끝"`, active `"n / N"`(구성도 env 전이면 `"환경 고르기 전"`), 없음 `"시작 전"`.
  - `GuideSummary` 에 `stages: { id: GuideStageId; title: string; kind: DiagramKind }[]` 를 더한다(카드가 단계 줄을 그릴 때).

- [ ] **Step 1: 실패하는 시험** — `guide-course.test.ts`: 단계 하나 주제는 null; 쇼핑몰 모양 가짜 주제에서 run 없음 → 모두 todo·"시작 전"; 같은 단계 run 둘이면 늦은 것; quit 는 무시; 구성도 env 전 → "환경 고르기 전"; 글 단계 active step 2 of 5 → "3 / 5"(stepCount 와 같은 1 기준 표시 규칙을 따른다 — 기존 `learnBadge`·GuidePicker 가 쓰는 n 규칙을 확인해 같게). `guide-badges.test.ts`: 글 단계 view(env null, stage sequence, step 1) 의 `learnBadge` 가 `"학습 n/N"`.
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/unit/guide-course.test.ts tests/unit/guide-badges.test.ts` → FAIL.
- [ ] **Step 3: 구현**.
- [ ] **Step 4: 통과 확인** — 위 명령 + `npm test` 전체 PASS(기존 GuideView 를 쓰는 시험이 깨지면 stage 기본값으로 맞춘다).
- [ ] **Step 5: 커밋** — `feat(guide): 글 단계 진행 보기와 단계 줄 모으기`.

---

### Task 4: 쇼핑몰 글 단계 대본

**Files:**
- Create: `src/domain/guides/shop-text.ts`(단계별로 길면 `shop-flow.ts` 등으로 나눔)
- Modify: `src/domain/guides/shop.ts`(`textStages` 연결)
- Test: `tests/unit/guides-text.test.ts`(새)

**Interfaces:**
- Consumes: Task 1 타입, `validateMermaid`(`src/server/mermaid/validate.ts`, async), 종류별 따옴표 규칙(`src/server/mermaid/rules/<kind>.ts`).
- Produces: `SHOP.textStages = { flow, sequence, state, er }`. 각 단계 걸음 4~6개. 내용 뼈대는 설계서 6.1(단계별 걸음 순서). `flow` 는 recap 없음, 나머지는 recap 두세 문장.

- [ ] **Step 1: 실패하는 시험** — `guides-text.test.ts`(`describe.each` 단계마다, `validateMermaid` 가 jsdom 을 처음 불러 느리므로 각 test 제한 30_000):
  - 걸음 수 4~6, 걸음 id 유일.
  - 모든 걸음 `text` 가 `validateMermaid(kind, text)` ok 이고 `check.text === text`.
  - 걸음마다 `text` 가 앞 걸음과 다르다.
  - `GUIDE_LIMITS`: goal ≤ 30, say ≤ 160, miss ≤ 100, notes ≤ 3·각 ≤ 120.
  - 빈 키워드 묶음 없음, 각 걸음 `example` 이 자기 `keywords` 에 `keywordMatch` 로 맞음, 다른 걸음 키워드에는 안 맞거나(구성도 시험과 같은 규칙 — `tests/unit/guides.test.ts` 의 해당 검사를 그대로 옮김), `conflicts` 패턴이 example 에 걸리지 않음.
  - 이름 일치: 각 단계의 마지막 `text` 에 "주문" 이 있고, `sequence` 마지막 글에 "결제 대행사"·"재고", `state` 마지막 글에 "결제"·"배송"·"취소", `er` 마지막 글에 order·payment·delivery 에 해당하는 엔티티(대본이 정한 영문 snake 이름을 상수로 export 해 시험이 씀).
  - 제품 이름 금지: 모든 글·say 에 `/ALB|ELB|L4|Nginx|Kafka|RDS/i` 없음.
  - `guideStages(SHOP)` 가 `["flow","infra","sequence","state","er"]`.
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/unit/guides-text.test.ts` → FAIL.
- [ ] **Step 3: 대본 작성** — 걸음 `text` 는 앞 걸음 글에 이번 내용을 더한 완성 글. 머리말은 `DIAGRAM_KINDS` 의 header. say 는 "왜 이렇게 하는지"를 한두 문장. Task 2 에서 미룬 글 단계 범위 검사 통합 시험도 여기서 추가한다.
- [ ] **Step 4: 통과 확인** — 위 명령 + `tests/unit/guides.test.ts` PASS(구성도 대본은 그대로).
- [ ] **Step 5: 커밋** — `feat(guide): 쇼핑몰 글 단계 넷(업무 흐름·주고받는 순서·상태 변화·저장할 데이터) 대본`.

---

### Task 5: 단계 시작·처음부터 다시·그만두기

**Files:**
- Modify: `src/server/guide/start.ts`, `src/server/guide/runs.ts`, `src/app/(app)/actions.ts`
- Test: `tests/integration/guide-start.test.ts`(추가)

**Interfaces:**
- Consumes: Task 1~4.
- Produces:
  - `findStageRun(userId, guideId, stage): Promise<{ diagramId: string; projectId: string } | null>` (`runs.ts`) — quit 아닌 것 중 `updated_at` 최신.
  - `startGuideStage(userId, guideId, stage): Promise<{ projectId; diagramId; created: boolean }>` — 있으면 그것(created false). 없으면 `infra` 는 `startGuide(userId, guideId, null)`, 글 단계는 「학습」 프로젝트에 `createDiagramWithFreeName(userId, projectId, \`${guide.title} · ${stageTitle}\`, kind)` → `createGuideRun({ diagramId, guideId, env: null, stage })` → assistant 메시지 `intro` + (`recap` 있으면 `"\n\n" + recap`) + `"\n값은 예시입니다."`, meta `{ guide: { kind: "env" 아님 → "stage" }, says: [content] }`. `MessageMeta.guide.kind` 에 `"stage"` 를 더한다(`events.ts`). 실패하면 다이어그램을 지운다(지금 규칙). 없는 주제·단계는 `ValidationError("없는 학습 주제예요.")`/`("이 주제에는 그 단계가 없어요.")`.
  - `restartTextStage(userId, diagramId): Promise<void>` — 소유 확인(`getOwnedDiagram`), 글 단계 run 이 아니면 `ValidationError`. 잠금 안에서 한 트랜잭션: 빈 글 새 버전(`source: "ai"`, `summary: "학습: 처음부터 다시"`) → `createGuideRun({ …, stage })` 로 덮어쓰기(marks 는 새 기록부터) → 단계 첫 메시지 다시. 잠금 실패는 `BUSY_MESSAGE`.
  - `quitGuide`: `getOwnedInfraDiagram` → `getOwnedDiagram`.
  - Actions: `startGuideStageAction(guideId: string, stage: GuideStageId): Promise<ActionResult<{ projectId; diagramId }>>`, `restartGuideStageAction(diagramId): Promise<ActionResult>` (`runResult` 로 감싸고 `refreshAll`/`refreshDiagram`).

- [ ] **Step 1: 실패하는 시험** — `guide-start.test.ts`: 쇼핑몰 `sequence` 시작 → 「학습」 프로젝트에 kind sequence, 이름 "대형 쇼핑몰 · 주고받는 순서", run stage sequence env null step 0, 첫 메시지에 intro·recap·"값은 예시입니다."; 같은 단계 다시 시작 → 같은 diagramId, created false; quit 뒤 다시 시작 → 새 다이어그램(이름 「… 사본」 규칙); `infra` 단계는 기존 run 있으면 그것, 없으면 `startGuide` 와 같은 결과(환경 묻기 메시지); 없는 단계(`messenger` 의 `sequence`) 거절; `restartTextStage` 뒤 최신 글 빈 글·step 0·active·메시지 추가; 구성도 학습 다이어그램에 `restartTextStage` 는 거절; `quitGuide` 가 글 단계도 quit 로.
- [ ] **Step 2: 실패 확인** — `npm run test:int -- tests/integration/guide-start.test.ts` → FAIL.
- [ ] **Step 3: 구현**.
- [ ] **Step 4: 통과 확인** — 같은 명령 PASS, `npx tsc --noEmit -p .` 0.
- [ ] **Step 5: 커밋** — `feat(guide): 학습 단계 시작·이어 하기·처음부터 다시`.

---

### Task 6: 글 단계 학습 차례

**Files:**
- Create: `src/server/guide/textTurn.ts`
- Modify: `src/server/chat/textTurn.ts`, `src/server/chat/textPrompt.ts`, `src/app/api/diagrams/[id]/chat/route.ts`(deps 에 clef 가 가는지만 확인)
- Test: `tests/integration/text-guide-turn.test.ts`(새)

**Interfaces:**
- Consumes: Task 1~5, `askClef`, `findConflict`, `decideStep`, `validateMermaid`, `createVersion`, `lockLatestNumber`, `createMessage`, `quietMeta` 대응.
- Produces:
  - `runTextTurn` 의 deps 타입을 `Pick<ChatDeps, "qwen" | "clef" | "turnTimeoutMs">` 로. `runTurnShell` 에 `precheck`: 세션 대상이 있고(`target !== undefined`) 학습 중이면 `ValidationError(LEARNING_LOCKED_MESSAGE)`(pipeline 과 같음).
  - `lockedTextTurn` 에서 사용자 메시지 저장 뒤 `sessionId === null` 이면 `getLiveGuideRun`; active 면 `runTextGuideTurn(args, { clef, guides? })` 를 부르고 `{ handled: true }` 면 끝, `{ handled: false, intent: "question" }` 면 답만 하는 경로.
  - `runTextGuideTurn(args: { diagramId; kind: TextKind; text; userMessageId; current: { number: number; text: string }; run: GuideRun; signal; emit }, deps: { clef; guides?: (id) => Guide | undefined }): Promise<GuideTurnOutcome>`
    - 충돌 → `say`(reply) + 메시지(meta `guide: { kind: "miss", step: n }`) + `guide` 이벤트 + `text_done{ version: null, status: "complete", assistantMessageId }`.
    - 판정 중 중단 → 빈 aborted 메시지 + `text_done{ status: "aborted" }`.
    - 맞음 → `validateMermaid(kind, step.text)` 실패면 quit(`GUIDE_BROKEN_MESSAGE`, `error` 이벤트, meta `guide.kind "quit"`). 성공이면 한 트랜잭션: `lockLatestNumber(tx, diagramId, current.number)` → `createVersion(diagramId, { format: "mermaid", text: check.text }, { source: "ai", messageId: userMessageId, summary: \`학습 ${n}단계: ${goal}\`, expectedLatest: current.number, tx })` → run 저장(stepVersions·marks `{ version, env: null, envVersion: null, stepVersions }`·마지막이면 done). 그다음 `say` 이벤트·메시지(meta `guide: { kind: "step", step: n, notes? }`, `version`), 마지막이면 `outro` 메시지(meta `guide: { kind: "done", outro }`), `guide` 이벤트, `text_done{ version, status: "complete", text: check.text, assistantMessageId }`.
    - 안 맞음 → `miss` 안내(충돌과 같은 모양).
    - 기록: `console.info("[guide] verdict", …)` 구성도와 같은 필드, `log.set({ route: "guide", status: "complete" })`.
  - `buildGuideAnswerMessages(input: { kind: TextKind; guideTitle: string; stageTitle: string; goal: string | null; current: string; history; text }): ChatMessage[]` (`textPrompt.ts`) — 시스템 글: 학습을 돕는 선생님, 그림은 고치지 않는다, 코드 블록을 쓰지 않는다, 짧게 한국어로. 질문 경로는 이 메시지로 `callModel` 하고 블록은 버리며(첫 답 글만 `answer` 로 흘림) 버전을 만들지 않는다. 메시지 meta `{ status: "complete" }`, `text_done{ version: null }`. 생성 모델이 없으면 평소처럼 AI 없음.

- [ ] **Step 1: 실패하는 시험** — `text-guide-turn.test.ts`(`text-turn.test.ts` 의 fake Qwen·`makeOwnedDiagram` 방식, fake Clef 는 `askClef` 가 읽는 `ClefClient` 를 흉내): 쇼핑몰 sequence 단계 시작 뒤
  - 1걸음 예시 문장 → 새 버전 글이 1걸음 `text`, run step 1, 메시지 say, 이벤트 순서 `start → status → say → guide → text_done`(version 숫자).
  - 키워드 안 맞는 글(Clef match 0.1) → 버전 없음, miss 글.
  - 질문("왜 결제 대행사가 따로 있어?", Clef question 0.95) → fake Qwen 이 블록을 섞어 답해도 버전 없음, `answer` 이벤트 있음, run 그대로.
  - 마지막 걸음 맞음 → run done, outro 메시지.
  - 대본 글이 검사 실패(시험용 주제 주입) → run quit, `GUIDE_BROKEN_MESSAGE`.
  - 새 세션(`session: "new"`)으로 학습 중 다이어그램에 보내면 `ValidationError(LEARNING_LOCKED_MESSAGE)`.
  - 학습 아닌 글 다이어그램은 기존 `text-turn.test.ts` 그대로 통과.
- [ ] **Step 2: 실패 확인** — `npm run test:int -- tests/integration/text-guide-turn.test.ts` → FAIL.
- [ ] **Step 3: 구현**.
- [ ] **Step 4: 통과 확인** — 위 + `tests/integration/text-turn.test.ts`·`chat-route.test.ts` PASS.
- [ ] **Step 5: 커밋** — `feat(guide): 글 다이어그램 학습 차례(판정·대본 글 적용·답만 하는 질문)`.

---

### Task 7: 학습 중 글 잠금과 되돌리기 맞추기

**Files:**
- Modify: `src/server/diagramText.ts`, `src/app/api/diagrams/[id]/text/route.ts`, `src/server/mcp/apply.ts`, `src/server/guide/start.ts`(`syncGuideRun`·`finishSync`)
- Test: `tests/integration/diagram-text.test.ts`(추가), `tests/integration/guide-lock.test.ts`(추가), MCP 쪽 기존 통합 시험 파일(추가)

**Interfaces:**
- Produces:
  - `SaveTextResult` 에 `{ ok: false; kind: "learning"; message: string }`. `saveDiagramText` 는 잠금 안에서 `isLearning(diagramId)` 면 이것을 돌려준다(message = `LEARNING_LOCKED_MESSAGE`).
  - text PUT route: `learning` → 409 `{ error: message }`(다른 거절과 같은 응답 모양을 따른다). MCP `setMcpDiagramText`: `learning` → 도구 오류 문구 `message`.
  - `syncGuideRun`: run.stage 가 글 단계면 mark 를 찾을 때 env 검사 없이(`mark.env` null) 맞추고, 못 찾으면 `{ env: null, envVersion: null, step: 0, stepVersions: [] }`(글 단계는 환경 묻기가 없다). 흐름 지우기·설명 다시 넣기는 건너뛴다(`finishSync` 도 stage 가 infra 일 때만 설명).
  - 글 다이어그램 이력 되돌리기는 이미 `restoreVersionAction` 이 학습 중이면 `restoreGuideVersion` 을 쓴다 — 글 상태에서도 `restoreVersionWithMessage` 가 도는지 확인하고, 안 되면 고친다.

- [ ] **Step 1: 실패하는 시험** — 학습 중 글 다이어그램에 `saveDiagramText(source "form")` → `kind "learning"`, 버전 그대로; MCP `setMcpDiagramText` 같은 거절; 그만둔 뒤 저장 성공; 글 단계 2걸음 뒤 1걸음 버전으로 `restoreGuideVersion` → run step 1; 버전 1(빈 글)로 → step 0·env null·active, 이어서 1걸음 답이 맞음으로 판정(Task 6 경로).
- [ ] **Step 2: 실패 확인** — `npm run test:int -- tests/integration/diagram-text.test.ts tests/integration/guide-lock.test.ts` → FAIL.
- [ ] **Step 3: 구현**.
- [ ] **Step 4: 통과 확인** — 위 + MCP 통합 시험 PASS.
- [ ] **Step 5: 커밋** — `feat(guide): 학습 중 글 다이어그램 잠금과 되돌리기 맞추기`.

---

### Task 8: 글 다이어그램 학습 화면

**Files:**
- Modify: `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`, `src/ui/textDiagram/TextDiagramWorkspace.tsx`, `src/ui/textDiagram/useTextTurn.ts`, `src/ui/chat/lines.ts`(`textMessagesToLines`), `src/ui/guide/GuideCard.tsx`
- Test: `tests/unit/TextDiagramWorkspace.test.tsx`(추가 또는 새), `tests/unit/useTextTurn.test.ts`(추가), `tests/unit/GuideCard.test.tsx`(추가), `tests/unit/lines.test.ts`(추가)

**Interfaces:**
- Consumes: Task 3 `GuideView`, Task 5 actions, `useGuide`.
- Produces:
  - page.tsx 글 분기: `liveGuideView(d.id)` 와 `courseFor(userId, guideId)`(Task 9) 를 읽어 `<TextDiagramWorkspace guide={…} course={…}>`.
  - `TextDiagramWorkspaceProps` 에 `guide?: GuideView | null`, `course?: CourseRow[] | null`.
  - `UseTextTurnOptions` 에 `onGuide?(view: GuideView): void`, `say` 이벤트는 assistant 줄로 보인다(infra `useChatTurn` 이 say 를 다루는 방식을 따른다).
  - `textMessagesToLines` 가 meta.guide 가 있는 메시지를 `messagesToLines` 와 같은 guide 줄(notes·done)로 바꾼다.
  - 학습 중: `useGuide({ diagramId, initial: guide, serverLines: initialChat, busy, replaceLines })` 를 쓰고 `ChatPanel` 에 `guide={{ view, onQuit, onRebuild: undefined }}`. CodeTab `readOnly={turn.busy || learning}` + 탭 위 한 줄 `"학습 중에는 코드를 고칠 수 없어요. 학습을 그만두면 고칠 수 있어요."`. 이력 되돌리기 결과의 `guide` 를 `onRestored` 로.
  - `GuideCard`: `view.stage !== "infra"` 면 env 단추 줄을 그리지 않는다(`view.env === null` 분기는 infra 에만).

- [ ] **Step 1: 실패하는 시험** — GuideCard: 글 단계 view(env null, envChoices [], current 있음) → 환경 단추 없음, 목표·예시·"n / N" 보임. lines: guide step·done meta 가 있는 글 메시지가 notes·done 줄이 됨. useTextTurn: `guide` 이벤트가 `onGuide` 로, `say` 가 줄로. TextDiagramWorkspace: guide active 면 코드 탭이 읽기 전용이고 안내 줄이 보임, 진행 카드 보임; guide 없으면 지금 그대로.
- [ ] **Step 2: 실패 확인** — 해당 `npx vitest run …` → FAIL.
- [ ] **Step 3: 구현**.
- [ ] **Step 4: 통과 확인** — 위 + `npm test` PASS.
- [ ] **Step 5: 커밋** — `feat(guide): 글 다이어그램 학습 화면(진행 카드·읽기 전용 코드 탭)`.

---

### Task 9: 단계 줄·다음 단계·주제 카드

**Files:**
- Create: `src/ui/guide/CourseStrip.tsx`
- Modify: `src/ui/guide/GuideCard.tsx`, `src/ui/guide/GuideDone.tsx`, `src/ui/guide/GuidePicker.tsx`, `src/app/(app)/learn/page.tsx`, `src/ui/chat/ChatPanel.tsx`(`ChatGuide` 에 course·onRestart), `src/ui/DiagramWorkspace.tsx`, `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`(infra 분기에도 course), `src/server/guide/runs.ts`
- Test: `tests/unit/CourseStrip.test.tsx`(새), `tests/unit/GuidePicker.test.tsx`(추가), `tests/unit/GuideDone.test.tsx`(추가 또는 새)

**Interfaces:**
- Consumes: Task 3 `courseRows`, Task 5 `startGuideStageAction`·`restartGuideStageAction`.
- Produces:
  - `courseFor(userId: string, guideId: string): Promise<CourseRow[] | null>` (`runs.ts`) — `listGuideRuns` → `courseRows`. 실패하면 null(학습 배지처럼 화면을 막지 않음).
  - `CourseStrip({ rows: CourseRow[]; current?: GuideStageId; disabled?: boolean; compact?: boolean })` — 순서 번호 ①~⑤, 제목, 종류 글(`kindDef(kind).labelKo`), progress. 줄마다 단추: todo「시작」·active「이어 하기」·done「다시 보기」(compact 에서는 단계 이름 자체가 단추). 누르면 `startGuideStageAction(guideId, stage)` → 성공 시 `router.push(\`/p/${projectId}/d/${diagramId}\`)`(GuidePicker 의 navigating 처리 재사용). 지금 단계는 `aria-current="step"`.
  - `GuideCard`·`ChatGuide`: `course` 가 있으면 카드 머리에 `CourseStrip compact current={view.stage}`.
  - `GuideDone`: props 에 `next?: CourseRow`(다음 단계, 없으면 「학습 모드로」 링크 `/learn`)와 `onRestart?(): Promise<string|void>`(글 단계일 때만 「처음부터 다시」). 구성도의 `rebuild` 단추는 그대로.
  - `GuidePicker`: `GuideSummary.stages.length > 1` 인 주제 카드는 환경 배지·「시작」 대신 `CourseStrip rows={course}`. learn/page.tsx 가 주제마다 `courseRows` 를 계산해 넘긴다(`GuidePicker` props 에 `courses: Record<string, CourseRow[] | null>`).

- [ ] **Step 1: 실패하는 시험** — CourseStrip: 다섯 줄 순서·글, 상태별 단추 이름, 누르면 action 호출·이동, 오류 문구 표시. GuidePicker: 쇼핑몰은 단계 줄, 메신저는 지금 카드 그대로. GuideDone: next 있으면 「다음 단계: ④ 상태 변화」, 없으면 「학습 모드로」, onRestart 있으면 「처음부터 다시」.
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/unit/CourseStrip.test.tsx tests/unit/GuidePicker.test.tsx tests/unit/GuideDone.test.tsx` → FAIL.
- [ ] **Step 3: 구현** — 모양은 `ui/guide/guide.module.css` 말씨, 12px 이상.
- [ ] **Step 4: 통과 확인** — 위 + `npm test` PASS.
- [ ] **Step 5: 커밋** — `feat(guide): 학습 단계 줄·다음 단계·주제 카드 단계 보기`.

---

### Task 10: 글 다이어그램 샘플

**Files:**
- Create: `src/domain/samples/text.ts`, `src/server/textSamples.ts`, `src/ui/textDiagram/TextSamplePicker.tsx`
- Modify: `src/app/(app)/actions.ts`, `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`, `src/ui/textDiagram/TextDiagramWorkspace.tsx`
- Test: `tests/unit/text-samples.test.ts`(새), `tests/integration/text-samples.test.ts`(새), `tests/unit/TextDiagramWorkspace.test.tsx`(추가)

**Interfaces:**
- Consumes: Task 4 `SHOP.textStages`.
- Produces:
  - `interface TextSample { id: string; title: string; kind: TextKind; text: string }`, `TEXT_SAMPLES: readonly TextSample[]` — `shop-flow`(flowchart)·`shop-sequence`·`shop-state`·`shop-er` 는 해당 단계 마지막 걸음 `text` 를 꺼내 쓰고, `shop-class`(class)는 손으로 쓴 쇼핑몰 주문 도메인(회원·주문·주문 항목·상품·결제와 관계). 제목은 "쇼핑몰 주문 처리 흐름" 처럼 한국어. `textSamplesFor(kind)`.
  - `importTextSample(userId, diagramId, sampleId): Promise<{ number: number }>` — `getOwnedDiagram`, 글 종류 아니면 `ValidationError(INFRA_ONLY 의 반대 문구 "글 다이어그램에서만 쓸 수 있어요.")`, 샘플 종류 ≠ 다이어그램 종류면 `ValidationError("이 종류에 없는 샘플이에요.")`, `assertNotLearning`, `withDiagramLock(USER_TURN_LOCK_WAIT_MS)` 안에서 `createVersion(source: "import", summary: "샘플: <제목>")`, 잠금 실패 `BUSY_MESSAGE`.
  - `importTextSampleAction(diagramId, sampleId): Promise<ActionResult<{ number }>>`.
  - `TextSamplePicker({ samples: { id; title }[]; onImport(id): void; disabled: boolean })` — 「샘플 불러오기」 메뉴 단추(캔버스 `SamplePicker` 와 같은 말씨·키보드: `usePopover`, `moveMenuFocus` 재사용). 빈 화면 안내(`TEXT_EMPTY_MESSAGE`) 아래에 보이며 글이 비어 있고 학습 중이 아니고 최신 버전을 보고 있을 때만. 가져오면 글이 새 버전으로 바뀐다(기존 저장 뒤 갱신 경로 재사용).

- [ ] **Step 1: 실패하는 시험** — 단위: 종류마다 샘플이 하나 이상, 모두 `validateMermaid` ok·정규화 같음, 쇼핑몰 단계 샘플 글이 대본 마지막 글과 같음. 통합: 성공 시 최신 글 = 샘플, 다른 종류 샘플 거절, 구성도 다이어그램 거절, 학습 중 거절. 화면: 빈 글이면 「샘플 불러오기」 보이고, 글이 있거나 학습 중이면 없음.
- [ ] **Step 2: 실패 확인** — 각 명령 FAIL.
- [ ] **Step 3: 구현**.
- [ ] **Step 4: 통과 확인** — 각 명령 PASS, `npm test` PASS.
- [ ] **Step 5: 커밋** — `feat(samples): 글 다이어그램 다섯 종류 샘플`.

---

### Task 11: 글 걸음 판정 평가

**Files:**
- Modify: `scripts/eval-guide.ts`
- Create: `tests/fixtures/guide/cases-shop-text.json`
- Test: `tests/unit/guide-eval-cases.test.ts`(새)

**Interfaces:**
- Produces: `Case` 에 `stage?: GuideStageId`(없으면 infra). `env` 는 infra 일 때만 필수. 걸음 찾기: 글 단계면 `textStageOf(getGuide(c.guide), c.stage)?.steps.find(s => s.id === c.step)`. 기준 파일 비교 키에 stage 를 넣는다(기존 키는 그대로 읽히게).
- 픽스처: 쇼핑몰 글 단계 걸음마다 맞는 답 2·틀린 답 1·질문 1 이상.

- [ ] **Step 1: 실패하는 시험** — `guide-eval-cases.test.ts`: 모든 `tests/fixtures/guide/cases*.json` 사례가 걸음을 찾고(`stage` 포함, 글 단계 사례는 env 없음), expect 값이 `match`·`miss`·`question`·`conflict` 중 하나, 사례 id 가 파일 전체에서 유일, 쇼핑몰 글 단계의 걸음마다 match 사례가 둘 이상·miss 사례와 question 사례가 하나 이상.
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/unit/guide-eval-cases.test.ts` → FAIL.
- [ ] **Step 3: 구현** — 스크립트·픽스처. 기준 파일 갱신은 사용자 요청 때(사내망 밖 `CLEF_API_URL=https://open-llm.cudo.co.kr:7777`).
- [ ] **Step 4: 통과 확인** — 위 PASS, `npx tsc --noEmit -p .` 0.
- [ ] **Step 5: 커밋** — `test(eval): 글 학습 걸음 판정 평가 문장`.

---

### Task 12: E2E

**Files:**
- Modify: `tests/e2e/fake-llm.ts`(`guideAnswers` 가 글 단계 걸음 goal 도 찾게: `GUIDE_LIST` 의 `textStages` 걸음 포함)
- Create: `tests/e2e/learning-course.spec.ts`

- [ ] **Step 1: 시험 작성** — (1) 가입 → `/learn` → 쇼핑몰 카드의 「③ 주고받는 순서」 시작 → 시퀀스 다이어그램 화면, 진행 카드 "1 / N", 코드 탭 읽기 전용 안내 → 1걸음 예시 문장 보내기 → 그림 글이 바뀌고(코드 탭에 participant 줄) 진행 카드 "2 / N" → 카드의 단계 줄에서 ④ 누름 → 상태 다이어그램으로 이동. (2) 새 프로젝트에 ER 다이어그램 만들기 → 「샘플 불러오기」 → 쇼핑몰 샘플 → 그림이 그려짐.
- [ ] **Step 2: 실행** — `npx playwright test tests/e2e/learning-course.spec.ts --reporter=line` → PASS. 사이드바 ⋯ 는 줄에 올린 뒤 누른다(`text-diagram.spec.ts` 방식).
- [ ] **Step 3: 전체 확인** — `npm test`, `npm run test:int`, `npx playwright test` 모두 PASS, `npx tsc --noEmit -p .`·`npx eslint .` 0.
- [ ] **Step 4: 커밋** — `test(e2e): 학습 과정 단계 이동과 글 샘플`.

---

## 합친 뒤(계획 밖, 사용자 요청 때)

- 개발 DB·운영 DB 에 `0016` 을 앱보다 먼저 적용.
- docs 사이트 동기화(`architecture.md` 학습 모드·데이터 모델 절, `npm run docs:refresh && npm run build`).
- `npm run eval:guide` 기준 파일 다시 저장.
