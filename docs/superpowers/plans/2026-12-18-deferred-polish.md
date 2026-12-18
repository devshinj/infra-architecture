# 미뤄 둔 작은 결함 묶음 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 공유 링크·계정·학습 과정의 미뤄 둔 결함을 사용자 결정대로 고치고 중복 코드를 하나로 모은다.

**Architecture:** 새 장치 없이 기존 장치(`withNext`/`safeNext`, `disabledReason`/`disabledAction`, `endStatus`, `ui/dialogs.tsx` 포커스 패턴)를 넓혀 쓴다. 마이그레이션 없음.

**Tech Stack:** Next.js 15 App Router(server actions), Auth.js v5, Drizzle/Postgres, vitest(node·jsdom·integration), Playwright(포트 3100).

**Spec:** `docs/superpowers/specs/2026-12-18-deferred-polish-design.md`

## Global Constraints

- 마이그레이션·스키마 변경 금지. `.env`·`deploy/.env` 읽기·수정 금지. `db:migrate` 금지. 포트 3000 개발 서버 건드리지 않음.
- 화면 문구는 아래 값 그대로:
  - 받기 프로젝트 없음: `고른 프로젝트가 없어요. 다른 프로젝트를 골라 주세요`
  - 학습 중 다른 대화 입력칸: `학습 대화는 기본 대화에서만 해요`, 단추: `기본 대화로`
- `safeNext` 가 받는 모양은 정확히 둘: `/share/<SHARE_TOKEN_RE 43자>`, `/p/<uuid>/d/<uuid>`(소문자·대문자 hex uuid, 뒤에 다른 경로·쿼리 없음). 그 밖은 null.
- 학습 차례 기록 상태: 중단 `aborted`/`timeout`(일반 대화의 `endStatus` 와 같은 규칙), 버전 충돌 `stale`, 대본 깨짐(quit) `error` + error 칸 `guide broken`, 단계 안 맞음 `complete` + version 없음, 단계 맞음 `complete` + 만든 version. 새 상태 값 추가 금지.
- 각 Task 끝에 `npm run test`, `npx tsc --noEmit`, `npm run lint` 통과. DB 를 쓰는 서버 코드를 고친 Task 는 해당 `npm run test:int -- <파일>` 도.
- 커밋 메시지 한국어, 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. 세션이 끊긴 채 **서버 액션**(받기·공유 링크 만들기·구성도 조작)을 누르면 로그인으로 가고, 로그인 뒤 원래 화면으로 온다 — Task 2 가 액션 경로도 시험한다.
2. `x-pathname` 헤더는 브라우저가 위조할 수 있다 — `safeNext` 를 거치지 않은 값이 redirect 에 들어가면 안 된다(`//evil.com`, `/p/x/d/y/../../..`, `/share/<토큰>?a=b`) — Task 2 시험.
3. 받기에서 redirect(성공 이동)가 오류 문구로 바뀌어 보이면 안 된다 — Task 1 시험.
4. `?notice` 를 지울 때 `next` 가 같이 사라지면 안 된다 — Task 4 시험.
5. 학습이 끝났거나(마침·그만둠) 학습이 아닌 구성도에서는 다른 대화 입력칸이 잠기면 안 된다 — Task 7 시험.

---

### Task 1: 공유 받기 실패 안내, 미리보기 형식 검사, 받은 구성도 이름 비교

**Files:**
- Modify: `src/app/(app)/share/[token]/actions.ts`, `src/ui/share/ReceiveShare.tsx`, `src/server/share.ts`, `src/app/(app)/share/[token]/page.tsx`, `src/domain/share.ts`
- Test: `tests/unit/ReceiveShare.test.tsx`, `tests/integration/` 의 기존 share 시험 파일

**Interfaces:**
- Produces: `SHARE_MESSAGES.projectGone = "고른 프로젝트가 없어요. 다른 프로젝트를 골라 주세요"`; `receiveShareAction` 반환형 `{ ok: false; error: string; refresh?: true }`.

- [ ] **Step 1: 실패 시험 작성**
  - ReceiveShare: 액션이 `{ok:false,error:SHARE_MESSAGES.projectGone,refresh:true}` 를 돌려주면 그 문구가 `role="alert"` 로 보이고 `router.refresh` 가 1번 불린다(`next/navigation` 의 `useRouter` 를 mock).
  - ReceiveShare: 액션이 `digest` 를 가진 일반 Error(`Object.assign(new Error("x"),{digest:"123"})`)로 reject 하면 `GENERIC_ERROR` 가 보인다.
  - ReceiveShare: `digest: "NEXT_REDIRECT;replace;/p/a/d/b;307;"` 오류로 reject 하면 오류 문구가 없다.
  - integration: 버전 `v: 2` 스냅숏 링크에 `previewShareLink` 가 null.
  - integration: 「받은 구성도」 판정 — 화면(page)과 서버(`ensureReceivedProject`)가 같은 함수(예: `findReceivedProjectId(userId, tx?)`)를 쓴다. 대소문자만 다른 「받은 구성도」 이름이 있으면 둘 다 그것을 찾는다.
