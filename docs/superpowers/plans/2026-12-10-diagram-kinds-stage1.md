# 다이어그램 종류 확장 1단계 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 프로젝트 안에서 시퀀스·플로우·클래스·상태·ER 다이어그램을 만들고, 대화나 직접 수정으로 Mermaid 글을 고쳐 그림·이력·내보내기·MCP 까지 쓰게 한다.

**Architecture:** `diagrams.kind` 로 종류를 나누고, 종류마다 엔진(`infra` | `mermaid`)을 둔다. mermaid 엔진의 버전 상태는 `{ format: "mermaid", text }` 이고, 저장하는 모든 길(AI 차례·직접 수정·MCP)이 서버 문법 검사 하나를 거친다. 화면·대화 경로는 엔진을 보고 갈리며 인프라 쪽 코드는 겉부분 뽑아내기 말고는 동작을 바꾸지 않는다.

**Tech Stack:** Next.js 15(App Router, standalone 빌드), drizzle + Postgres, mermaid 12.x, jsdom, vitest(node·jsdom·integration), Playwright, 사내 vLLM(Qwen, `QwenClient.streamCompletion`).

**Spec:** `docs/superpowers/specs/2026-12-09-diagram-kinds-design.md` (구현자는 이 계획과 함께 읽는다)

## Global Constraints

- 작업 위치: worktree `C:\Users\devsh\Desktop\new-study\infra-diagram-kinds`, 브랜치 `feat/diagram-kinds`. `node_modules` 는 이 폴더에서 `npm ci` 로 설치한다(다른 폴더로 junction 을 걸지 않는다).
- 처음 여는 종류는 `sequence`, `flowchart`, `class`, `state`, `er` 다섯 가지. 종류는 만들 때 정하고 바꿀 수 없다.
- 글 길이 상한 `TEXT_MAX = 20_000` 자. AI 다시 쓰기 `MAX_TEXT_RETRIES = 2`.
- 문법 검사를 통과하지 못한 글은 버전이 되지 않는다. `%%{` 지시문은 거절한다.
- mermaid 는 인프라 화면 번들에 들어가면 안 된다(새 화면에서만 `import()`).
- 인프라 구성도의 동작·문구는 바뀌지 않는다. 기존 단위·통합·E2E 시험은 **고치지 않고** 통과해야 한다. 예외는 총칭 문구("구성도" → "다이어그램")를 글자 그대로 확인하는 시험뿐이고, 그 시험은 Task 13 에서만 고친다.
- 부르는 말: 여러 종류에 걸친 문구는 "다이어그램", 인프라 종류와 그 전용 화면·기능은 "구성도".
- UI 문구는 한국어, 짧게. 모양·여백·색은 `DESIGN.md` 를 따른다.
- 커밋 메시지는 이 저장소 방식(`feat(범위): …한다`)으로 쓰고 끝에 `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>` 를 붙인다.
- 새 라이브러리는 `mermaid` 하나만 더한다(`jsdom` 은 devDependencies → dependencies 로 옮긴다). 편집기 라이브러리는 넣지 않는다.

## Review Focus

