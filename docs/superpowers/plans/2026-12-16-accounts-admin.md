# 계정과 관리자 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 관리자 페이지(사용자 목록·멈추기·잠김 풀기·메일·계정 만들기·관리자 지정·관리 기록)와 내 계정 화면(비밀번호·이메일 바꾸기·탈퇴), 첫 관리자 명령을 만든다.

**Architecture:** 지금 계정 구조(세션 번호 `session_version` 으로 로그인 끊기, 해시한 한 번 쓰는 링크, Node 의 `auth()` 가 세션 번호를 맞춰 봄)를 넓힌다. 관리자 여부는 토큰이 아니라 매 요청 DB 로 확인한다. 서버 로직은 `src/server/admin/`·`src/server/auth/` 모듈, 화면은 `(app)/admin`·`(app)/account`·`(auth)/verify-email`.

**Tech Stack:** Next.js 15(App Router, server actions), Auth.js v5(Credentials, JWT), Drizzle/Postgres, bcryptjs, nodemailer, vitest(node·jsdom·integration), Playwright(포트 3100, fake LLM).

**Spec:** `docs/superpowers/specs/2026-12-16-accounts-admin-design.md` — 결정·문구·한도 값은 거기가 기준이다. 이 계획과 어긋나면 설계서를 따른다.

## Global Constraints

- 화면·오류 문구는 쉬운 존댓말 "~해요"체, `MESSAGES` 는 끝에 마침표를 찍지 않는다(`src/server/auth/rules.ts` 기존 꼴).
- 화면 모양은 `DESIGN.md` 와 기존 MCP 연결 화면(`src/ui/mcp/`) 틀을 따른다.
- 관리 기능·내 계정 기능의 모든 입구(페이지·서버 액션)는 각자 `auth()` 로 사용자 id 를 얻는다. 관리 입구는 그다음 `requireAdmin()`. 미들웨어는 로그인만 본다.
- 관리자가 남의 비밀번호나 재설정·초대 링크를 볼 수 있는 길을 만들지 않는다(메일 서버가 없으면 링크는 개발·`RESET_LINK_LOG=1` 때 앱 로그에만).
- 한도 값: 초대 링크 72시간, 이메일 확인 링크 24시간, 재설정 1시간(그대로), 관리자 메일 `admin:mail:<대상 id>` 1시간 5번, 이메일 바꾸기 요청 `email:user:<id>` 1시간 3번, 사용자 목록 최대 200줄, 관리 기록 최근 50줄, AI 차례 수는 최근 90일 `turn_logs`.
- 저장소 맨 위 `.env` 는 읽거나 고치지 않는다. 개발 DB 에 `db:migrate` 는 사용자가 요청할 때만(테스트 DB 는 시험이 스스로 마이그레이션한다).
- 커밋 끝줄: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- 시험 명령: 단위 `npx vitest run --project node --project jsdom <파일>`, 통합 `npx vitest run --project integration <파일>`(5433 테스트 DB 가 없으면 `DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/infrasketch_test`), E2E `npx playwright test <파일>`, 타입 `npx tsc --noEmit`, 린트 `npx eslint <파일들>`.

## Review Focus

1. 이미 열려 있던 브라우저 탭에서 멈춘 계정이 서버 액션을 부를 때 — 로그인이 끊겨 거절돼야 한다(Task 2 시험).
2. 관리자 둘이 서로를 동시에 해제·멈춤 — 활성 관리자가 0명이 되면 안 된다(Task 4 동시 시험).
3. 이메일 확인 링크를 다른 계정으로 로그인한 브라우저에서 열 때 — 링크 주인 계정만 바뀐다(Task 6 시험).
4. 관리자 계정 만들기·탈퇴 확인에 `" Jae "` 처럼 공백·대문자 섞인 아이디 — 가입과 같은 정규화(Task 4·6 시험).
5. 초대 중 계정을 지운 뒤 그 초대 링크를 열 때 — "만료됐거나 이미 쓴 링크"(cascade, Task 4 시험).

