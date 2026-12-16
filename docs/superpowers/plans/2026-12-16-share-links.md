# 구성도 공유 링크 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 구성도 주인이 7일짜리 공유 링크를 만들고, 링크를 가진 로그인 사용자가 「받기」로 자기 계정에 만든 순간 그대로의 복사본을 받는다.

**Architecture:** 링크를 만들 때 구성도 상태·흐름·고정 위치·설명을 스냅숏으로 떠서 `share_links` 한 줄에 저장한다. 받는 쪽은 토큰으로 그 줄만 읽고(원본 표는 읽지 않음) 받는 사람 프로젝트에 새 다이어그램을 만든다. 링크 GET 은 읽기만, 받기는 서버 액션.

**Tech Stack:** Next.js 15(App Router, server actions), Auth.js v5, Drizzle/Postgres, vitest(node·jsdom·integration), Playwright(포트 3100).

**Spec:** `docs/superpowers/specs/2026-12-16-share-links-design.md` — 결정·문구·한도는 거기가 기준.

## Global Constraints

- 문구는 쉬운 존댓말 "~해요", 오류 문구 상수는 끝 마침표 없음(기존 `MESSAGES` 꼴).
- 한도: 유효 7일, 구성도마다 살아 있는 링크 10개, 스냅숏 UTF-8 1,048,576바이트, 받기 사용자마다 1시간 30번.
- 토큰: 32바이트 무작위 base64url(43자), 원문 저장, 모양 `/^[A-Za-z0-9_-]{43}$/` 이 아니면 DB 를 보지 않는다.
- 받는 쪽 요청은 원본 `diagrams`·`diagram_versions`·`flows`·`explanations` 를 읽지 않는다(스냅숏만).
- 쓸 수 없는 링크(없음·멈춤·만료·만든 사람 멈춤)는 모두 같은 문구: "만료됐거나 멈춘 링크예요. 보낸 사람에게 새 링크를 부탁해 주세요".
- 모든 새 입구는 각자 `auth()`. 화면 모양은 DESIGN.md 와 기존 대화상자(`DialogView`)·메뉴 틀.
- 저장소 맨 위 `.env` 는 읽지 않는다. 개발 DB `db:migrate` 는 사용자 요청 때만. 포트 3000 건드리지 않음. bare `git stash` 금지. push·merge 금지.
- 커밋 끝줄 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- 시험 명령: 단위 `npx vitest run --project node --project jsdom <파일>`, 통합 `npx vitest run --project integration <파일>`, E2E `npx playwright test <파일>`, `npx tsc --noEmit`, `npx eslint <파일>`.

## Review Focus

1. 링크를 만든 뒤 원본을 고치거나 흐름·고정 위치를 바꾸고 받기 — 받은 것은 만든 순간 그대로(Task 2·3 시험).
2. 받은 복사본을 고치거나 지우기 — 원본은 그대로(Task 3 시험).
3. 다른 사람 프로젝트 id 를 받기 대상으로 보내기 — 거절(Task 3 시험).
4. 로그인 화면 `?next=https://evil.example` 이나 `//evil.example` — 무시하고 기본 경로로(Task 4 시험).
5. 메일 보안 장치가 링크를 미리 열기(GET) — 아무것도 바뀌지 않음(Task 6 시험).

---

### Task 1: 마이그레이션 0018 과 공유 도메인 타입

**Files:**
- Modify: `src/db/schema.ts` (새 표 `shareLinks`)
- Create: `src/db/migrations/0018_share_links.sql`(drizzle-kit), `src/domain/share.ts`
- Test: `tests/integration/share-schema.test.ts`, `tests/unit/share-domain.test.ts`