- [ ] **Step 2: 시험이 실패하는지 확인** — `npx vitest run tests/unit/ReceiveShare.test.tsx`
- [ ] **Step 3: 구현**
  - 액션: `NotFoundError` → `{ ok:false, error: SHARE_MESSAGES.projectGone, refresh: true }`(`notFound()` 쓰지 않음). `insertCopy` 단계의 FK 위반(23503, 그사이 지워짐)도 같은 결과가 되도록 `receiveShareLink` 에서 NotFoundError 로 바꾼다.
  - 화면: catch 는 `isRedirect(e)`(`src/ui/Sidebar.tsx:48` — 공용 위치로 옮겨도 됨)면 다시 던지고, 그 밖은 `GENERIC_ERROR`. `refresh` 가 오면 `router.refresh()`.
  - `findUsableLink` 에 `snapshot.v === 1` 조건을 넣고 `receiveShareLink` 의 중복 검사는 지운다.
  - 「받은 구성도」 찾기를 `src/server/share.ts` 의 함수 하나(SQL `lower()`)로 모으고 page 가 그것을 쓴다.
- [ ] **Step 4: 시험 통과 확인** — 위 unit + `npm run test:int -- share`
- [ ] **Step 5: 커밋** `fix(share): 받기 실패를 알리고 목록 새로고침, 미리보기도 형식 검사`

### Task 2: 세션이 끊긴 뒤 로그인하면 원래 화면으로

**Files:**
- Modify: `src/server/auth/next.ts`, `src/middleware.ts`, `src/middleware-paths.ts`, `src/app/(app)/layout.tsx`, `redirect("/login")` 하는 `(app)` 아래 page·actions 전부(목록: `grep -rn 'redirect("/login")' src`)
- Create: `src/server/auth/loginRedirect.ts`
- Test: `tests/unit/auth-next.test.ts`, `tests/unit/middleware-paths.test.ts`, 새 `tests/unit/loginRedirect.test.ts`

**Interfaces:**
- Produces: `safeNext(value)` 가 diagram 경로도 받음; `PATHNAME_HEADER = "x-pathname"`; `redirectToLogin(): never` — `headers()` 의 `x-pathname` 을 `withNext("/login", …)` 로 붙여 redirect.

- [ ] **Step 1: 실패 시험 작성**
  - `safeNext("/p/<uuid>/d/<uuid>")` → 그대로; `"/p/<uuid>/d/<uuid>/x"`, `"/p/<uuid>/d/<uuid>?a=1"`, `"//evil.com"`, `"/p/abc/d/def"`, `"/p/<uuid>/d/../../x"` → null. 기존 share 경우 유지.
  - `loginRedirectPath("/p/<uuid>/d/<uuid>")` → `/login?next=%2Fp%2F…`.
  - `redirectToLogin`: 헤더 `x-pathname` 이 diagram 경로면 `/login?next=…` 로, `//evil.com` 이면 `/login` 으로 redirect(`next/headers`·`next/navigation` mock).
- [ ] **Step 2: 실패 확인**
- [ ] **Step 3: 구현**
  - 미들웨어: 통과(`decision === "next"`)할 때 `NextResponse.next({ request: { headers } })` 로 요청 헤더에 `x-pathname = req.nextUrl.pathname` 을 덮어쓴다(브라우저가 보낸 같은 이름 헤더는 덮임).
  - `(app)` 아래 모든 `redirect("/login")` → `redirectToLogin()`. 받기 page 의 기존 `withNext` 는 그대로 둬도 된다.
- [ ] **Step 4: 통과 확인** — `npm run test`, `npx tsc --noEmit`
- [ ] **Step 5: 커밋** `fix(auth): 세션이 끊겨 다시 로그인하면 받기·구성도 화면으로 돌아온다`

### Task 3: 액션 결과 헬퍼·isUniqueViolation 하나로

**Files:**
- Create: `src/server/actionResult.ts`(일반 모듈, `"use server"` 아님), 공용 `isUniqueViolation` 은 `src/server/db-errors.ts`(또는 기존 관례 자리)
- Modify: `src/app/(app)/actions.ts:65-94`, `src/app/(app)/admin/actions.ts:48-60`, `src/app/(app)/share-actions.ts:12-34`, `src/app/(app)/share/[token]/actions.ts`, `src/server/projects.ts:61`, `src/server/auth/account.ts:165`, `src/server/admin/users.ts:191-204`, `src/server/auth/signup.ts:59-60`
- Test: 새 `tests/unit/actionResult.test.ts`, `tests/unit/db-errors.test.ts`