---

### Task 1: 마이그레이션 0017과 스키마

**Files:**
- Modify: `src/db/schema.ts` (users 28-36, passwordResetTokens 64-69, 새 표 두 개)
- Create: `src/db/migrations/0017_accounts_admin.sql` (+ `meta/` 스냅숏은 drizzle-kit 이 만든다)
- Modify: `src/server/auth/password.ts:21-24` (null 해시 타입 대응만)
- Test: `tests/integration/accounts-schema.test.ts`

**Interfaces:**
- Produces: `users.isAdmin: boolean`, `users.suspendedAt: Date | null`, `users.lastLoginAt: Date | null`, `users.passwordHash: string | null`; `passwordResetTokens.purpose: PasswordLinkPurpose`; `export type PasswordLinkPurpose = "reset" | "invite"`; `emailChangeTokens { tokenHash (pk), userId → users cascade, newEmail, expiresAt, usedAt }`; `adminActions { id, at, adminId → users set null, adminName, targetId → users set null, targetName, action: AdminActionKind, detail: jsonb | null }` + index `admin_actions_at_idx (at desc)`; `export type AdminActionKind = "grant_admin" | "revoke_admin" | "suspend" | "unsuspend" | "unlock" | "send_reset" | "send_invite" | "create_account" | "delete_invited"`.

- [ ] **Step 1: 실패하는 시험** — `tests/integration/accounts-schema.test.ts`

```ts
test("새 계정은 관리자 아님·멈춤 없음·마지막 로그인 없음, 비밀번호 없이도 만들 수 있다", async () => {
  const [u] = await db.insert(users).values({ username: "nopw", email: "nopw@b.co", passwordHash: null }).returning();
  expect(u).toMatchObject({ isAdmin: false, suspendedAt: null, lastLoginAt: null, passwordHash: null });
});
test("재설정 링크 purpose 기본값은 reset", async () => { /* insert without purpose → purpose === "reset" */ });
test("계정을 지우면 email_change_tokens 는 함께 지워지고 admin_actions 는 이름을 남긴 채 id 만 비운다", async () => {
  // admin_actions 에 adminId·targetId 를 그 계정으로 넣고 계정 삭제 → 행 1개 남음, adminId/targetId null, 이름 그대로
});
```

- [ ] **Step 2:** `npx vitest run --project integration tests/integration/accounts-schema.test.ts` → FAIL(칸·표 없음).
- [ ] **Step 3:** 스키마를 고치고 `npx drizzle-kit generate --name accounts_admin` 로 0017 을 만든다. 만들어진 SQL 이 `password_hash` 의 NOT NULL 을 빼고 기존 행을 건드리지 않는지 눈으로 확인. `verifyCredentials` 는 해시가 null 이면 비교하지 않고 null 을 돌려주게만 고친다(시간 맞추기는 Task 2).
- [ ] **Step 4:** 같은 시험 PASS, `npx tsc --noEmit` 통과(null 해시로 깨지는 곳이 있으면 고친다).
- [ ] **Step 5:** 커밋 `feat(db): 계정 관리 칸과 이메일 확인·관리 기록 표(0017)`

---

### Task 2: 로그인·세션·MCP 의 멈춤과 마지막 로그인, MCP 키 작은 고침

**Files:**
- Modify: `src/server/auth/rules.ts` (MESSAGES), `src/server/auth/password.ts`, `src/auth.ts`, `src/server/auth/actions.ts` (loginAction), `src/server/auth/reset.ts` (requestPasswordReset), `src/server/mcpKeys.ts`
- Test: `tests/integration/accounts-login.test.ts`, `tests/integration/mcpKeys.test.ts`(덧붙임)

**Interfaces:**
- Consumes: Task 1 칸.
- Produces: `MESSAGES.accountSuspended = "이 계정은 멈춰 있어요. 관리자에게 문의해 주세요"`; `LoginResult` 의 reason 에 `"suspended"`; `class LoginSuspended extends CredentialsSignin { code = "suspended" }` (src/auth.ts); `currentSessionVersion(userId)` 는 멈춘 계정이면 null.