**Interfaces:**
- Produces:
  - 표 `shareLinks { id uuid pk, token text not null unique, diagramId → diagrams cascade, createdBy → users cascade, createdAt, expiresAt not null, revokedAt null, receivedCount int not null default 0, snapshot jsonb $type<ShareSnapshot> not null }`, 인덱스 `share_links_diagram_idx (diagram_id)`.
  - `src/domain/share.ts`:
    - `type SharedFlow = { key: string; data: <flows.data 타입>; source: FlowSource; reviewed: boolean }`
    - `type SharedExplanation = { targetKind: ExplanationTargetKind; targetId: string; signature: string; data: AnyExplanation }`
    - `type ShareSnapshot = { v: 1; name: string; kind: DiagramKind; layoutDirection: LayoutDirection; state: VersionState; flows: SharedFlow[]; pinnedPositions: PinnedPositions; explanations: SharedExplanation[]; counts: ShareCounts }`
    - `type ShareCounts = { nodes: number; edges: number; flows: number; lines: number }` (인프라: nodes/edges/flows, 글: lines = 글 줄 수, 나머지 0)
    - `SHARE_LIMITS = { ttlDays: 7, perDiagram: 10, maxBytes: 1_048_576, receivePerHour: 30 } as const`
    - `SHARE_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/`
    - `RECEIVED_PROJECT_NAME = "받은 구성도"`
    - `SHARE_MESSAGES = { unusable: "만료됐거나 멈춘 링크예요. 보낸 사람에게 새 링크를 부탁해 주세요", tooBig: "구성도가 너무 커서 공유 링크를 만들 수 없어요", tooManyLinks: "링크는 구성도마다 10개까지 만들 수 있어요. 안 쓰는 링크를 멈춰 주세요" }`
    - `countsOf(kind: DiagramKind, state: VersionState, flowCount: number): ShareCounts`

- [ ] **Step 1: 실패하는 시험** — 통합: 줄을 넣으면 `receivedCount 0`·`revokedAt null`; 같은 token 두 번은 unique 위반; 다이어그램을 지우면 줄이 사라지고, 만든 사용자를 지워도 사라진다. 단위: `countsOf("infra", 노드3·연결2 상태, 1)` → `{nodes:3, edges:2, flows:1, lines:0}`, `countsOf("sequence", {format:"mermaid", text:"a\nb\n\nc"}, 0)` → `lines: 3`(빈 줄 제외).
- [ ] **Step 2:** 두 시험 FAIL.
- [ ] **Step 3:** 스키마·도메인 작성, `npx drizzle-kit generate --name share_links`, SQL 이 새 표만 만드는지 확인.
- [ ] **Step 4:** PASS, tsc.
- [ ] **Step 5:** 커밋 `feat(db): 공유 링크 표(0018)와 공유 스냅숏 타입`

---

### Task 2: 링크 만들기·목록·멈추기·미리보기 (서버)

**Files:**
- Create: `src/server/share.ts`
- Test: `tests/integration/share-links.test.ts`

**Interfaces:**
- Consumes: Task 1 전부, `getOwnedDiagram`(projects.ts), `getLatestState`(versions.ts), `flows`·`explanations`·`diagrams.pinnedPositions`, `env.APP_URL`.
- Produces (`src/server/share.ts`):
  - `type ShareLinkRow = { id: string; url: string; createdAt: Date; expiresAt: Date; receivedCount: number }`
  - `createShareLink(userId: string, diagramId: string): Promise<ShareLinkRow>` — 주인 확인, 살아 있는 링크 10개면 `ValidationError(SHARE_MESSAGES.tooManyLinks)`, 스냅숏 바이트가 `maxBytes` 넘으면 `ValidationError(SHARE_MESSAGES.tooBig)`. 흐름은 만든 순서(`createdAt, id`), 설명은 그 다이어그램 것 전부. 글 다이어그램은 flows/explanations 빈 배열, pinnedPositions `{}`.
  - `listShareLinks(userId: string, diagramId: string): Promise<ShareLinkRow[]>` — 주인 확인, 멈추지 않고 만료 전만, 최신순.
  - `revokeShareLink(userId: string, linkId: string): Promise<void>` — 링크의 다이어그램 주인이 아니거나 없으면 `NotFoundError`(id 모양 확인 포함).
  - `type SharePreview = { name: string; kind: DiagramKind; senderName: string; counts: ShareCounts; expiresAt: Date }`
  - `previewShareLink(token: string): Promise<SharePreview | null>` — 읽기만. 모양 아님·없음·멈춤·만료·만든 사람 `suspended_at` 있음 → null.
  - 내부 공용 `findUsableLink(token, tx?)` 를 Task 3 이 쓴다(export).