1. **모델 답의 코드 블록이 닫히지 않았거나(출력 한도) 블록 안에 ``` 가 또 있다** → 깨진 글을 저장하지 않고 "그리지 못했어요 + 코드 탭에서 열기"로 끝난다. (Task 7, 8)
2. **Windows 에서 붙여 넣은 글(CRLF, 앞뒤 빈 줄, 탭)** → 줄바꿈을 LF 로 맞춰 저장하고 오류 줄 번호가 편집 칸의 줄과 맞는다. (Task 1, 5)
3. **직접 수정 저장이 다른 탭의 AI 차례·MCP 쓰기와 겹친다** → 409 로 거절하고 고치던 글은 남는다. 버전 번호가 겹치거나 덮어쓰지 않는다. (Task 5)
4. **이름에 `<img onerror=…>`·`<script>` 같은 HTML 이 든 글** → 그림에서 실행되지 않고 글자로만 보인다. (Task 11, 14)
5. **종류가 어긋난 호출**: 새 종류 id 로 인프라 전용 기능(샘플·흐름·`apply_commands`)을 부르거나, 인프라 구성도에 글 저장을 부른다 → 거절하고 상태 모양이 다른 버전이 생기지 않는다. (Task 4, 5, 10)

---

## 파일 구조

| 파일 | 책임 |
|---|---|
| `src/domain/diagramKinds.ts` (새로) | 종류 목록, 엔진, 상태 타입(`TextState`·`VersionState`), 줄 수 요약 |
| `src/domain/mermaidCheck.ts` (새로) | 문법 검사의 순수 부분(서버·브라우저 공용), 오류 문구 |
| `src/server/mermaid/validate.ts` (새로) | jsdom 으로 mermaid 를 준비해 서버에서 검사 |
| `src/server/mermaid/rules/*.ts` (새로) | 종류별 작성 규칙(프롬프트·MCP 안내 공용 원본) |
| `src/server/diagramText.ts` (새로) | 글 읽기·저장(직접 수정·MCP 공용) |
| `src/server/chat/turnShell.ts` (새로) | 종류와 무관한 차례 겉부분 |
| `src/server/chat/textPrompt.ts`, `fence.ts`, `textTurn.ts` (새로) | 글 차례 |
| `src/app/api/diagrams/[id]/text/route.ts` (새로) | 직접 수정 저장 |
| `src/ui/textDiagram/*` (새로) | 새 작업 화면 |
| `scripts/eval-mermaid.ts` (새로) | 모델 문법 통과율 점검 |
| 기존 파일 | `schema.ts`, `versions.ts`, `projects.ts`, `pipeline.ts`, `events.ts`, `turnLog.ts`, chat route, `actions.ts`, 인프라 전용 서버 함수들, `mcp/*`, `Sidebar.tsx`, `HistoryPanel.tsx`, 다이어그램 페이지, `next.config.ts`, `package.json` |

---

### Task 1: 서버 문법 검사와 운영 빌드 확인

설계 §5.3, §10 의 첫 위험을 여기서 닫는다. **이 작업의 Step 7 이 실패하면 뒤 작업을 시작하지 말고 멈춰 보고한다.**

**Files:**
- Create: `src/domain/diagramKinds.ts`, `src/domain/mermaidCheck.ts`, `src/server/mermaid/validate.ts`
- Modify: `package.json`, `next.config.ts`
- Test: `tests/unit/diagramKinds.test.ts`, `tests/unit/mermaidCheck.test.ts`, `tests/unit/mermaid-validate.test.ts`

**Interfaces:**
- Produces (`src/domain/diagramKinds.ts`):
  ```ts
  export const DIAGRAM_KINDS: readonly {
    kind: "infra" | "sequence" | "flowchart" | "class" | "state" | "er";
    labelKo: string;            // 구성도 / 시퀀스 / 플로우 / 클래스 / 상태 / ER
    engine: "infra" | "mermaid";
    header: string | null;      // sequenceDiagram / flowchart / classDiagram / stateDiagram-v2 / erDiagram
    mermaidTypes: readonly string[]; // 설계 §5.1 표의 "받는 diagramType"
  }[];
  export type DiagramKind = (typeof DIAGRAM_KINDS)[number]["kind"];
  export type TextKind = Exclude<DiagramKind, "infra">;
  export function isDiagramKind(v: unknown): v is DiagramKind;
  export function kindDef(kind: DiagramKind): (typeof DIAGRAM_KINDS)[number];
  export function engineOf(kind: DiagramKind): "infra" | "mermaid";
  export function defaultDiagramName(kind: DiagramKind): string; // "새 구성도", "새 시퀀스", "새 ER" …
  export const TEXT_MAX = 20_000;
  export type TextState = { format: "mermaid"; text: string };
  export type VersionState = DiagramState | TextState;
  export const isTextState: (s: VersionState) => s is TextState;
  export const emptyTextState: () => TextState;
  /** 줄 묶음(multiset) 차이로 센다. "3줄 추가, 1줄 삭제" / "3줄 추가" / "1줄 삭제". 같으면 "". */
  export function lineSummary(before: string, after: string): string;
  ```
- Produces (`src/domain/mermaidCheck.ts`):
  ```ts
  export type MermaidCheckFail =
    | { ok: false; reason: "syntax"; line?: number; message: string }
    | { ok: false; reason: "kind"; found: string }
    | { ok: false; reason: "directive" }
    | { ok: false; reason: "too_long" };
  export type MermaidCheck = { ok: true; text: string } | MermaidCheckFail; // text 는 정리된 글
  /** CRLF·CR → LF, 앞뒤 빈 줄 제거(줄 안의 들여쓰기는 둔다). */
  export function normalizeText(raw: string): string;
  export type ParseFn = (text: string) => Promise<{ diagramType: string }>;
  /** 순서: 정리 → 빈 글이면 ok → 길이 → 지시문(/%%\{/) → parse → 종류 대조. */
  export function checkMermaidWith(parse: ParseFn, kind: TextKind, raw: string): Promise<MermaidCheck>;
  export function checkMessage(fail: MermaidCheckFail, kind: TextKind): string;
  ```
  `checkMessage` 의 문구(글자 그대로):
  - syntax, 줄 있음: `${line}번째 줄에서 문법이 맞지 않아요.` / 줄 없음: `문법이 맞지 않아요.`
  - kind: `이 다이어그램은 ${labelKo}예요. 다른 종류는 새로 만들어 주세요.`
  - directive: `설정 지시문(%%{ }%%)은 쓸 수 없어요.`
  - too_long: `글이 너무 길어요(최대 20,000자).`
- Produces (`src/server/mermaid/validate.ts`):
  ```ts
  export function validateMermaid(kind: TextKind, raw: string): Promise<MermaidCheck>;
  ```

- [ ] **Step 1: 의존성 넣기.** `npm ci` 뒤 `npm install mermaid@^12.4.1`, 그리고 `jsdom` 을 dependencies 로 옮긴다(`npm install jsdom@^30.1.3`).

- [ ] **Step 2: 실패하는 시험 쓰기** (`tests/unit/diagramKinds.test.ts`, `tests/unit/mermaidCheck.test.ts`)

  ```ts
  // diagramKinds
  expect(DIAGRAM_KINDS.map((k) => k.kind)).toEqual(["infra", "sequence", "flowchart", "class", "state", "er"]);
  expect(engineOf("infra")).toBe("infra");
  expect(engineOf("er")).toBe("mermaid");
  expect(defaultDiagramName("infra")).toBe("새 구성도");
  expect(defaultDiagramName("sequence")).toBe("새 시퀀스");
  expect(lineSummary("a\nb", "a\nb\nc\nd\ne")).toBe("3줄 추가");
  expect(lineSummary("a\nb\nc", "a\nx")).toBe("1줄 추가, 2줄 삭제");
  expect(lineSummary("a", "a")).toBe("");
  expect(isTextState({ format: "mermaid", text: "" })).toBe(true);
  expect(isTextState(emptyState())).toBe(false);

  // mermaidCheck (가짜 parse 를 넣는다)
  const ok: ParseFn = async () => ({ diagramType: "sequence" });
  expect(normalizeText("\r\n\r\nsequenceDiagram\r\n  A->>B: hi\r\n\r\n")).toBe("sequenceDiagram\n  A->>B: hi");
  expect(await checkMermaidWith(ok, "sequence", "  \n ")).toEqual({ ok: true, text: "" }); // parse 를 부르지 않는다
  expect(await checkMermaidWith(ok, "sequence", "x".repeat(20_001))).toEqual({ ok: false, reason: "too_long" });
  expect(await checkMermaidWith(ok, "sequence", "%%{init: {}}%%\nsequenceDiagram")).toEqual({ ok: false, reason: "directive" });
  expect(await checkMermaidWith(ok, "er", "sequenceDiagram\n A->>B: x")).toEqual({ ok: false, reason: "kind", found: "sequence" });
  const bad: ParseFn = async () => { throw new Error("Parse error on line 3:\n...\nExpecting 'X'"); };
  expect(await checkMermaidWith(bad, "flowchart", "flowchart TD\n A[")).toMatchObject({ ok: false, reason: "syntax", line: 3 });
  expect(checkMessage({ ok: false, reason: "syntax", line: 3, message: "" }, "flowchart")).toBe("3번째 줄에서 문법이 맞지 않아요.");
  expect(checkMessage({ ok: false, reason: "kind", found: "er" }, "sequence")).toBe("이 다이어그램은 시퀀스예요. 다른 종류는 새로 만들어 주세요.");
  ```

- [ ] **Step 3: 돌려서 실패 확인.** `npx vitest run --project node tests/unit/diagramKinds.test.ts tests/unit/mermaidCheck.test.ts` → 모듈 없음으로 FAIL.

- [ ] **Step 4: `diagramKinds.ts`, `mermaidCheck.ts` 구현.** syntax 의 `message` 는 오류 첫 줄을 200자까지. `line` 은 `/Parse error on line (\d+)/` 로 뽑고 없으면 넣지 않는다. 다시 돌려 PASS.

- [ ] **Step 5: 서버 검사 시험 쓰기** (`tests/unit/mermaid-validate.test.ts`, node 프로젝트)

  ```ts
  const samples = {
    sequence: "sequenceDiagram\n participant U as 사용자\n U->>S: 주문",
    flowchart: "flowchart TD\n A[시작] --> B{확인}\n B -->|예| C[끝]",
    class: "classDiagram\n class Order{+id: string\n +pay()}\n Order <|-- SubOrder",
    state: "stateDiagram-v2\n [*] --> 대기\n 대기 --> 결제: 주문",
    er: "erDiagram\n ORDER ||--o{ ITEM : contains",
  } as const;
  for (const [kind, text] of Object.entries(samples)) expect((await validateMermaid(kind as TextKind, text)).ok).toBe(true);
  expect(await validateMermaid("class", "classDiagram\n class {{{")).toMatchObject({ ok: false, reason: "syntax", line: 2 });
  expect(await validateMermaid("er", samples.sequence)).toMatchObject({ ok: false, reason: "kind" });
  // 검사 뒤 전역이 남지 않는다
  expect(typeof (globalThis as { window?: unknown }).window).toBe("undefined");
  expect(typeof (globalThis as { document?: unknown }).document).toBe("undefined");
  // 동시에 처음 불러도 한 번만 준비한다
  await Promise.all([validateMermaid("er", samples.er), validateMermaid("state", samples.state)]);
  ```

- [ ] **Step 6: `validate.ts` 구현.** 모듈 범위의 `Promise` 하나에 준비를 담는다(동시 첫 호출이 같은 준비를 기다린다). 준비 순서는 아래 그대로다.

  ```ts
  // 1) jsdom 으로 window·document 전역을 만든다
  // 2) const { default: mermaid } = await import("mermaid");
  //    mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
  //    await mermaid.parse("flowchart TD\n A-->B");   // 데우기
  // 3) finally: delete globalThis.window; delete globalThis.document;
  ```
  `validateMermaid` 는 `checkMermaidWith((t) => mermaid.parse(t), kind, raw)` 를 돌려준다. 돌려서 PASS.

- [ ] **Step 7: 운영 빌드(standalone)에서 도는지 확인한다(위험 관문).**
  1. 임시 경로 `src/app/api/mermaid-spike/route.ts` 를 만든다: `GET` 이 `validateMermaid("flowchart", "flowchart TD\n A-->B")` 결과를 JSON 으로 돌려준다. 미들웨어가 로그인으로 돌려보내면 임시로 matcher 예외에 넣는다.
  2. `NEXT_OUTPUT=standalone npm run build` 뒤, `.next/standalone` 에서 `node server.js` 를 띄우고(이 폴더의 `node_modules` 만 쓰는지 보려고 **저장소 밖 임시 폴더로 `.next/standalone` 을 복사해** 띄운다) `curl localhost:<port>/api/mermaid-spike` 를 부른다.
  3. 기대: `{"ok":true,"text":"flowchart TD\n A-->B"}`.
  4. 실패하면 `next.config.ts` 에 `serverExternalPackages: ["jsdom", "mermaid"]` 와, 필요하면 `outputFileTracingIncludes` 로 두 패키지를 넣고 다시 한다. `tests/unit/next-config.test.ts` 가 설정을 글자로 확인하면 같이 맞춘다.
  5. 그래도 실패하면 **멈추고 보고한다**(설계 §10).
  6. 통과하면 임시 경로와 matcher 예외를 지운다. 커밋에 넣지 않는다.

- [ ] **Step 8: 전체 단위 시험.** `npm test` → 전부 PASS(기존 시험 포함).

- [ ] **Step 9: 커밋.** `feat(mermaid): 종류 목록과 서버 문법 검사를 넣는다`

---

### Task 2: 저장 — 종류 칸과 상태 타입

**Files:**
- Modify: `src/db/schema.ts`, `src/server/versions.ts`
- Create: `src/db/migrations/0015_diagram_kind.sql` (`npm run db:generate` 로 만든다)
- Test: `tests/integration/diagram-kind.test.ts`

**Interfaces:**
- Consumes: Task 1 의 `DiagramKind`, `VersionState`, `TextState`, `isTextState`.
- Produces:
  - `diagrams.kind`: `text("kind").$type<DiagramKind>().notNull().default("infra")`
  - `diagramVersions.state`: `.$type<VersionState>()`
  - `src/server/versions.ts`:
    ```ts
    export function createVersion(diagramId: string, state: VersionState, opts: CreateVersionOpts): Promise<{ id: string; number: number }>;
    export function getVersion(diagramId: string, number: number, tx?: Tx): Promise<VersionState | null>;
    export function getLatestState(diagramId: string, tx?: Tx): Promise<{ number: number; state: VersionState } | null>;
    /** 모양이 인프라가 아니면 던진다(Error). */
    export function getLatestInfraState(diagramId: string, tx?: Tx): Promise<{ number: number; state: DiagramState } | null>;
    export function getInfraVersion(diagramId: string, number: number, tx?: Tx): Promise<DiagramState | null>;
    /** 모양이 글이 아니면 던진다(Error). */
    export function getLatestText(diagramId: string, tx?: Tx): Promise<{ number: number; text: string } | null>;
    ```

- [ ] **Step 1: 실패하는 통합 시험 쓰기**

  ```ts
  // 기존 방식으로 만든 다이어그램은 kind 가 infra
  const d = await createDiagram(userId, projectId, "기존");
  const [row] = await db.select({ kind: diagrams.kind }).from(diagrams).where(eq(diagrams.id, d.id));
  expect(row.kind).toBe("infra");
  // 글 상태 버전을 넣고 읽는다
  await createVersion(d.id, { format: "mermaid", text: "erDiagram" }, { source: "form" });
  expect((await getLatestState(d.id))?.state).toEqual({ format: "mermaid", text: "erDiagram" });
  expect(await getLatestText(d.id)).toEqual({ number: 2, text: "erDiagram" });
  await expect(getLatestInfraState(d.id)).rejects.toThrow();
  ```

- [ ] **Step 2: 돌려서 실패 확인.** `npx vitest run --project integration tests/integration/diagram-kind.test.ts`

- [ ] **Step 3: 스키마·마이그레이션·읽기 함수 구현.** 마이그레이션 SQL 은 `ALTER TABLE "diagrams" ADD COLUMN "kind" text DEFAULT 'infra' NOT NULL;` 한 줄이어야 한다(다른 변경이 섞이면 스키마를 다시 본다).

- [ ] **Step 4: 인프라 전용 호출자를 좁은 함수로 바꾼다.** `getLatestState`·`getVersion` 을 부르는 곳을 모두 찾아(`grep -rn "getLatestState\|getVersion(" src`) 인프라 상태를 읽는 곳은 `getLatestInfraState`·`getInfraVersion` 으로 바꾼다. 모양과 무관하게 쓰는 곳 셋(`projects.ts` 의 복제, `mcp/apply.ts` 의 되돌리기, `versions.ts` 의 `restoreVersion`)만 넓은 함수를 그대로 쓴다. `npx tsc --noEmit` 이 통과할 때까지.

- [ ] **Step 5: 시험.** `npm test && npm run test:int` → 전부 PASS.

- [ ] **Step 6: 커밋.** `feat(db): 다이어그램에 종류 칸을 넣고 버전 상태가 Mermaid 글도 받게 한다`

---

### Task 3: 만들기·복제·목록이 종류를 안다

**Files:**
- Modify: `src/server/projects.ts`, `src/app/(app)/actions.ts`(`createDiagramAction`)
- Test: `tests/integration/projects.test.ts`(추가만)

**Interfaces:**
- Produces (`src/server/projects.ts`):
  ```ts
  export function createDiagram(userId: string, projectId: string, name: string, kind?: DiagramKind): Promise<{ id: string }>; // 기본 "infra"
  export function createDiagramWithFreeName(userId: string, projectId: string, name: string, kind?: DiagramKind): Promise<{ id: string; name: string }>;
  // getOwnedDiagram 의 반환에 kind: DiagramKind 추가
  // listProjects / listProjectsWithVersions 의 diagrams 원소, listDiagramsWithVersions 의 원소에 kind 추가
  // getDiagram 의 latest: { number: number; state: VersionState }
  ```
  - 새 종류의 1번 버전은 `emptyTextState()`, 인프라는 지금처럼 `emptyState()`.
  - `duplicateDiagram` 은 종류를 그대로 옮긴다. 흐름 복사(`copyFlows`)는 인프라일 때만 한다.
  - `isDiagramKind` 가 아닌 값은 `ValidationError("다이어그램 종류가 올바르지 않습니다")`.
- Produces (`actions.ts`): `createDiagramAction(projectId: string, name: string, kind?: DiagramKind)`.

- [ ] **Step 1: 실패하는 시험 쓰기**

  ```ts
  const s = await createDiagram(userId, projectId, "주문 흐름", "sequence");
  expect((await getOwnedDiagram(userId, s.id)).kind).toBe("sequence");
  expect((await getDiagram(userId, s.id)).latest).toEqual({ number: 1, state: { format: "mermaid", text: "" } });
  const copy = await duplicateDiagram(userId, s.id);
  expect((await getOwnedDiagram(userId, copy.id)).kind).toBe("sequence");
  const list = await listProjects(userId);
  expect(list[0].diagrams.find((d) => d.id === s.id)?.kind).toBe("sequence");
  await expect(createDiagram(userId, projectId, "x", "pie" as never)).rejects.toThrow(ValidationError);
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npx vitest run --project integration tests/integration/projects.test.ts`

- [ ] **Step 3: 커밋.** `feat(projects): 다이어그램을 종류를 정해 만들고 복제·목록이 종류를 돌려준다`

---

### Task 4: 인프라 전용 기능을 서버에서 막는다

**Files:**
- Modify: `src/server/projects.ts`(확인 함수), `src/server/samples.ts`, `fields.ts`, `zoneType.ts`, `ignore.ts`, `assumptions.ts`, `linkGuess.ts`, `flows.ts`, `flowSuggest.ts`, `explain.ts`, `src/server/chat/ask.ts`, `src/server/guide/*`(시작·그만두기는 대상 다이어그램이 있을 때), `projects.ts` 의 위치·방향 저장
- Modify: `src/app/api/diagrams/[id]/{explain,flows,flows/suggest,ask}/route.ts`(오류 → 400)
- Test: `tests/integration/infra-only.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const INFRA_ONLY_MESSAGE = "구성도에서만 쓸 수 있는 기능이에요.";
  /** getOwnedDiagram 을 거친 뒤 kind 가 infra 가 아니면 ValidationError(INFRA_ONLY_MESSAGE). 행을 돌려준다. */
  export function getOwnedInfraDiagram(userId: string, diagramId: string): ReturnType<typeof getOwnedDiagram>;
  ```
  위 서버 함수들이 지금 부르는 `getOwnedDiagram` 을 이것으로 바꾼다. 서버 액션은 `runResult` 가 `ValidationError` 를 `{ ok: false, error }` 로 돌려주므로 따로 고치지 않되, `run` 만 쓰는 액션(`clearPinnedAction` 등)은 던진 오류가 화면에 새지 않게 `runResult` 로 바꾸거나 조용히 무시한다.
  `sessions` 경로는 새 종류도 쓰되 `kind: "node"` 세션 만들기는 거절한다.

- [ ] **Step 1: 실패하는 시험 쓰기.** 시퀀스 다이어그램 하나를 만들고 아래를 각각 부른다. 모두 `INFRA_ONLY_MESSAGE` 로 거절되고, 끝난 뒤 그 다이어그램의 최신 버전 번호가 1 그대로이며 상태가 `{ format: "mermaid", text: "" }` 인지 확인한다.

  ```ts
  // 샘플 불러오기, 필드 저장, 망 종류, 가정 확정, 경고 무시, 망연계 추정 확정, 흐름 이름 바꾸기,
  // 위치 저장, 방향 저장 (각각의 서버 함수를 직접 호출)
  // API: POST /explain, GET·POST /flows, POST /flows/suggest, POST /ask → 400 { error: INFRA_ONLY_MESSAGE }
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npm run test:int` 전체 PASS(기존 인프라 시험 포함).

- [ ] **Step 3: 커밋.** `fix(server): 구성도 전용 기능을 다른 종류의 다이어그램에 부르면 거절한다`

---

### Task 5: 글 저장(직접 수정)

**Files:**
- Create: `src/server/diagramText.ts`, `src/app/api/diagrams/[id]/text/route.ts`
- Test: `tests/integration/diagram-text.test.ts`

**Interfaces:**
- Consumes: `validateMermaid`, `checkMessage`, `lineSummary`, `withDiagramLock`, `USER_TURN_LOCK_WAIT_MS`, `createVersion(expectedLatest)`, `StaleVersionError`, `getLatestText`.
- Produces (`src/server/diagramText.ts`):
  ```ts
  export type SaveTextResult =
    | { ok: true; version: number; text: string; unchanged?: true }
    | { ok: false; kind: "invalid"; fail: MermaidCheckFail; message: string }
    | { ok: false; kind: "stale"; latestVersion: number }
    | { ok: false; kind: "busy" }
    | { ok: false; kind: "not_text" };
  export const TEXT_STALE_MESSAGE = "다른 곳에서 바뀌었어요. 바뀐 내용을 불러온 뒤 다시 고쳐 주세요.";
  export const NOT_TEXT_MESSAGE = "이 다이어그램은 글로 고칠 수 없어요.";
  export function saveDiagramText(input: {
    userId: string; diagramId: string; text: string;
    expectedVersion?: number;              // 주면 최신과 다를 때 stale
    source: "form" | "mcp"; via?: "mcp"; summary?: string;
  }): Promise<SaveTextResult>;
  export function readDiagramText(userId: string, diagramId: string): Promise<{ kind: TextKind; version: number; text: string }>; // 인프라면 ValidationError(NOT_TEXT_MESSAGE)
  ```
  순서: 소유 확인 → 종류 확인(`not_text`) → 검사(`invalid`) → 구성도 잠금(`busy`) → 최신과 글이 같으면 버전을 만들지 않고 `unchanged` → 저장(요약은 `summary ?? lineSummary(before, after)`).
- Produces (경로): `PUT /api/diagrams/[id]/text`, 본문 `{ text: string(최대 40_000), expectedVersion: number }`.
  - 200 `{ version, text }` / 400 `{ error, line? }`(invalid, not_text, 본문 오류) / 401 / 404 / 409 `{ error: TEXT_STALE_MESSAGE, latestVersion }` 또는 `{ error: BUSY_MESSAGE }`.

- [ ] **Step 1: 실패하는 시험 쓰기**

  ```ts
  const d = await createDiagram(userId, projectId, "ER", "er");
  const ok = await saveDiagramText({ userId, diagramId: d.id, text: "erDiagram\r\n ORDER ||--o{ ITEM : has\r\n", expectedVersion: 1, source: "form" });
  expect(ok).toEqual({ ok: true, version: 2, text: "erDiagram\n ORDER ||--o{ ITEM : has" }); // CRLF 정리
  expect((await listVersions(d.id))[0]).toMatchObject({ number: 2, source: "form", summary: "2줄 추가" });
  // 같은 글 다시 → 버전이 늘지 않는다
  expect(await saveDiagramText({ userId, diagramId: d.id, text: "erDiagram\n ORDER ||--o{ ITEM : has", expectedVersion: 2, source: "form" })).toMatchObject({ ok: true, version: 2, unchanged: true });
  // 틀린 글 → 버전이 늘지 않는다
  expect(await saveDiagramText({ userId, diagramId: d.id, text: "erDiagram\n ORDER ||--", expectedVersion: 2, source: "form" })).toMatchObject({ ok: false, kind: "invalid" });
  // 다른 종류 글
  expect(await saveDiagramText({ userId, diagramId: d.id, text: "sequenceDiagram\n A->>B: x", expectedVersion: 2, source: "form" })).toMatchObject({ ok: false, kind: "invalid", message: "이 다이어그램은 ER예요. 다른 종류는 새로 만들어 주세요." });
  // 옛 번호
  expect(await saveDiagramText({ userId, diagramId: d.id, text: "erDiagram\n A ||--o{ B : x", expectedVersion: 1, source: "form" })).toEqual({ ok: false, kind: "stale", latestVersion: 2 });
  // 잠금이 잡혀 있는 동안 → busy (withDiagramLock 으로 잡아 두고 부른다)
  // 인프라 다이어그램 → not_text, 버전·상태 그대로
  // 빈 글로 저장 → ok (그림을 비운다)
  // 경로: 위 경우별 상태 코드와 본문
  ```
  조사 문구는 `ER예요` 가 어색하면 `checkMessage` 가 `src/domain/josa.ts` 를 쓰도록 Task 1 의 구현과 시험을 함께 고친다(받침에 맞는 "이에요/예요").

- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npx vitest run --project integration tests/integration/diagram-text.test.ts`