- [ ] **Step 1: 실패하는 시험** — `accounts-login.test.ts`

```ts
test("멈춘 계정: 맞는 비밀번호면 suspended, 틀리면 credentials", async () => {
  // suspendedAt=now 로 바꾼 뒤
  expect(await attemptLogin("jae", "password1", "unknown")).toEqual({ ok: false, reason: "suspended" });
  expect(await attemptLogin("jae", "wrong-pass", "unknown")).toEqual({ ok: false, reason: "credentials" });
});
test("비밀번호가 없는 계정은 늘 credentials", async () => { /* passwordHash null → reason credentials */ });
test("로그인 성공 때 last_login_at 을 기록한다", async () => { /* 전 null → 후 Date */ });
test("멈춘 계정의 세션 번호는 null(열린 로그인이 끊긴다)", async () => {
  expect(await currentSessionVersion(id)).toBeNull();
});
test("멈춘 계정의 MCP 키는 null, 풀면 같은 키가 다시 된다", async () => { /* verifyMcpKey */ });
test("멈춘 계정의 비밀번호 찾기는 ok 지만 링크를 만들지 않는다", async () => {
  // requestPasswordReset → "ok", password_reset_tokens 0줄, console.info 호출 없음
});
```

`mcpKeys.test.ts` 에 덧붙임:

```ts
test("UUID 모양이 아닌 id 로 지우면 NotFoundError", async () => {
  await expect(deleteMcpKey(uid, "not-a-uuid")).rejects.toBeInstanceOf(NotFoundError);
});
test("동시에 만들어도 10개를 넘지 않는다", async () => {
  // 9개 만든 뒤 Promise.allSettled 로 5개 동시 → 성공 1, 키 총 10
});
```

- [ ] **Step 2:** 두 파일 통합 시험 → FAIL.
- [ ] **Step 3:** 구현.
  - `attemptLogin`: 비밀번호가 맞은 뒤 `suspendedAt` 이 있으면 `{ ok:false, reason:"suspended" }`(실패 기록은 지우지 않는다), 성공이면 `last_login_at = now()`. 해시가 null 이면 모듈 상수 가짜 bcrypt 해시와 비교해 시간을 맞춘 뒤 실패.
  - `src/auth.ts` authorize: suspended → `throw new LoginSuspended()`. `loginAction` 은 code `"suspended"` 면 `MESSAGES.accountSuspended`.
  - `currentSessionVersion`: `suspendedAt` 이 있으면 null.
  - `verifyMcpKey`: 키 행의 `user_id` 가 `suspended_at is null` 인 계정일 때만 갱신·반환(where 에 `inArray(mcpKeys.userId, 멈추지 않은 사용자 서브쿼리)` 같은 꼴).
  - `requestPasswordReset`: 계정이 멈춰 있으면 계정 없음과 같은 길로 `"ok"`.
  - `deleteMcpKey`: 처음에 UUID 모양 확인(`projects.ts` 의 `assertUuid` 를 export 해 쓴다).
  - `createMcpKey`: 트랜잭션 처음에 `select id from users where id = $userId for update`.
- [ ] **Step 4:** 두 통합 시험 + 기존 `tests/integration/auth.test.ts`·`auth-hardening.test.ts`·`mcp-route.test.ts` PASS, tsc 통과.
- [ ] **Step 5:** 커밋 `feat(auth): 멈춘 계정의 로그인·세션·MCP 를 막고 마지막 로그인을 남긴다`

---

### Task 3: 비밀번호 링크(재설정·초대) 함께 쓰기

**Files:**
- Modify: `src/server/auth/rules.ts`, `src/server/auth/reset.ts`, `src/app/(auth)/reset/[token]/page.tsx`, `src/app/(auth)/reset/[token]/ResetPasswordForm.tsx`
- Test: `tests/integration/password-links.test.ts`, `tests/unit/ResetPasswordForm.test.tsx`(있으면 덧붙이고 없으면 만든다)