**Interfaces:**
- Consumes: Task 2 의 `redirectToLogin()`(세션 없을 때).
- Produces: `isUniqueViolation(e: unknown, constraint?: string): boolean` — cause 사슬 5단까지, 코드 `23505`, constraint 를 주면 이름까지 맞아야 true. `requireUserId(): Promise<string>`, 결과 감싸기 함수(이름은 작업자) — 기존 각 헬퍼의 동작 차이(일반 액션은 `BusyError` 도 `{ok:false}` 로, admin·share 는 아님)를 옵션으로 보존.

- [ ] **Step 1: 시험** — `isUniqueViolation`: 23505 직접/cause 2단/cause 6단(false)/다른 코드(false)/constraint 일치·불일치. 헬퍼: ValidationError → `{ok:false,error}`, NotFoundError 동작 기존과 같음, BusyError 옵션.
- [ ] **Step 2: 실패 확인** → **Step 3: 네 벌을 공용으로 교체** → **Step 4:** `npm run test`, `npm run test:int` 전체(계정·관리자·프로젝트 시험이 동작 보존을 지킨다)
- [ ] **Step 5: 커밋** `refactor: 액션 결과 헬퍼와 isUniqueViolation 을 하나로`

### Task 4: `?notice` 안내는 한 번만

**Files:**
- Create: `src/ui/useClearNotice.ts`(클라이언트 훅)
- Modify: `src/app/(auth)/login/LoginForm.tsx`, `src/ui/account/AccountPage.tsx`(안내를 그리는 클라이언트 컴포넌트)
- Test: 새 `tests/unit/useClearNotice.test.tsx`

**Interfaces:** `useClearNotice(active: boolean): void` — 마운트 때 `active` 면 `window.history.replaceState(history.state, "", 새주소)` 로 `notice` 만 뺀 주소로 바꾼다. 화면에 보인 안내는 그대로 남는다.

- [ ] **Step 1: 시험** — `/login?notice=reset&next=%2Fshare%2F<43자>` → `/login?next=%2Fshare%2F<43자>`; `/account?notice=email` → `/account`; notice 없으면 `replaceState` 안 부름; 해시 유지.
- [ ] **Step 2~4:** 실패 확인 → 구현 → `npm run test`
- [ ] **Step 5: 커밋** `fix(auth): 로그인·계정 안내가 새로고침 때 다시 뜨지 않게`

### Task 5: ShareDialog 접근성, unlockUser 트랜잭션, 레일 관리자 링크 시험

**Files:**
- Modify: `src/ui/share/ShareDialog.tsx`(147·149, 60-76 effect), `src/server/auth/rateLimit.ts:87-89`, `src/server/admin/users.ts:143-149`
- Test: `tests/unit/ShareDialog.test.tsx`, `tests/unit/Sidebar.test.tsx`(62-76 레일 시험 옆), 기존 admin integration 시험

- [ ] **Step 1: 시험**
  - ShareDialog: dialog 의 `aria-describedby` 가 안내문 요소 id 를 가리킨다; 대화상자 밖 요소에 focus 하면 포커스가 대화상자 안 첫 요소로 돌아온다(`ui/dialogs.tsx:167-184` 와 같은 동작).
  - Sidebar 접힌 레일: `isAdmin` 이면 계정 팝오버에 「관리자」 링크(`/admin`), 아니면 없음.
  - integration: `clearAttempts` 가 실패하면(트랜잭션 안에서 throw 하도록 주입) `unlock` 관리 기록이 남지 않는다; 성공하면 시도 기록이 지워지고 관리 기록 1건.
- [ ] **Step 2~4:** 실패 확인 → `clearAttempts(key, tx?)`, `unlockUser` 가 같은 tx 로 부름, ShareDialog 고침 → `npm run test`, `npm run test:int -- admin`
- [ ] **Step 5: 커밋** `fix: 공유 대화상자 접근성, 잠김 풀기를 한 트랜잭션으로, 레일 관리자 링크 시험`

### Task 6: 학습 판정 하나로 + 차례 기록 상태

**Files:**
- Modify: `src/server/guide/turn.ts`(24 `GuideTurnOutcome`, 122-140, 189-197), `src/server/guide/textTurn.ts`(60-75, 98-106, 135-142), `src/server/guide/judge.ts`, `src/domain/guides/judge.ts:64`, `src/server/chat/pipeline.ts:184-186`, `src/server/chat/textTurn.ts:104-106`
- Test: `tests/unit/guide-turn.test.ts`, `tests/unit/guide-judge.test.ts`, `tests/unit/turnLog.test.ts` 또는 pipeline 시험