- [ ] **Step 3: 커밋.** `feat(text): Mermaid 글을 검사해 새 버전으로 저장하는 길을 넣는다`

---

### Task 6: 대화 차례의 겉부분을 뽑아낸다(동작 변화 없음)

**Files:**
- Create: `src/server/chat/turnShell.ts`
- Modify: `src/server/chat/pipeline.ts`
- Test: 새 시험 없음. 기존 `tests/unit/pipeline-*.test.ts`, `tests/integration/pipeline.test.ts`, `chat-route.test.ts`, `session-race.test.ts`, `turn-logs.test.ts` 가 **고치지 않은 채** 통과해야 한다.

**Interfaces:**
- Produces (`turnShell.ts`): `pipeline.ts` 의 `runChatTurn` 본문과 `sessionTurn` 을 옮겨 일반화한다.
  ```ts
  export interface ShellArgs { userId: string; diagramId: string; text: string; session?: ChatSessionTarget; signal: AbortSignal; emit(e: ChatEvent): void }
  export interface ShellHooks {
    /** 소유·세션 확인 뒤, 자리·잠금 전에 부른다(인프라는 학습 중 세션 거절). */
    precheck?(target: ChatSessionTarget | undefined): Promise<void>;
    /** 잠금 안의 차례 본문. emit 은 guardEmit 으로 감싼 것. */
    locked(ctx: { sessionId: string | null; followUp: boolean; emit(e: ChatEvent): void; log: TurnRecorder }): Promise<void>;
  }
  export function runTurnShell(args: ShellArgs, hooks: ShellHooks): Promise<ChatTurnResult>;
  ```
  `ChatSessionTarget`, `ChatTurnResult`, `guardEmit`, `turnSignals`, `streamFailure`, 문구 상수는 지금 자리에서 그대로 export 한다(가져다 쓰는 곳을 깨지 않는다).