**Interfaces:**
- Consumes: `PasswordLinkPurpose`(Task 1).
- Produces:
  - `INVITE_TTL_HOURS = 72` (rules.ts)
  - `export type MailOutcome = "sent" | "no_mail_server" | "failed"`
  - `issuePasswordLink(userId: string, email: string, purpose: PasswordLinkPurpose, defer?: Defer): Promise<MailOutcome>` — 토큰을 만들고(유효 시간은 purpose 로) 메일을 보낸다. `defer` 가 있으면 발송은 뒤로 미루고 `"sent"` 를 돌려준다(SMTP 가 없으면 미루지 않고 바로 `"no_mail_server"`). 메일 서버가 없을 때 개발·`RESET_LINK_LOG` 이면 지금처럼 `console.info("[reset-link]", link)` 후 `"no_mail_server"`.
  - `getPasswordLink(token: string): Promise<{ purpose: PasswordLinkPurpose } | null>` — 쓸 수 있는 링크면 purpose. `isResetTokenUsable` 은 이것을 감싼 채 남긴다(기존 시험).
  - 초대 메일: 제목 `"InfraSketch 계정이 만들어졌어요"`, 본문에 아이디와 "아래 링크에서 비밀번호를 정해 주세요. 링크는 72시간 동안 쓸 수 있어요." 재설정 메일은 지금 문구 그대로.

- [ ] **Step 1: 실패하는 시험**

```ts
test("초대 링크는 72시간, 재설정 링크는 1시간 유효", async () => {
  // issuePasswordLink(id, email, "invite") 뒤 expires_at - now ≈ 72h, "reset" ≈ 1h (±1분)
});
test("getPasswordLink 는 purpose 를 돌려주고, 쓴 링크·만료 링크·계정을 지운 뒤의 링크는 null", async () => {});
test("초대 링크로 비밀번호를 정하면 로그인된다(한 번만)", async () => {
  // passwordHash null 계정 → resetPassword(token, "password1") ok → attemptLogin ok → 같은 토큰 재사용 실패
});
test("SMTP 가 없으면 no_mail_server 이고 링크는 [reset-link] 로그에만", async () => {});
```

jsdom: `ResetPasswordForm` 에 `purpose="invite"` 를 주면 제목이 「비밀번호 정하기」, `"reset"` 이면 지금 제목.

- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** `requestPasswordReset` 이 `issuePasswordLink(…, "reset", defer)` 를 쓰게 바꾼다(계정 유무를 응답 시간으로 드러내지 않는 지금 동작 유지). 페이지는 `getPasswordLink` 로 purpose 를 얻어 폼에 넘긴다(없으면 지금의 만료 화면).
- [ ] **Step 4:** 새 시험 + `auth-hardening.test.ts` PASS, tsc.
- [ ] **Step 5:** 커밋 `feat(auth): 재설정과 초대가 같은 비밀번호 링크를 쓴다`

---

### Task 4: 관리자 서버 모듈과 첫 관리자 명령

**Files:**
- Create: `src/server/admin/users.ts`, `scripts/admin-grant.ts`
- Modify: `src/server/auth/rateLimit.ts` (한도·키 추가), `package.json` (script)
- Test: `tests/integration/admin.test.ts`