**Interfaces:**
- Produces: `judgeStep(args: { text: string; step: …; clef: …; signal: AbortSignal; emit: …; diagramId: string; n: number }): Promise<StepVerdict | "aborted">`(`server/guide/judge.ts`). `GuideTurnOutcome` 의 handled 쪽: `{ handled: true; status: "complete" | "aborted" | "stale" | "error"; version: number | null; error?: string }`.

- [ ] **Step 1: 시험**
  - 구성도·글 각각: 단계 맞음 → `{status:"complete", version:<새 번호>}`; 안 맞음 → `{status:"complete", version:null}`; 판정 중 abort → `status:"aborted"`; 글 버전 충돌 → `"stale"`; 대본 깨짐 quit → `{status:"error", error:"guide broken"}`.
  - 호출자(pipeline·textTurn): handled 결과의 aborted 를 `endStatus("aborted", signal, timeout)` 으로 바꿔 timeout 을 구분해 `log.set({route:"guide", status, version, error})`.
  - `findConflict` 가 한 차례에 한 번만 불린다(판정 쪽이 결과를 받거나 호출자 검사를 뺀다).
- [ ] **Step 2~4:** 실패 확인 → `judgeStep` 으로 두 벌 교체(구성도의 판정 뒤 `start()` 는 호출자에 남김) → `npm run test`
- [ ] **Step 5: 커밋** `refactor(guide): 판정 순서를 하나로, 학습 차례 기록 상태를 실제 결과대로`

### Task 7: 학습 중 다른 대화는 읽기만

**Files:**
- Modify: `src/ui/chat/ChatPanel.tsx`(335-336 새 대화 숨김, 574 학습 카드 조건, 입력칸 `disabledReason`/`disabledAction`), `src/ui/text/TextDiagramWorkspace.tsx`(426 부근), `src/ui/DiagramWorkspace.tsx`(세션 고르기 전달), 서버 `LEARNING_LOCKED_MESSAGE` 를 쓰는 precheck(`pipeline.ts:94`, `textTurn.ts:60`) 문구는 그대로
- Test: `tests/unit/` ChatPanel·TextDiagramWorkspace 시험(있으면 그 파일, 없으면 새로)

**Interfaces:** 학습 중(`learning === true`)이고 고른 세션이 기본 대화가 아니면(`sessionId !== null`): 입력칸 `disabledReason="학습 대화는 기본 대화에서만 해요"`, `disabledAction={{ label: "기본 대화로", onClick: 기본 대화 고르기 }}`, 학습 카드 숨김. 기본 대화에서는 지금과 같다.

- [ ] **Step 1: 시험** — 구성도·글 각각: 학습 중 다른 세션 → 문구·단추 보임, 카드 없음, 단추 누르면 기본 대화 선택 콜백; 학습 중 기본 대화 → 카드 보임·입력 가능; 학습 아님 + 다른 세션 → 입력 가능.
- [ ] **Step 2~4:** 실패 확인 → 구현 → `npm run test`
- [ ] **Step 5: 커밋** `fix(guide): 학습 중 다른 대화는 읽기만, 기본 대화로 돌아가는 단추`

### Task 8: 학습 진행 목록 한 요청에 한 번

**Files:**
- Modify: `src/server/guide/runs.ts:130,144,178`, `src/app/(app)/learn/page.tsx:15`
- Test: `tests/unit/guide-badges.test.ts`, `tests/unit/guide-course.test.ts`

**Interfaces:** `listGuideRuns` 를 React `cache()` 로 감싼 export(이름 유지). `learnBadges`·`courseFor` 의 `load` 주입 인자는 시험용으로 그대로.

- [ ] **Step 1: 시험** — 기존 시험이 그대로 통과(주입 인자 동작 보존); `cache` 로 감싼 함수가 같은 인자로 두 번 불려도 내부 로더가 한 번(React `cache` 는 요청 범위 밖에서는 캐시하지 않으므로, 감싸는 로직을 `cache` 대신 주입 가능한 형태로 짜서 시험하거나 이 항목은 타입·기존 시험 통과로 갈음 — 작업자 판단, 보고에 적을 것).
- [ ] **Step 2~4:** 구현 → `npm run test`, `npx tsc --noEmit`
- [ ] **Step 5: 커밋** `perf(guide): 학습 진행 목록을 한 요청에서 한 번만 읽는다`

### 마무리 (컨트롤러)

- [ ] 전체: `npm run test`, `npm run test:int`, `npx tsc --noEmit`, `npm run lint`, `npm run build`
- [ ] E2E(포트 3100): `npx playwright test tests/e2e/share*.spec.ts tests/e2e/admin-account.spec.ts` 와 학습 관련 spec
- [ ] 최종 전체 브랜치 검토 → 사용자에게 합치기 여부 묻기(합치기·푸시는 요청 때만), 합친 뒤 docs 동기화