- `runChatTurn` 은 `runTurnShell(args, { precheck: 학습 확인, locked: (c) => lockedTurn({ ...args, emit: c.emit }, c.sessionId, c.followUp, deps, c.log) })` 가 된다.

- [ ] **Step 1: 옮기기 전 기준선.** `npm test && npm run test:int` → PASS 를 확인하고 통과 수를 적어 둔다.
- [ ] **Step 2: 옮긴다.** 오류·기록·이벤트의 순서(소유 확인 → 세션 확인 → precheck → 자리 → 잠금, busy·session_gone 처리, `finally` 의 `writeTurnLog`)를 바꾸지 않는다.
- [ ] **Step 3: 같은 명령으로 다시.** 통과 수가 같고 시험 파일 diff 가 없어야 한다(`git diff --stat tests` 가 비어 있다).
- [ ] **Step 4: 커밋.** `refactor(chat): 차례의 소유 확인·자리·잠금·세션 겉부분을 따로 뽑는다`

---

### Task 7: 작성 규칙·프롬프트·답 가르기(순수 코드)

**Files:**
- Create: `src/server/mermaid/rules/{sequence,flowchart,class,state,er}.ts`, `src/server/mermaid/rules/index.ts`, `src/server/chat/textPrompt.ts`, `src/server/chat/fence.ts`
- Test: `tests/unit/mermaid-rules.test.ts`, `tests/unit/fence.test.ts`, `tests/unit/textPrompt.test.ts`