- [ ] **Step 1: 실패하는 시험**

```ts
test("만든 순간을 고정한다: 만든 뒤 원본 상태·흐름·고정 위치를 바꿔도 스냅숏은 그대로");
test("남의 구성도로 만들면 NotFoundError");
test("살아 있는 링크 10개면 11번째는 tooManyLinks, 하나 멈추면 다시 된다");
test("스냅숏이 1MB 를 넘으면 tooBig");               // 큰 attrs 로 상태 부풀리기
test("목록은 살아 있는 것만 최신순, url 은 APP_URL/share/<token>");
test("남의 링크 멈추기는 NotFoundError, 내 링크 멈추면 목록에서 빠지고 미리보기 null");
test("미리보기: 이름·종류·보낸 사람·수·만료, 만료·멈춤·없는 토큰·모양 아닌 토큰·만든 사람 멈춤은 null");
test("미리보기는 아무것도 바꾸지 않는다(receivedCount 0 그대로)");
test("글 다이어그램 링크: lines 수, flows/explanations 비어 있음");
```

- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(share): 공유 링크 만들기·목록·멈추기·미리보기`

---

### Task 3: 링크로 받기 (서버)

**Files:**
- Modify: `src/server/share.ts`, `src/server/projects.ts`(필요하면 `insertCopy` 를 export 하거나 tx 를 받게), `src/server/auth/rateLimit.ts`
- Test: `tests/integration/share-receive.test.ts`

**Interfaces:**
- Consumes: Task 2 `findUsableLink`, `assertOwnedProject`, `findProjectByName`/`createProject`, `insertCopy`/`copyName`, `createVersion`(opts.tx 지원).
- Produces:
  - `type ReceiveTarget = { kind: "received" } | { kind: "project"; projectId: string }`
  - `receiveShareLink(userId: string, token: string, target: ReceiveTarget): Promise<{ projectId: string; diagramId: string }>` — 쓸 수 없는 링크 `ValidationError(SHARE_MESSAGES.unusable)`, 한도 넘으면 `ValidationError(MESSAGES.tooManyAttempts)`, 남의 프로젝트 `NotFoundError`.
  - `LIMITS.shareReceive = { max: 30, windowMs: 60 분 }`, `attemptKey.shareReceive(userId) = "share:receive:<id>"`.
  - 만드는 것: 다이어그램(스냅숏 name·kind·layoutDirection, 이름 겹치면 copyName), `pinnedPositions`, `flowsSuggestedAt = now()`, 첫 버전 `source: "import"`, `summary: "공유 링크로 받음(<보낸 사람 아이디>)"`, 흐름·설명 행. 그다음 `receivedCount + 1`. 중간 실패 시 만든 다이어그램이 남지 않아야 한다(트랜잭션 또는 정리).
  - 「받은 구성도」: 받는 사람의 같은 이름 프로젝트가 있으면 재사용, 없으면 만듦(동시 만들기 unique 충돌은 다시 찾기).

- [ ] **Step 1: 실패하는 시험**

```ts
test("받으면 「받은 구성도」에 같은 상태·흐름·고정 위치·설명·배치 방향·종류로 생기고 받은 수가 오른다");
test("「받은 구성도」가 있으면 재사용하고, 두 번 받으면 '이름 사본' 으로 하나 더 생긴다");
test("고른 내 프로젝트에 넣는다, 남의 프로젝트 id 는 NotFoundError 이고 아무것도 생기지 않는다");
test("받은 복사본을 고치거나 지워도 원본과 스냅숏은 그대로(행을 공유하지 않음)");
test("멈춘·만료·없는 링크·만든 사람 멈춤은 unusable, 아무것도 생기지 않는다");
test("flows_suggested_at 이 채워져 있다(자동 제안 안 함), 첫 버전 summary 에 보낸 사람 아이디");
test("설명 signature 가 그대로라 받은 상태로 다시 계산한 서명과 같다");   // signatureOf 로 확인
test("받기 31번째는 tooManyAttempts");
test("글 다이어그램 링크도 받는다(글 그대로, 흐름 없음)");
```

- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS + `tests/integration/projects*.test.ts` 회귀, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(share): 공유 링크로 구성도 받기`