**Interfaces:**
- Consumes: Task 1 표, Task 3 `issuePasswordLink`·`MailOutcome`, `signup.ts` 의 이름·주소 규칙(`checkUsername`·`checkEmail`·`normalize*`·`MESSAGES.usernameTaken`·`emailTaken`).
- Produces (모두 `src/server/admin/users.ts`):
  - `type AdminActor = { id: string | null; name: string }` — 명령은 `{ id: null, name: "명령" }`
  - `requireAdmin(userId: string): Promise<AdminActor & { id: string }>` — `is_admin && suspended_at is null` 아니면 `NotFoundError`
  - `type AdminUserRow = { id; username; email; createdAt: Date; lastLoginAt: Date | null; isAdmin: boolean; suspended: boolean; locked: boolean; hasPassword: boolean; projects: number; diagrams: number; aiTurns90d: number }`
  - `listUsers(query?: string): Promise<{ rows: AdminUserRow[]; total: number }>` — 가입일 최신순, 아이디·이메일 부분 일치(대소문자 무시), 최대 200줄, `total` 은 거르기 뒤 전체 수. `locked` 는 보이는 사용자들의 `login:user:<아이디>` 실패 기록을 한 번에 세어 `LIMITS.loginUser` 이상.
  - `setSuspended(actor: AdminActor, targetId: string, suspended: boolean): Promise<void>` — 멈추면 `session_version + 1`
  - `setAdmin(actor: AdminActor, targetId: string, isAdmin: boolean): Promise<void>`
  - `unlockUser(actor, targetId): Promise<void>` — `clearAttempts(attemptKey.loginUser(username))`
  - `sendPasswordMail(actor, targetId, defer?): Promise<MailOutcome>` — 비밀번호 없으면 invite(`send_invite`), 있으면 reset(`send_reset`); 한도 `LIMITS.adminMail` 넘으면 `ValidationError(MESSAGES.tooManyAttempts)`
  - `createAccount(actor, input: { username: string; email: string }, defer?): Promise<{ userId: string; mail: MailOutcome }>` — 검사 실패는 `ValidationError`(가입과 같은 문구), 비밀번호 null 로 만들고 초대 링크
  - `deleteInvitedAccount(actor, targetId): Promise<void>` — `password_hash is null` 을 DELETE 조건에, 0줄이면 `ValidationError("이미 비밀번호를 정한 계정이라 지울 수 없어요")`
  - `type AdminActionRow = { at: Date; adminName: string; targetName: string; action: AdminActionKind }`; `listAdminActions(limit = 50): Promise<AdminActionRow[]>`
  - `grantAdminByUsername(username: string): Promise<{ unsuspended: boolean }>` — 정규화한 아이디, 없으면 `NotFoundError`, 멈춤도 푼다
  - 문구: `ADMIN_MESSAGES = { self: "자기 계정은 멈추거나 관리자에서 뺄 수 없어요", lastAdmin: "활성 관리자가 한 명은 있어야 해요", hasPassword: "이미 비밀번호를 정한 계정이라 지울 수 없어요" }`
  - rateLimit: `LIMITS.adminMail = { max: 5, windowMs: 60 분 }`, `LIMITS.emailChange = { max: 3, windowMs: 60 분 }`, `attemptKey.adminMail(userId) = "admin:mail:<id>"`, `attemptKey.emailChange(userId) = "email:user:<id>"`.
  - 모든 바꾸는 함수는 같은 트랜잭션에서 `admin_actions` 한 줄을 넣는다(대상 이름 스냅숏). 관리자를 빼거나 멈추는 일은 트랜잭션 안에서 활성 관리자 행을 `for update` 로 잠근 뒤 센다.

- [ ] **Step 1: 실패하는 시험** — `admin.test.ts` (이름만 적고, 단언은 괄호 안)

```ts
test("관리자가 아니거나 멈춘 관리자는 requireAdmin 에서 NotFoundError");
test("listUsers: 숫자(프로젝트·구성도·90일 AI 차례)·배지(관리자·멈춤·잠김·비밀번호 없음)·최신순·거르기·200줄");
test("멈추면 세션 번호가 오르고 기록이 남는다, 풀면 unsuspend 기록");
test("자기 자신은 멈추거나 관리자에서 뺄 수 없다(ADMIN_MESSAGES.self)");
test("마지막 활성 관리자는 해제·멈춤 거절(lastAdmin)");
test("관리자 둘이 서로를 동시에 해제해도 한 명은 남는다");   // Promise.allSettled, 남은 활성 관리자 ≥ 1
test("잠김 풀기는 아이디 실패 기록만 지운다(IP 기록은 남음)");
test("sendPasswordMail: 비밀번호 없으면 invite·있으면 reset, 6번째는 tooManyAttempts, 본인 reset:email 한도와 따로");
test("createAccount: ' Jae ' → jae, 비밀번호 없음, 초대 링크 72시간, 중복 아이디·주소는 가입과 같은 문구");
test("deleteInvitedAccount: 비밀번호 없는 계정만 지우고 초대 링크도 사라진다, 비밀번호를 정한 계정은 hasPassword");
test("listAdminActions: 최근 50개, 최신순, 관리자가 지워져도 이름이 남는다");
test("grantAdminByUsername: 관리자로 만들고 멈춤도 풀며 기록은 '명령', 없는 아이디는 NotFoundError");
```

- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현. `scripts/admin-grant.ts` 는 `process.argv[2]` 아이디로 `grantAdminByUsername` 을 부르고 결과를 한 줄 찍은 뒤 DB 연결을 닫는다(기존 `scripts/backfill-message-commands.ts` 의 시작·종료 꼴을 따른다). `--env-file` 에 기대지 않는다. `package.json` 에 `"admin:grant": "tsx --env-file=.env scripts/admin-grant.ts"`.
- [ ] **Step 4:** `admin.test.ts` PASS, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(admin): 관리자 서버 기능과 첫 관리자 명령`

---

### Task 5: 내 계정 서버 기능

**Files:**
- Create: `src/server/auth/account.ts`
- Modify: `src/server/auth/rules.ts`
- Test: `tests/integration/account.test.ts`

**Interfaces:**
- Consumes: Task 1(`emailChangeTokens`), Task 2(`attemptLogin` 의 한도 꼴), Task 3(`MailOutcome`, 메일 보내기), Task 4(`LIMITS.emailChange`, `attemptKey.emailChange`, 활성 관리자 세기 — `countActiveAdmins(tx)` 를 users.ts 에서 export 해 함께 쓴다).
- Produces (`src/server/auth/account.ts`):
  - `EMAIL_CHANGE_TTL_HOURS = 24` (rules.ts)
  - `type AccountError = { ok: false; field: "current" | "password" | "email" | "confirm" | "form"; message: string }`
  - `changePassword(userId, current: string, next: string): Promise<{ ok: true; username: string } | AccountError>` — 지금 비밀번호 확인은 `LIMITS.loginUser` 를 함께 센다; 비밀번호 없는 계정은 `form: "메일의 링크로 비밀번호를 먼저 정해 주세요"`; 성공이면 해시 갱신 + `session_version + 1`. MCP 키는 그대로.
  - `requestEmailChange(userId, newEmail: string, password: string, defer?): Promise<{ ok: true; mail: MailOutcome } | AccountError>` — 형식·지금과 같은 주소(`"지금 쓰는 이메일이에요"`)·중복(`MESSAGES.emailTaken` 과 같은 이유 없는 문구 `"쓸 수 없는 주소예요"`)·한도; 이전 확인 링크는 used; 새 주소로 링크 `${APP_URL}/verify-email/<token>`
  - `confirmEmailChange(token: string): Promise<"ok" | "invalid" | "taken">` — 조건부 UPDATE 로 한 번 쓰기, 그 순간 중복이면 `"taken"`(23505 도), 성공 뒤 옛 주소로 "이메일이 바뀌었어요" 알림(실패는 삼킨다)
  - `deleteAccount(userId, typedUsername: string, password: string): Promise<{ ok: true } | AccountError>` — 정규화한 아이디가 일치해야(`confirm: "아이디가 맞지 않아요"`), 비밀번호 확인, 마지막 활성 관리자면 `form: "다른 관리자를 먼저 지정해 주세요"`, 계정 한 줄 DELETE.

- [ ] **Step 1: 실패하는 시험** (이름과 단언)

```ts
test("changePassword: 틀린 지금 비밀번호는 current, 맞으면 세션 번호 +1·새 비밀번호로 로그인·MCP 키 그대로");
test("changePassword: 지금 비밀번호 확인도 아이디 실패 한도를 센다");
test("requestEmailChange: 새 주소로 링크(24시간), 이전 링크는 못 씀, 1시간 4번째는 tooManyAttempts");
test("confirmEmailChange: 한 번만 ok, 만료·쓴 링크는 invalid, 그사이 남이 그 주소로 가입했으면 taken");
test("confirmEmailChange 는 링크 주인 계정만 바꾼다(다른 계정 무관)");
test("deleteAccount: ' JAE ' 입력도 일치로 본다, 지운 뒤 projects·diagrams·mcp_keys·guide_runs·turn_logs 에 그 계정 행 0");
test("deleteAccount: 마지막 활성 관리자는 거절");
```

- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** PASS, tsc.
- [ ] **Step 5:** 커밋 `feat(account): 비밀번호·이메일 바꾸기와 탈퇴 서버 기능`

---

### Task 6: 내 계정 화면과 이메일 확인 화면

**Files:**
- Create: `src/app/(app)/account/page.tsx`, `src/app/(app)/account/actions.ts`, `src/ui/account/AccountPage.tsx`(+ `.module.css`), `src/app/(auth)/verify-email/[token]/page.tsx`
- Modify: `src/middleware-paths.ts` (공개 경로 `/^\/verify-email\/[^/]+$/`), `src/ui/Sidebar.tsx` (계정 메뉴에 「내 계정」 `/account`, 「MCP 연결」 옆), 로그인 화면 알림(`?notice=deleted` → "탈퇴했어요. 그동안 써 주셔서 고마워요", `?notice=email` → "이메일이 바뀌었어요")
- Test: `tests/unit/middleware-paths.test.ts`(덧붙임), `tests/unit/AccountPage.test.tsx`

**Interfaces:**
- Consumes: Task 5 함수, `FormState` 꼴(`src/server/auth/actions.ts`).
- Produces: 서버 액션 `changePasswordAction`, `requestEmailChangeAction`, `deleteAccountAction`(각 `(prev: FormState, data: FormData) => Promise<FormState>`).
  - `changePasswordAction`: 성공이면 `signIn("credentials", { username, password: next, redirect: false })` 로 지금 화면 토큰을 다시 받고 `{ done: true }`.
  - `deleteAccountAction`: 성공이면 `signOut({ redirectTo: "/login?notice=deleted" })`.
  - verify-email 페이지: 열 때 `confirmEmailChange(token)` — ok 면 로그인 상태에 따라 "/login?notice=email" 또는 "/account" 로 보내고 알림, invalid·taken 은 그 자리 안내 화면(로그인 화면 틀). 로그인 여부와 상관없이 링크 주인만 바뀐다.

- [ ] **Step 1: 실패하는 시험** — `middleware-paths.test.ts`: `/verify-email/abc` 공개, `/verify-email` 과 `/verify-email/a/b` 비공개. `AccountPage.test.tsx`: 세 절(비밀번호·이메일·탈퇴)이 보이고, 탈퇴 단추는 아이디를 정확히 입력하기 전 비활성, 비밀번호 없는 계정(`hasPassword=false`)이면 비밀번호 절 대신 안내 문구.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** 구현(폼은 로그인·재설정 폼의 `useActionState` 꼴과 `FormAlert` 를 따른다).
- [ ] **Step 4:** 단위 PASS, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(account): 내 계정 화면과 이메일 확인 화면`