**Interfaces:**
- Produces (`rules/index.ts`):
  ```ts
  export interface KindRules { summary: string; example: string; musts: string[] }
  export const RULES: Record<TextKind, KindRules>;
  /** 프롬프트와 MCP 안내서가 같이 쓰는 글. 3,000자 이하. */
  export function rulesText(kind: TextKind): string;
  ```
  모든 종류의 `musts` 에 공통으로 넣을 것(글자 그대로): `한글이나 특수문자가 든 이름은 큰따옴표로 감싼다`, `id 는 영문 소문자·숫자·밑줄만 쓴다`, `%%{ }%% 지시문과 style·classDef·click 줄을 쓰지 않는다`, `첫 줄(머리말)을 바꾸지 않는다`. `example` 은 그 종류의 머리말로 시작하고 `validateMermaid` 를 통과해야 한다.
- Produces (`fence.ts`):
  ```ts
  /** 답 글을 흘려 받으며 ```mermaid 블록 앞의 글만 onProse 로 넘긴다. 블록이 열린 뒤 글은 넘기지 않는다. */
  export function createFenceSplitter(onProse: (delta: string) => void): {
    push(chunk: string): void;
    /** block: 없으면 null. 닫는 ``` 가 없으면 열린 뒤 끝까지(closed: false). */
    end(): { prose: string; block: string | null; closed: boolean };
  };
  ```
  - 여는 줄은 ```` ```mermaid ````(대소문자 무시, 줄 앞 공백 허용). 조각 경계에 걸쳐 와도 잡는다(끝의 백틱·`mer…` 꼬리는 다음 조각까지 붙들었다가 넘긴다).
  - 블록은 첫 닫는 ``` 줄에서 끝난다. 그 뒤 글은 버린다.
- Produces (`textPrompt.ts`):
  ```ts
  export function buildTextMessages(input: { kind: TextKind; current: string; history: { role: "user" | "assistant"; content: string }[]; text: string }): ChatMessage[];
  export function retryMessage(fail: MermaidCheckFail, kind: TextKind): ChatMessage; // role "user"
  export const TEXT_SAVED_FALLBACK = "그림을 바꿨어요.";
  ```
  시스템 글에 담을 것: 역할(이 종류의 다이어그램만 그린다), `rulesText(kind)`, 답 형식(한국어 한두 문장 + 바꿀 때만 ```` ```mermaid ```` 블록 하나에 **글 전체**, 질문이면 블록 없이 답), 다른 종류 요청에는 그리지 않고 `이 다이어그램은 ${labelKo}예요. … 새로 만들어 주세요.`로 답하라는 지시, 지금 글(비어 있으면 "아직 비어 있음").

- [ ] **Step 1: 실패하는 시험 쓰기**

  ```ts
  // rules
  for (const kind of ["sequence","flowchart","class","state","er"] as const) {
    expect((await validateMermaid(kind, RULES[kind].example)).ok).toBe(true);
    expect(rulesText(kind).length).toBeLessThanOrEqual(3000);
    expect(RULES[kind].example.startsWith(kindDef(kind).header!)).toBe(true);
  }
  // fence
  const out: string[] = []; const s = createFenceSplitter((d) => out.push(d));
  for (const c of ["결제 단계를 넣었", "어요.\n``", "`mer", "maid\nsequenceDiagram\n A->>B: x\n`", "``\n덧붙임"]) s.push(c);
  expect(out.join("")).toBe("결제 단계를 넣었어요.\n");
  expect(s.end()).toEqual({ prose: "결제 단계를 넣었어요.", block: "sequenceDiagram\n A->>B: x", closed: true });
  // 블록 없음
  // → { prose: "…", block: null, closed: false } 이고 모든 글이 onProse 로 나간다
  // 닫히지 않음(출력 한도)
  // → block 은 끝까지, closed: false
  // 블록 안에 ``` 가 든 줄이 또 있다 → 첫 닫는 줄에서 끝난다
  // 여는 줄이 ```Mermaid 또는 앞에 공백 → 잡는다. ```ts 블록 → 블록으로 보지 않고 글로 넘긴다
  // textPrompt
  const m = buildTextMessages({ kind: "er", current: "", history: [], text: "주문 테이블" });
  expect(m[0].role).toBe("system"); expect(m[0].content).toContain(rulesText("er")); expect(m[0].content).toContain("아직 비어 있음");
  expect(m.at(-1)).toEqual({ role: "user", content: "주문 테이블" });
  expect(retryMessage({ ok: false, reason: "syntax", line: 4, message: "Expecting X" }, "er").content).toContain("4번째 줄");
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npx vitest run --project node tests/unit/mermaid-rules.test.ts tests/unit/fence.test.ts tests/unit/textPrompt.test.ts`

- [ ] **Step 3: 커밋.** `feat(mermaid): 종류별 작성 규칙과 글 차례 프롬프트·답 가르기를 넣는다`

---

### Task 8: 글 차례(`runTextTurn`)와 대화 경로 분기

**Files:**
- Create: `src/server/chat/textTurn.ts`
- Modify: `src/server/chat/events.ts`, `src/server/chat/turnLog.ts`, `src/db/schema.ts`(`turn_logs.route` 타입에 제약이 있으면), `src/app/api/diagrams/[id]/chat/route.ts`
- Test: `tests/integration/text-turn.test.ts`, `tests/integration/chat-route.test.ts`(추가만)

**Interfaces:**
- Consumes: `runTurnShell`, `createFenceSplitter`, `buildTextMessages`, `retryMessage`, `validateMermaid`, `checkMessage`, `lineSummary`, `getLatestText`, `createVersion(expectedLatest)`, `listMessages`, `createMessage`, `turnSignals`, `streamFailure`, `HISTORY_FETCH`, `AI_UNAVAILABLE_MESSAGE`, `STALE_TURN_MESSAGE`.
- Produces (`events.ts`):
  ```ts
  // ChatEvent 에 추가
  | { t: "text_done"; version: number | null; status: "complete" | "aborted" | "failed";
      text?: string;                                   // 저장된 새 글(complete 이고 버전이 생겼을 때)
      draft?: string; draftError?: { line?: number; message: string }; // failed 일 때
      assistantMessageId: string }
  // MessageMeta 에 추가
  draft?: string;                                      // 최대 20,000자
  draftError?: { line?: number; message: string };
  ```
  `status` 이벤트의 `phase` 는 지금 값을 쓴다: 모델을 기다릴 때 `thinking`, 블록이 열리면 `drawing`, 검사할 때 `checking`, 다시 쓰게 할 때 `drawing` + `retry: true`.
- Produces (`turnLog.ts`): `TurnRoute` 에 `"text"` 추가.
- Produces (`textTurn.ts`):
  ```ts
  export const MAX_TEXT_RETRIES = 2;
  export const TEXT_FAILED_MESSAGE = "문법이 맞지 않아 그리지 못했어요.";
  export function runTextTurn(
    args: { userId: string; diagramId: string; kind: TextKind; text: string; session?: ChatSessionTarget; signal: AbortSignal; emit(e: ChatEvent): void },
    deps: Pick<ChatDeps, "qwen" | "turnTimeoutMs">,
  ): Promise<ChatTurnResult>;
  ```
  잠금 안의 흐름:
  1. 지금 글과 이 대화 줄기의 기록을 읽고 사용자 메시지를 저장한다. `start` 이벤트.
  2. `deps.qwen` 이 없으면 인프라와 같은 문구(`AI_UNAVAILABLE_MESSAGE`)로 끝낸다(기록 `route: "none"`, `status: "ai_unavailable"`).
  3. 모델을 부른다. 글은 `answer` 이벤트로 흘린다(블록은 흘리지 않는다).
  4. 블록이 없으면: 답만 저장하고 `text_done { version: null, status: "complete" }`.
  5. 블록이 있으면 검사한다. 닫히지 않은 블록(`closed: false`)과 빈 블록은 검사 없이 실패로 본다.
     - 통과: 최신과 같은 글이면 버전을 만들지 않는다. 다르면 `createVersion(source: "ai", messageId, summary: lineSummary, expectedLatest)`. `text_done { version, status: "complete", text }`. 답 글이 비면 `TEXT_SAVED_FALLBACK`.
     - 실패: `retryMessage` 를 붙여 다시 부른다(최대 2번, 앞선 답은 assistant 글로 넣는다). 다시 쓴 답의 글은 흘리지 않는다.
     - 끝까지 실패: 버전을 만들지 않는다. 답 글 끝에 줄을 바꿔 `TEXT_FAILED_MESSAGE` 를 붙여 저장하고 메타에 `status: "error"`, `draft`(마지막 블록, 20,000자까지), `draftError` 를 둔다. `text_done { version: null, status: "failed", draft, draftError }`.
  6. 중단·시간 초과는 `streamFailure` 로 처리하고 `text_done { status: "aborted" }`. `StaleVersionError` 는 `STALE_TURN_MESSAGE` 로 `error` 이벤트, 기록 `stale`.
  7. 기록: `route: "text"`, 모델·검사·저장 시간을 `log.time` 으로 잰다.
- Produces (chat route): `getOwnedDiagram` 의 `kind` 를 보고 `engineOf(kind) === "mermaid"` 면 `runTextTurn` 을 부른다. `choices` 는 무시한다. 상태 코드 처리(409·404·400)는 지금 것을 같이 쓴다.

- [ ] **Step 1: 실패하는 통합 시험 쓰기.** 가짜 `QwenClient`(미리 정한 답을 차례로 돌려준다)를 넣는다.

  ```ts
  // (a) 통과: 답 "주문을 넣었어요.\n```mermaid\nsequenceDiagram\n U->>S: 주문\n```"
  //   → 이벤트 순서에 start, answer(글 "주문을 넣었어요."만, 블록 글 없음), text_done{version:2,status:"complete",text:"sequenceDiagram\n U->>S: 주문"}
  //   → 버전 2: source "ai", summary "2줄 추가", messageId 가 assistant 메시지
  // (b) 블록 없음 → 버전 그대로 1, text_done{version:null,status:"complete"}
  // (c) 첫 답 틀림 → 둘째 답 맞음 → 모델 2번 호출, 둘째 호출의 마지막 글이 retryMessage, 버전 2
  // (d) 세 번 다 틀림 → 모델 3번 호출, 버전 1 그대로, text_done.status "failed", draft 가 셋째 블록,
  //     저장된 assistant 메시지 meta 에 draft·draftError·status "error", 내용이 TEXT_FAILED_MESSAGE 로 끝난다
  // (e) 닫히지 않은 블록(finishReason "length") → 실패 경로(d)와 같다
  // (f) 다른 종류 글(ER 다이어그램에 sequenceDiagram) → 다시 쓰기 대상, 끝까지면 failed
  // (g) qwen 없음 → error 이벤트 AI_UNAVAILABLE_MESSAGE, 버전 그대로
  // (h) 차례 도중 saveDiagramText 로 끼어들기 → 이번 저장은 버려지고 STALE_TURN_MESSAGE
  // (i) turn_logs 에 route "text" 한 줄
  // (j) 경로: 시퀀스 다이어그램에 POST /chat → text_done 이 오고, 인프라 구성도에 POST /chat → 지금처럼 done 이 온다
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npx vitest run --project integration tests/integration/text-turn.test.ts tests/integration/chat-route.test.ts`

- [ ] **Step 3: 전체.** `npm test && npm run test:int` → PASS.

- [ ] **Step 4: 커밋.** `feat(chat): Mermaid 종류의 다이어그램은 글 전체를 받아 검사한 뒤 저장하는 차례로 돈다`

---

### Task 9: 이력 — 미리 보기·되돌리기

**Files:**
- Modify: `src/server/versions.ts`(`restoreVersionWithMessage`), `src/app/(app)/actions.ts`(`getVersionAction`), `src/ui/HistoryPanel.tsx`
- Test: `tests/integration/versions.test.ts`(추가), `tests/unit/HistoryPanel.test.tsx`(추가)

**Interfaces:**
- Produces:
  - `getVersionAction(diagramId, number): Promise<VersionState | null>`
  - `restoreVersionWithMessage`: 되돌릴 상태가 글이면 `describeChange` 를 무시하고 안내는 첫 줄(지금의 "○번 버전으로 되돌렸어요" 줄)만 남긴다.
  - `HistoryPanelProps.onCompare?: (number: number) => void` — 없으면 "현재와 비교" 단추를 그리지 않는다.
  - `SOURCE_LABEL.form` 은 그대로 "직접 입력".

- [ ] **Step 1: 실패하는 시험 쓰기**

  ```ts
  // 통합: ER 다이어그램에 글 버전 2, 3 을 만들고 describeChange 를 켠 채 2 로 되돌린다
  const r = await restoreVersionLocked(d.id, 2, { describeChange: {} });
  expect(r.ok && r.number).toBe(4);
  expect((await getLatestText(d.id))?.text).toBe(v2Text);   // 던지지 않는다
  // 단위: onCompare 없이 그리면 "현재와 비교" 단추가 없고, 주면 지금처럼 있다
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.**
- [ ] **Step 3: 커밋.** `feat(history): Mermaid 글 버전도 미리 보고 되돌릴 수 있게 한다`