---

### Task 4: 로그인·가입 뒤 링크로 돌아오기

**Files:**
- Create: `src/server/auth/next.ts`
- Modify: `src/middleware.ts`, `src/server/auth/actions.ts`(loginAction·signupAction), `src/app/(auth)/login/page.tsx`·`LoginForm.tsx`, `src/app/(auth)/signup/page.tsx`(+ 폼 컴포넌트)
- Test: `tests/unit/auth-next.test.ts`, 기존 `tests/unit/middleware*.test.ts`·`AuthForms` 시험 덧붙임

**Interfaces:**
- Produces: `safeNext(value: unknown): string | null` — `^/share/[A-Za-z0-9_-]{43}$` 만 그대로, 나머지 null.
- 미들웨어: 로그인 안 한 요청이 `/share/<토큰>` 이면 `/login?next=<인코딩한 경로>`, 그 밖은 지금처럼 `/login`.
- 로그인·가입 화면: `searchParams.next` 를 `safeNext` 로 거른 값을 숨은 칸 `next` 로 폼에 넣고, 「가입」/「로그인」 서로 링크에도 `?next=` 를 붙인다. 액션은 `redirectTo: safeNext(next) ?? "/"`; 가입 뒤 자동 로그인 실패는 `/login?notice=signup&next=…`.

- [ ] **Step 1: 실패하는 시험** — 단위: `safeNext("/share/" + 43자)` 그대로; `"https://evil.example"`, `"//evil.example"`, `"/share/짧음"`, `"/admin"`, `"/share/x/../admin"`, 배열·undefined → null. 미들웨어 시험: 로그인 안 한 `/share/<토큰>` → `/login?next=%2Fshare%2F<토큰>`, `/p/...` → `/login`. 폼 시험: next 가 있으면 숨은 칸과 가입 링크에 붙는다.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS + 기존 인증 단위 시험, tsc.
- [ ] **Step 5:** 커밋 `feat(auth): 공유 링크로 로그인·가입한 뒤 그 링크로 돌아온다`

---

### Task 5: 보내는 화면 — 공유 링크 대화상자

**Files:**
- Create: `src/app/(app)/share-actions.ts`("use server"), `src/ui/share/ShareDialog.tsx`(+ `.module.css`)
- Modify: `src/ui/Sidebar.tsx`(구성도 줄 ⋯ 메뉴 「복제」 아래 「공유 링크」), `src/canvas/Canvas.tsx` 상단 도구(내보내기 옆), `src/ui/textDiagram/TextDiagramWorkspace.tsx` 상단(내보내기 옆)
- Test: `tests/unit/ShareDialog.test.tsx`, 사이드바 시험 덧붙임

**Interfaces:**
- Consumes: Task 2 (`createShareLink`, `listShareLinks`, `revokeShareLink`, `ShareLinkRow`).
- Produces: 액션 `createShareLinkAction(diagramId)`, `listShareLinksAction(diagramId)`, `revokeShareLinkAction(linkId)` — `ActionResult` 꼴(`{ok:true,...}|{ok:false,error}`), 각자 `auth()`, `NotFoundError → notFound()`, `ValidationError → {ok:false}`. 날짜는 ISO 문자열로.
- 대화상자: 제목 「공유 링크」, 설명 "링크를 받은 사람은 자기 계정에 이 구성도의 복사본을 받아요. 지금 상태 그대로이고, 7일 동안 쓸 수 있어요.", 「새 링크 만들기」, 목록 줄(주소·「복사」·"M/D까지 · N명이 받았어요"·「멈추기」), 만든 직후 "링크를 만들었어요". 복사는 `navigator.clipboard.writeText`, 성공 시 "복사했어요".