---

### Task 7: 관리자 화면

**Files:**
- Create: `src/app/(app)/admin/page.tsx`, `src/app/(app)/admin/actions.ts`, `src/ui/admin/AdminPage.tsx`(+ `.module.css`)
- Modify: `src/app/(app)/layout.tsx` (`isAdmin` 조회해 Sidebar 로), `src/ui/Sidebar.tsx` (prop `isAdmin: boolean`, 「고급 설정」 묶음과 접힌 레일 계정 팝오버 맨 아래 「관리자」 `/admin`)
- Test: `tests/unit/AdminPage.test.tsx`, `tests/unit/Sidebar*.test.tsx`(기존 사이드바 시험에 덧붙임)

**Interfaces:**
- Consumes: Task 4 전부.
- Produces: 서버 액션(모두 `ActionResult` 꼴 — `{ ok: true } & T | { ok: false; error }`; 처음에 `requireAdmin`, `NotFoundError` 는 `notFound()`, `ValidationError` 는 `{ ok:false }`): `listUsersAction(query)`, `setSuspendedAction(id, suspended)`, `setAdminAction(id, isAdmin)`, `unlockUserAction(id)`, `sendPasswordMailAction(id)`, `createAccountAction(username, email)`, `deleteInvitedAction(id)`, `listAdminActionsAction()`. 메일은 `after()` 로 미룬다. `MailOutcome` 이 `no_mail_server` 면 화면에 "메일 서버가 없어 보내지 못했어요".
  - 페이지: `requireAdmin` 실패 → `notFound()`. 사용자 표(설계서 칸), 거르기 칸, 200명 넘으면 "앞 200명만 보여요. 아이디나 이메일로 걸러 주세요", 줄 메뉴(상태에 맞는 항목만 — 잠김 풀기는 잠겼을 때만, 비밀번호 없으면 「초대 메일 다시 보내기」·「지우기」, 아니면 「재설정 메일 보내기」), 멈추기·관리자 해제·지우기 확인 창, 「계정 만들기」 폼, 「최근 관리 기록」.