---

### Task 10: MCP

**Files:**
- Modify: `src/server/mcp/server.ts`, `read.ts`, `apply.ts`
- Test: `tests/integration/mcp-read.test.ts`, `mcp-apply.test.ts`(추가), `tests/unit/mcp-guide.test.ts`(추가)

**Interfaces:**
- Consumes: `readDiagramText`, `saveDiagramText`, `rulesText`, `createDiagram(kind)`, 목록의 `kind`.
- Produces(설계 §5.11 표 그대로):
  - `list_projects`, `list_diagrams`: 다이어그램 항목에 `kind`.
  - `create_diagram`: 선택 인자 `kind`(`z.enum` 여섯 값, 비우면 `infra`).
  - `get_diagram`: mermaid 엔진이면 `{ kind, name, version, text, url }`.
  - `set_diagram_text`(새 도구): 인자 `diagram_id`, `text`(최대 20,000자), `expected_version?`. `saveDiagramText({ source: "mcp", via: "mcp" })` 결과를 돌려준다. 실패 문구: invalid 는 `checkMessage` 글(줄 번호 포함), stale 은 지금의 `staleMessage`, busy 는 `MCP_BUSY_MESSAGE`, not_text 는 `이 다이어그램은 구성도예요. apply_commands 로 고치세요.`
  - `apply_commands`: mermaid 엔진이면 `이 다이어그램은 set_diagram_text 로 고치세요.` 오류. 아무것도 저장하지 않는다.
  - `get_guide`: 선택 인자 `kind`. 없으면 지금 안내서 끝에 한 줄 `시퀀스·플로우·클래스·상태·ER 은 get_guide 에 kind 를 넣어 다시 부르세요.` 를 붙인다(24,000자 계산에 이 줄을 포함한다). 있으면 `rulesText(kind)` 와 `set_diagram_text` 쓰는 법만 돌려준다.
  - 호출 횟수 제한(`rate.ts`)은 새 도구에도 건다.