- [ ] **Step 1: 실패하는 시험** — jsdom: 열면 목록 액션을 부르고 줄을 그린다; 「새 링크 만들기」 → 새 줄이 맨 위·"링크를 만들었어요"; 「복사」 → clipboard 에 url; 「멈추기」 → 액션 후 줄이 사라짐; `{ok:false,error}` 면 그 문구. 사이드바: 구성도 줄 메뉴에 「공유 링크」가 있고 프로젝트 줄에는 없다.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(share): 공유 링크 대화상자`

---

### Task 6: 받는 화면 — `/share/[token]`

**Files:**
- Create: `src/app/(app)/share/[token]/page.tsx`, `src/app/(app)/share/[token]/actions.ts`, `src/ui/share/ReceiveShare.tsx`(+ css)
- Test: `tests/unit/ReceiveShare.test.tsx`, `tests/integration/share-page.test.ts`(페이지가 아무것도 바꾸지 않음 — 미리보기 함수만 부르는지)

**Interfaces:**
- Consumes: Task 2 `previewShareLink`, Task 3 `receiveShareLink`·`ReceiveTarget`, `listProjects`.
- Produces: 페이지는 `(app)` 레이아웃 안(로그인 필요, 미들웨어가 next 처리). 미리보기 null → 안내 화면(`SHARE_MESSAGES.unusable`, 「내 구성도로」 링크). 아니면 요약(“이름 (종류)”, "보낸 사람: 아이디", 인프라 "노드 N · 연결 N · 흐름 N" / 글 "N줄", "M월 D일까지 받을 수 있어요"), 넣을 프로젝트 고르기(첫 항목 「받은 구성도」(없으면 "새로 만들어요" 꼬리), 그 뒤 내 프로젝트들), 「받기」. 액션 `receiveShareAction(token, target)` 성공 → `redirect("/p/<projectId>/d/<diagramId>")`; `{ok:false,error}` 를 화면에 보임.

- [ ] **Step 1: 실패하는 시험** — jsdom: 요약 문구(인프라/글 두 가지), 기본 선택이 「받은 구성도」, 다른 프로젝트 고르면 그 id 로 액션 호출, 오류 문구 표시. 통합: 페이지 서버 컴포넌트를 렌더(또는 `previewShareLink` 만 쓰는지 확인)한 뒤 `receivedCount` 0·새 다이어그램 0.
- [ ] **Step 2:** FAIL. **Step 3:** 구현. **Step 4:** PASS, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(share): 공유 링크 받기 화면`

---

### Task 7: E2E 와 문서

**Files:**
- Create: `tests/e2e/share-link.spec.ts`
- Modify: `docs/deploy.md`(0018 을 앱보다 먼저 — 표 하나 추가라 옛 앱+새 표는 안전), `README.md` 필요 시

- [ ] **Step 1:** E2E — A 가입 → 샘플 구성도 불러오기 → 사이드바 ⋯ 「공유 링크」 → 「새 링크 만들기」 → 주소를 화면에서 읽음 → A 로그아웃 → 새 컨텍스트 B 가 링크 열기 → 로그인 화면(주소에 next) → 「가입」 링크로 가입 → 링크로 돌아와 요약 확인 → 「받기」 → B 의 구성도 화면, 사이드바 「받은 구성도」 아래에 이름이 보이고 노드 수가 A 와 같다 → A 가 「멈추기」 → C 가 열면 `SHARE_MESSAGES.unusable`.
- [ ] **Step 2:** `npx playwright test tests/e2e/share-link.spec.ts` PASS, 이어 `auth-security.spec.ts`·`admin-account.spec.ts` PASS.
- [ ] **Step 3:** 문서 고침.
- [ ] **Step 4:** `npm test`, `npm run test:int`, `npx tsc --noEmit`, `npm run lint`.
- [ ] **Step 5:** 커밋 `test(e2e): 공유 링크 흐름, docs: 0018`