- [ ] **Step 1: 실패하는 시험** — `AdminPage.test.tsx`: 줄 상태별 메뉴 항목(잠김이면 「잠김 풀기」 있음, 비밀번호 없으면 「초대 메일 다시 보내기」·「지우기」 있고 「재설정 메일 보내기」 없음, 자기 줄에는 「멈추기」·「관리자 해제」 없음), 200 넘는 total 안내, `{ok:false,error}` 를 받으면 그 문구 표시. 사이드바: `isAdmin` 일 때만 「관리자」 링크.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** 구현.
- [ ] **Step 4:** 단위 PASS, tsc, eslint.
- [ ] **Step 5:** 커밋 `feat(admin): 관리자 화면`

---

### Task 8: E2E 와 문서

**Files:**
- Create: `tests/e2e/admin-account.spec.ts`
- Modify: `docs/deploy.md` (첫 배포 뒤: `docker compose run --rm tools npx tsx scripts/admin-grant.ts <아이디>`), `README.md` (명령 목록에 `admin:grant`)

**Interfaces:**
- Consumes: 앞 Task 전부. E2E 의 관리자 지정은 `postgres(E2E_DB_URL)` 로 `UPDATE users SET is_admin = true` (auth-security.spec.ts 꼴).

- [ ] **Step 1: 시험 작성**
  - 관리자: 가입 → DB 로 관리자 지정 → 새로고침 → 사이드바 「관리자」 → 계정 만들기(아이디·이메일) → 표에 「비밀번호 없음」 배지 → 다른 가입 사용자 「멈추기」(확인) → 그 사용자로 로그인하면 `MESSAGES.accountSuspended` 문구.
  - 일반 사용자 `/admin` → 404 화면.
  - 내 계정: 비밀번호 바꾸기 → 같은 화면에 머묾(로그인 화면으로 안 감) → 로그아웃 뒤 새 비밀번호로 로그인.
- [ ] **Step 2:** `npx playwright test tests/e2e/admin-account.spec.ts` PASS. 이어 `auth-security.spec.ts`·`mcp.spec.ts` 도 PASS.
- [ ] **Step 3:** 문서 고침.
- [ ] **Step 4:** 전체 `npm test`, `npm run test:int`, `npx tsc --noEmit`, `npm run lint`.
- [ ] **Step 5:** 커밋 `test(e2e): 관리자·내 계정 흐름, docs: 첫 관리자 명령`