- [ ] **Step 1: 실패하는 시험 쓰기.** 도구별로 한 건씩: 종류가 든 목록, `kind: "er"` 로 만들기, `set_diagram_text` 통과·문법 오류(줄 번호)·옛 번호·인프라 대상, 새 종류에 `apply_commands`(버전 그대로), `get_guide({ kind: "sequence" })` 에 `rulesText("sequence")` 가 들고 망 지식 절이 없음, 인자 없는 안내서가 24,000자 이하이며 덧붙인 줄로 끝남.
- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npm run test:int -- mcp` 와 `npx vitest run --project node tests/unit/mcp-guide.test.ts`
- [ ] **Step 3: 커밋.** `feat(mcp): 다이어그램 종류를 알리고 Mermaid 글을 읽고 바꾸는 도구를 넣는다`

---

### Task 11: 그리기와 내보내기(화면 부품)

**Files:**
- Create: `src/ui/textDiagram/mermaidClient.ts`, `MermaidView.tsx`, `exportText.ts`, `textDiagram.module.css`
- Test: `tests/unit/textDiagram-export.test.ts`, `tests/unit/MermaidView.test.tsx`

**Interfaces:**
- Produces (`mermaidClient.ts`):
  ```ts
  /** 처음 부를 때만 import("mermaid") 하고 초기화한다(securityLevel "strict", theme "base", themeVariables·fontFamily 는 CSS 토큰에서 읽는다). */
  export function renderMermaid(text: string, theme: "dark" | "light"): Promise<{ svg: string }>;
  export function checkMermaidClient(kind: TextKind, raw: string): Promise<MermaidCheck>; // checkMermaidWith + 브라우저 mermaid.parse
  ```
- Produces (`MermaidView.tsx`):
  ```tsx
  export function MermaidView(props: {
    text: string;            // 빈 글이면 children(빈 상태)을 그린다
    loading?: boolean;       // 뼈대
    children?: React.ReactNode;
    onSvg?(svg: string | null): void; // 내보내기가 쓴다
  }): JSX.Element;
  ```
  끌어서 이동, 휠 확대·축소(0.2~4배), "맞춤"·＋·－ 단추(각각 `aria-label`). 그리기에 실패하면 마지막으로 성공한 그림을 그대로 둔다. 테마가 바뀌면 다시 그린다.
- Produces (`exportText.ts`):
  ```ts
  export function svgWithBackground(svg: string, background: ExportBackground): string;
  /** MAX_CANVAS_SIDE·MAX_CANVAS_AREA·PNG_PIXEL_RATIO 를 지켜 줄인 크기. */
  export function pngSize(width: number, height: number): { width: number; height: number; scale: number };
  export function textExportFileName(projectName: string | undefined, diagramName: string | undefined, ext: "png" | "svg" | "mmd"): string; // exportFileName 규칙, 기본 이름 "InfraSketch-다이어그램"
  export function downloadText(svg: string, text: string, format: "png" | "svg" | "mmd", background: ExportBackground, fileName: string): Promise<void>;
  ```

- [ ] **Step 1: 실패하는 시험 쓰기**

  ```ts
  expect(pngSize(1000, 500)).toEqual({ width: 2000, height: 1000, scale: 2 });
  const big = pngSize(10_000, 1000); expect(big.width).toBeLessThanOrEqual(8192); expect(big.width * big.height).toBeLessThanOrEqual(16_000_000);
  expect(textExportFileName("쇼핑몰", "주문: 흐름", "mmd")).toBe("쇼핑몰-주문_ 흐름.mmd");
  expect(textExportFileName(undefined, undefined, "svg")).toBe("InfraSketch-다이어그램.svg");
  expect(svgWithBackground('<svg viewBox="0 0 10 10"></svg>', "light")).toContain("#FFFFFF");
  // MermaidView (mermaidClient 를 vi.mock 으로 바꾼다): 빈 글이면 children, 글이 있으면 svg 가 붙는다,
  // renderMermaid 가 던지면 앞 그림이 남는다, "맞춤" 단추가 있다
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.**
- [ ] **Step 3: 번들 확인.** `npm run build` 뒤 인프라 다이어그램 페이지의 첫 로드 청크에 mermaid 가 없는지 본다(`.next` 의 빌드 출력에서 그 경로의 First Load JS 가 이 작업 전과 같은 수준인지, 그리고 `grep -l "mermaid" .next/static/chunks/*.js` 로 나온 청크가 지연 로드 청크뿐인지). 결과를 커밋 메시지 본문에 한 줄로 적는다.
- [ ] **Step 4: 커밋.** `feat(ui): Mermaid 그림 보기와 SVG·PNG·글 내보내기 부품을 넣는다`

---

### Task 12: 새 작업 화면

**Files:**
- Create: `src/ui/textDiagram/TextDiagramWorkspace.tsx`, `CodeTab.tsx`, `useTextTurn.ts`, `TextChatPanel.tsx`(기존 `ChatPanel` 을 그대로 쓸 수 없을 때만)
- Modify: `src/app/(app)/p/[projectId]/d/[diagramId]/page.tsx`, `src/ui/chat/lines.ts`(메타 `draft` 를 줄에 싣기)
- Test: `tests/unit/CodeTab.test.tsx`, `tests/unit/useTextTurn.test.tsx`, `tests/unit/TextDiagramWorkspace.test.tsx`

**Interfaces:**
- Consumes: `MermaidView`, `checkMermaidClient`, `downloadText`, `HistoryPanel`(onCompare 없이), `restoreVersionAction`, `getVersionAction`, `listVersionsAction`, `useRemoteChanges`, `PUT /api/diagrams/[id]/text`, `text_done` 이벤트, 기존 대화 줄 부품·세션 고르기(구성도 대화 세션만).
- Produces:
  ```tsx
  export function TextDiagramWorkspace(props: {
    diagramId: string; name: string; projectName: string; kind: TextKind;
    latest: { number: number; text: string };
    initialChat: ChatLine[]; initialSessions: SessionEventPayload[]; initialPaging: …; // 페이지가 지금 넘기는 것과 같은 모양(구성도 대화 쪽만)
  }): JSX.Element;

  export function CodeTab(props: {
    kind: TextKind; saved: string; version: number;
    draft?: { text: string; error?: { line?: number; message: string } }; // "코드 탭에서 열기"로 들어온 초안
    readOnly: boolean;                                   // AI 차례 중
    onPreview(text: string | null): void;                // 검사를 통과한 글(틀리면 null → 그림은 그대로)
    onSaved(version: number, text: string): void;
    onDirty(dirty: boolean): void;
  }): JSX.Element;

  export function useTextTurn(diagramId: string, opts: { onSaved(version: number, text: string): void; onDraft(draft: string, error?: { line?: number; message: string }): void }): {
    send(text: string, session?: …): Promise<void>; busy: boolean; lines: ChatLine[]; stop(): void;
  };
  ```
- 화면 동작(설계 §5.4~5.7 그대로, 여기서 정하는 값):
  - 탭: `대화` · `코드` · `이력`. 좁은 화면 탭 줄: `그림` · `대화` · `코드` · `이력`.
  - 빈 상태 문구: `어떤 그림인지 대화로 설명하거나, 코드 탭에 Mermaid 글을 붙여 넣어 시작하세요.`
  - 코드 탭: 입력이 멈추고 300ms 뒤 검사. 오류는 편집 칸 아래 한 줄(`checkMessage` 글)과 줄 번호 칸의 그 줄 강조. 단추 `저장`(바뀐 것이 없거나 오류면 꺼짐), `되돌리기`(저장된 글로), `복사`.
  - 저장 409(stale): 문구를 보이고 `최신 불러오기` 단추를 준다. 누르기 전까지 고치던 글은 그대로다.
  - 다른 곳에서 버전이 바뀌면(`useRemoteChanges`): 고치던 글이 없으면 조용히 새 글로 바꾸고, 있으면 `다른 곳에서 바뀌었어요` 띠와 `최신 불러오기`.
  - 고치던 글이 있는 채 떠나려 하면(`beforeunload`, 사이드바 이동) 확인을 받는다.
  - 실패한 답 아래 `코드 탭에서 열기` 단추: 코드 탭으로 옮기고 초안과 오류를 넣는다. 새로고침 뒤에도 메시지 메타의 `draft` 로 된다.
  - 이력에서 버전을 고르면 그 글을 그림에 미리 보이고(코드 탭은 읽기 전용으로 그 글), `되돌리기`는 `restoreVersionAction(id, n)`(describeChange 없이).
  - 내보내기 메뉴: `PNG`, `SVG`, `Mermaid 글(.mmd)`, 배경 `어둡게`/`밝게`. 그림이 비어 있으면 꺼짐.
- 페이지: `engineOf(d.kind)` 가 `mermaid` 면 망 지식·학습 상태·노드 질문 세션을 읽지 않고 `TextDiagramWorkspace` 를 그린다. `latest.state` 가 글 상태가 아니면 `notFound()` 대신 오류를 던진다(데이터가 어긋난 것이라 숨기지 않는다).

- [ ] **Step 1: 실패하는 시험 쓰기**

  ```ts
  // CodeTab
  //  - 글을 고치면 300ms 뒤 checkMermaidClient 가 불리고, ok 면 onPreview(글), 실패면 onPreview(null) 과 오류 문구
  //  - 저장: fetch PUT 본문이 { text, expectedVersion: version }, 200 이면 onSaved(새 번호, 정리된 글)
  //  - 409 stale: TEXT_STALE_MESSAGE 와 "최신 불러오기"가 보이고 textarea 값은 그대로
  //  - readOnly 면 textarea 가 readOnly 이고 저장이 꺼진다
  //  - draft 를 주면 그 글과 오류가 들어가 있고 dirty 다
  // useTextTurn
  //  - 스트림 [start, answer×2, text_done{version:2,text}] → lines 에 답 글, onSaved(2, text)
  //  - text_done{status:"failed", draft, draftError} → onDraft(draft, draftError), 그 줄에 "코드 탭에서 열기"
  //  - 409 → 바쁨 문구 줄
  // TextDiagramWorkspace
  //  - latest.text 가 비면 빈 상태 문구, 탭 셋이 보이고 "설명"·"흐름" 탭이 없다
  //  - dirty 일 때 AI 차례가 시작되면 편집 칸이 읽기 전용
  ```

- [ ] **Step 2: 실패 확인 → 구현 → PASS.** `npx vitest run --project jsdom tests/unit/CodeTab.test.tsx tests/unit/useTextTurn.test.tsx tests/unit/TextDiagramWorkspace.test.tsx`
- [ ] **Step 3: 손으로 확인.** `npm run dev` 로 띄워 통합 시험용 DB 에 시퀀스 다이어그램을 하나 만들고(다음 작업 전이라 `createDiagram` 을 스크립트로 부른다) 붙여 넣기 → 저장 → 그림 → 이력 → 되돌리기 → 내보내기 세 가지를 직접 눌러 본다. 어두운·밝은 테마와 좁은 화면(390px)을 본다.
- [ ] **Step 4: 커밋.** `feat(ui): Mermaid 다이어그램 작업 화면(그림·대화·코드·이력)을 넣는다`

---

### Task 13: 사이드바 — 종류 표시·종류 고르기·총칭 문구

**Files:**
- Modify: `src/ui/Sidebar.tsx`, `src/ui/dialogs.tsx`(종류 고르기가 필요하면), `src/app/(app)/layout.tsx`·`page.tsx`(목록의 `kind` 넘기기), `src/server/projects.ts`(공통 문구), `src/app/api/diagrams/[id]/chat/route.ts`(공통 오류 문구), `src/server/mcp/server.ts`(종류와 무관한 설명)
- Test: `tests/unit/Sidebar.test.tsx`, `tests/unit/SidebarManage.test.tsx`(문구 갱신·추가), 문구를 글자로 확인하는 기존 시험

**Interfaces:**
- Consumes: 목록 원소의 `kind`, `createDiagramAction(projectId, name, kind)`, `DIAGRAM_KINDS`, `defaultDiagramName`.
- Produces(문구, 글자 그대로):
  - 항목 앞 종류 표시: 종류의 `labelKo`(구성도·시퀀스·플로우·클래스·상태·ER). 색은 한 가지, 보조기기에는 `${labelKo}, ${이름}` 으로 읽힌다.
  - `+ 구성도 추가` → `+ 다이어그램 추가`. 누르면 종류 여섯 개를 고르는 단계가 먼저 나오고(기본 선택 `구성도`), 이름 기본값은 `defaultDiagramName(kind)`.
  - 대화상자 제목 `새 구성도` → `새 다이어그램`, 설명 `‘${projectName}’ 프로젝트 안에 빈 다이어그램을 만들어요.`
  - `구성도 이름 바꾸기` → `다이어그램 이름 바꾸기`, `구성도 삭제` → `다이어그램 삭제`, 삭제 확인 `‘${name}’ 다이어그램을 삭제할까요? …`(뒤 문장은 그대로), 프로젝트 삭제 확인의 `안에 있는 구성도 ${n}개와 각 구성도의…` → `안에 있는 다이어그램 ${n}개와 각 다이어그램의…`, `안에 구성도는 없어요.` → `안에 다이어그램은 없어요.`
  - 접힌 프로젝트의 수: `구성도 ${n}` → `다이어그램 ${n}`(읽기용 글도 같이).
  - 프로젝트 만들기 설명 `빈 구성도 ‘새 구성도’가 함께 만들어져요.` 는 그대로 둔다(첫 다이어그램은 구성도다).
  - 공통 오류: `구성도를 찾을 수 없어요.` → `다이어그램을 찾을 수 없어요.`(chat route 와 새 text route), 이름 겹침·이름 검사 문구의 "구성도" → "다이어그램".
  - 인프라 작업 화면 안의 문구와 인프라 전용 MCP 설명은 건드리지 않는다.

- [ ] **Step 1: 바뀔 문구를 확인하는 기존 시험을 찾는다.** `grep -rn "구성도" tests | grep -v "인프라\|학습"` 로 후보를 보고, 위 목록에 해당하는 것만 새 문구로 고친다(고친 시험 파일 목록을 커밋 메시지에 적는다).
- [ ] **Step 2: 새 시험 쓰기**

  ```ts
  // 목록에 kind 가 sequence 인 항목 → "시퀀스" 표시가 보인다
  // "+ 다이어그램 추가" → 종류 여섯 개가 보이고 "ER" 을 고르면 이름 칸 기본값이 "새 ER",
  //   만들기를 누르면 createDiagramAction(projectId, "새 ER", "er") 가 불린다
  // 종류를 고르지 않고 만들면 kind 는 "infra"
  ```

- [ ] **Step 3: 실패 확인 → 구현 → PASS.** `npm test`
- [ ] **Step 4: 커밋.** `feat(sidebar): 다이어그램 종류를 보이고 새로 만들 때 종류를 고르게 한다`

---

### Task 14: E2E 와 모델 점검 스크립트

**Files:**
- Create: `tests/e2e/text-diagram.spec.ts`, `scripts/eval-mermaid.ts`
- Modify: `tests/e2e/fake-llm.ts`(글 차례 답), `package.json`(`"eval:mermaid": "tsx --env-file=.env scripts/eval-mermaid.ts"`)

**Interfaces:**
- Consumes: 전 작업.
- Produces (`fake-llm.ts`): 시스템 글이 글 차례 프롬프트이면, 사용자 글에 `틀리게` 가 들면 늘 문법이 틀린 블록을, 아니면 그 종류의 `RULES[kind].example` 을 블록으로 돌려준다.
- Produces (`eval-mermaid.ts`): 종류마다 요청 6개(새로 그리기 3, 고치기 3. 한글 이름·특수문자가 든 요청 포함)를 `--runs N`(기본 3)번 보내 `buildTextMessages` → Qwen → `createFenceSplitter` → `validateMermaid` 로 판정하고, 종류별 `첫 답 통과율`·`다시 쓰기 포함 통과율`·실패 사유 수를 표로 찍는다. `--dump` 는 실패한 답을 그대로 찍는다. 사내망 밖에서 돌리는 방식은 `scripts/eval-intent.ts` 를 따른다.

- [ ] **Step 1: E2E 쓰기**

  ```ts
  // 1) 프로젝트에서 "+ 다이어그램 추가" → "시퀀스" → 만들기 → 빈 상태 문구가 보인다
  // 2) 대화에 "주문 흐름 그려 줘" → 그림 영역에 svg 가 생기고 이력에 "AI" 버전이 하나 는다
  // 3) 코드 탭에서 한 줄을 더해 저장 → 이력에 "직접 입력" 버전, 요약 "1줄 추가"
  // 4) 코드 탭에 틀린 글 → 오류 문구가 보이고 저장이 꺼져 있고 그림은 그대로
  // 5) 이력에서 앞 버전 되돌리기 → 그림과 코드가 그 글로 돌아간다
  // 6) "틀리게 그려 줘" → "문법이 맞지 않아 그리지 못했어요." 와 "코드 탭에서 열기", 누르면 코드 탭에 초안과 오류
  // 7) 이름이 "<img src=x onerror=window.__x=1>" 인 참여자를 붙여 넣어 저장 → window.__x 가 undefined 이고 글자로 보인다
  // 8) 내보내기 SVG·.mmd 를 내려받으면 파일 이름이 "<프로젝트>-<다이어그램>.svg|mmd"
  // 9) 같은 프로젝트의 인프라 구성도로 가면 설명·흐름 탭이 있고 지금처럼 돈다
  ```

- [ ] **Step 2: 돌린다.** `npm run test:e2e` → 새 파일과 기존 파일 전부 PASS.
- [ ] **Step 3: 점검 스크립트를 한 번 돌린다(사내 모델에 닿는 곳에서).** `npm run eval:mermaid -- --runs 3`. 다시 쓰기 포함 통과율이 낮은 종류는 `--dump` 로 실패 답을 보고 Task 7 의 `musts`·`example` 을 다듬는다(규칙 시험이 계속 통과해야 한다). 모델에 닿지 못하면 건너뛰고 보고에 "돌리지 못함"이라고 적는다. 통과율은 문턱이 아니다.
- [ ] **Step 4: 마지막 확인.** `npm run lint && npx tsc --noEmit && npm test && npm run test:int && npm run test:e2e && NEXT_OUTPUT=standalone npm run build`
- [ ] **Step 5: 커밋.** `test(text): Mermaid 다이어그램 E2E 와 모델 문법 점검 스크립트를 넣는다`

---

## 끝난 뒤(이 계획 밖, 합칠 때 할 일)

- 운영 DB 에 `0015_diagram_kind.sql` 을 **앱 배포 전에** 적용한다.
- main 에 합친 뒤 `feat/docs-site` worktree 에서 `architecture.md` 를 갱신하고 graph 를 다시 만든다.
- worktree 를 지울 때 `node_modules` 가 junction 이 아닌지 먼저 본다.
