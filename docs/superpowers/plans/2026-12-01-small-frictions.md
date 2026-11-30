# 작은 불편 세 가지 (묶음 E1) 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 거절된 대화 글을 입력칸에 되돌리고 글자 수를 미리 알린다. AI 안내 띠는 서버가 살아나면 스스로 내리고, 실패한 설명을 다시 만든다. 빈 구성도의 첫 인사에 시작 길 넷을 둔다.

**Architecture:** 서버는 4000 한도를 상수로 바꾸는 것 말고는 그대로 둔다. 되돌리기는 `useChatTurn`이 거절 응답에서 내 말풍선을 지우고 `onRejected(text)`를 부르는 방식으로 한다. 작업공간이 그 글을 `MentionInput.restore`로 넘긴다. AI 상태 확인은 작업공간에서 `useLlmHealth` 훅으로 빼낸다. 이 훅이 내려감에서 살아남으로 바뀌는 순간에 `useExplanations.retryFailed`를 부른다. 시작 길은 `ChatPanel` 인사 안에 두고, 샘플 열기는 작업공간을 거쳐 캔버스의 `SamplePicker`에 요청 토큰으로 전한다.

**Tech Stack:** Next.js 15, React 19, vitest(node·jsdom·integration), Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-01-small-frictions-design.md`. 실행자는 이 계획과 설계를 함께 읽는다.

## Global Constraints

- 메시지 한도는 `MESSAGE_MAX = 4000`이다. 서버 검증과 화면이 같은 상수를 쓴다. 서버 문구 `메시지를 1~4000자로 입력해 주세요.`는 바꾸지 않는다.
- 글자 수 표시는 직렬화한 글(칩 토큰 + 글, `trim`)의 길이가 3,500자를 넘을 때 나온다. 형식은 `3,812 / 4,000`(`toLocaleString("ko-KR")`)이다.
- 한도를 넘었을 때의 문구: `4,000자까지 보낼 수 있어요. 긴 문서는 나눠서 보내 주세요.`
- 되돌리는 응답 상태 코드는 `400`·`401`·`404`·`409`뿐이다. 500, 스트림 도중 오류, 네트워크 끊김, 사용자 중단은 지금처럼 둔다.
- AI 상태를 다시 확인하는 간격은 `30_000`ms다. 띠가 떠 있을 때만 돈다.
- 시작 길 단추 문구: `운영 중인 시스템 정리하기` · `새로 설계하기` · `샘플 구성도 보기` · `학습 모드로 배우기`.
- 저장소 맨 위 `.env`는 열지도, 읽지도 않는다. `npm run db:migrate`는 돌리지 않는다(이번 묶음은 마이그레이션이 없다).
- 통합 테스트는 `DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/infrasketch_test npm run test:int -- <파일>`로 돌린다(5433 테스트 DB가 떠 있지 않다).
- 포트 3000의 개발 서버는 건드리지 않는다. 백그라운드 서버를 남기지 않는다.
- 코드 주석과 사용자 문구는 한국어로 쓴다. 지금 파일들의 말투를 따른다.

## Review Focus

1. **거절 뒤 바로 다시 보내기.** 되돌린 글을 그대로 보내면 같은 대상(기본 대화·같은 세션·같은 새 세션 초안)으로 가야 하고, 앞의 오류 줄은 남아 있어도 된다. 새 세션 초안은 지금처럼 `startNewDiagram`·`startNew`가 비우고 다시 시작한다. 테스트는 Task 3에 둔다.
2. **되돌릴 때 입력칸에 쓰던 글이 있는 경우.** 되돌린 글이 앞에, 쓰던 글이 줄바꿈 하나 뒤에 온다. 칩은 중복 없이 합친다. 테스트는 Task 2에 둔다.
3. **칩만 있는 글을 되돌리기.** `@[API 서버](node:n1)`만 보낸 글은 칩 하나로 돌아오고 글은 비어 있어야 한다. 테스트는 Task 2에 둔다.
4. **서버가 이유를 적어 거절한 설명(400).** AI가 살아났다고 해서 다시 보내면 안 된다. 테스트는 Task 5에 둔다.
5. **띠가 없을 때의 호출 수.** AI가 정상이면 30초 확인과 창 복귀 확인이 돌지 않아야 한다. 테스트는 Task 4에 둔다.

---

### Task 1: 메시지 한도 상수와 거절 응답이 글을 저장하지 않음

**Files:**
- Create: `src/domain/message.ts`
- Modify: `src/app/api/diagrams/[id]/chat/route.ts:27`, `src/app/api/diagrams/[id]/ask/route.ts:20`
- Test: `tests/integration/chat-route.test.ts`, `tests/integration/ask.test.ts`

**Interfaces:**
- Produces: `export const MESSAGE_MAX = 4000;` in `src/domain/message.ts`. Task 2가 화면에서 쓴다.

- [ ] **Step 1: 통합 테스트에 "거절은 메시지를 남기지 않는다"를 더한다**

`chat-route.test.ts`의 `"409 when a turn is already running"`에서, 두 번째 요청이 409를 받은 뒤 이 구성도의 `messages` 표에 `"둘"`이 없음을 확인한다. 4001자 400 응답 뒤에도 그 글이 없음을 확인한다.

```ts
import { messages } from "@/db/schema";
// 409 뒤
const texts = (await db.select().from(messages).where(eq(messages.diagramId, ids.diagramId))).map((m) => m.content);
expect(texts).not.toContain("둘");
```

`ask.test.ts`의 `"busy while a main turn holds the lock"`에도 같은 확인(질문 글이 `messages`에 없음)을 더한다. 표 열 이름(`content` 등)은 `src/db/schema.ts`의 `messages`를 따른다.

계정당 동시 차례 한도(`withUserTurnSlot`, `MAX_USER_TURNS = 2`)가 넘칠 때도 409인지 확인한다. 구성도 셋을 만들어 같은 사용자로 `gate`로 붙잡은 차례 둘을 띄우고, 세 번째 구성도에 보낸 요청이 `409`이고 그 글이 `messages`에 없음을 보는 테스트를 `chat-route.test.ts`에 더한다. 409가 아니면 멈추고 보고한다(설계가 되돌릴 목록을 바꿔야 한다).

- [ ] **Step 2: 돌려서 통과를 확인한다(서버는 이미 이렇게 동작해야 한다)**

Run: `DATABASE_URL_TEST=postgres://postgres:postgres@localhost:5432/infrasketch_test npm run test:int -- tests/integration/chat-route.test.ts tests/integration/ask.test.ts`
Expected: PASS. 실패하면 서버가 거절 전에 글을 저장한다는 뜻이므로 멈추고 보고한다.

- [ ] **Step 3: `MESSAGE_MAX`를 만들고 두 라우트의 `.max(4000)`을 `.max(MESSAGE_MAX)`로 바꾼다**

`BAD_BODY` 문구는 그대로 둔다.

- [ ] **Step 4: 같은 통합 테스트와 `npx tsc --noEmit`을 돌린다**

Expected: PASS, 타입 오류 0.

- [ ] **Step 5: Commit**

```bash
git add src/domain/message.ts "src/app/api/diagrams/[id]/chat/route.ts" "src/app/api/diagrams/[id]/ask/route.ts" tests/integration/chat-route.test.ts tests/integration/ask.test.ts
git commit -m "test(chat): 차례 전에 거절한 요청은 글을 저장하지 않음을 고정하고 메시지 한도를 상수로 둔다"
```

---

### Task 2: 입력칸 되돌리기와 글자 수 안내

**Files:**
- Modify: `src/ui/chat/MentionInput.tsx`, `src/ui/chat/chat.module.css`
- Test: `tests/unit/MentionInput.test.tsx`

**Interfaces:**
- Consumes: `MESSAGE_MAX` (Task 1).
- Produces:
  - `export function parseMentions(serialized: string): { chips: Mention[]; text: string }`: 앞쪽에 이어진 `@[라벨](node:id)` 토큰(사이 공백 포함)을 칩으로, 나머지를 글로 나눈다. 글 가운데의 토큰은 글로 둔다.
  - `MentionInputHandle.restore(serialized: string): void`: 되돌린 칩을 앞에 두고 지금 칩을 중복 없이 뒤에 둔다. 글은 `되돌린 글 + (지금 글이 있으면 "\n" + 지금 글)`이다. 포커스를 옮긴다. 보내지 않는다.
  - 한도 초과면 `onContentChange(false)`를 부르고 `submit()`은 아무것도 하지 않는다. Task 3·6은 이 동작에 기댄다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```tsx
test("parseMentions splits leading chips from the text", () => {
  expect(parseMentions("@[API 서버](node:n1) @[DB](node:n2) 를 늘려줘")).toEqual({
    chips: [{ id: "n1", label: "API 서버" }, { id: "n2", label: "DB" }],
    text: "를 늘려줘",
  });
  expect(parseMentions("@[API 서버](node:n1)")).toEqual({ chips: [{ id: "n1", label: "API 서버" }], text: "" });
  expect(parseMentions("앞 @[A](node:a) 뒤")).toEqual({ chips: [], text: "앞 @[A](node:a) 뒤" });
});

test("restore puts the sent text back before what was typed, chips merged without duplicates", async () => {
  const { ref, onSend, box } = setup();
  act(() => ref.current!.insertMention({ id: "n2", label: "DB" }));
  await userEvent.type(box, "새로 쓴 글");
  act(() => ref.current!.restore("@[API 서버](node:n1) @[DB](node:n2) 를 늘려줘"));
  expect(box).toHaveValue("를 늘려줘\n새로 쓴 글");
  expect(screen.getAllByRole("listitem").map((li) => li.textContent?.replace("×", ""))).toEqual(["API 서버", "DB"]);
  expect(box).toHaveFocus();
  expect(onSend).not.toHaveBeenCalled();
});

test("over 3,500 characters shows the count; over 4,000 blocks sending with the reason", () => {
  const onContentChange = vi.fn();
  const ref = createRef<MentionInputHandle>();
  const onSend = vi.fn();
  render(<MentionInput ref={ref} placeholder="입력" canSend onSend={onSend} onContentChange={onContentChange} />);
  const box = screen.getByRole("textbox");
  fireEvent.change(box, { target: { value: "가".repeat(3500) } });
  expect(screen.queryByText(/\/ 4,000/)).not.toBeInTheDocument();
  fireEvent.change(box, { target: { value: "가".repeat(3812) } });
  expect(screen.getByText("3,812 / 4,000")).toBeInTheDocument();
  fireEvent.change(box, { target: { value: "가".repeat(4001) } });
  expect(screen.getByText("4,000자까지 보낼 수 있어요. 긴 문서는 나눠서 보내 주세요.")).toBeInTheDocument();
  expect(box).toHaveAttribute("aria-invalid", "true");
  expect(onContentChange).toHaveBeenLastCalledWith(false);
  act(() => ref.current!.submit());
  expect(onSend).not.toHaveBeenCalled();
  expect(box).toHaveValue("가".repeat(4001)); // 잘라 내지 않는다
});
```

칩 토큰 길이도 센다: 칩 하나(`@[API 서버](node:n1)`, 19자)와 공백 하나를 더한 글이 4,000자를 넘으면 막힌다는 경우를 하나 더한다.

- [ ] **Step 2: 돌려서 실패를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/MentionInput.test.tsx`
Expected: FAIL(`parseMentions`·`restore` 없음, 글자 수 없음).

- [ ] **Step 3: 구현한다**

- 직렬화(`[...chips.map(mentionToken), text.trim()].filter(Boolean).join(" ")`)를 함수 하나로 빼서 `submit`과 글자 수가 함께 쓴다.
- 글자 수 줄은 textarea 아래에 둔다. 넘으면 문구로 바꾸고 `id`를 주어 textarea의 `aria-describedby`로 잇고, textarea에 `aria-invalid="true"`를 단다. 넘지 않으면 `aria-invalid`를 달지 않는다. 글자 수 줄에는 `aria-live="polite"`를 단다.
- 스타일은 `chat.module.css`에 지금 토큰(색·글자 크기 변수)으로 작게 둔다. 넘었을 때는 지금 오류 글 색을 쓴다.

- [ ] **Step 4: 돌려서 통과를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/MentionInput.test.tsx tests/unit/ChatPanel.test.tsx tests/unit/chatStyles.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/chat/MentionInput.tsx src/ui/chat/chat.module.css tests/unit/MentionInput.test.tsx
git commit -m "feat(chat): 입력칸에 글자 수를 미리 알리고, 보낸 글을 칩과 함께 되돌리는 restore 를 둔다"
```

---

### Task 3: 거절되면 말풍선을 지우고 입력칸에 되돌린다

**Files:**
- Modify: `src/ui/chat/useChatTurn.ts`, `src/ui/DiagramWorkspace.tsx`
- Test: `tests/unit/useChatTurn.test.tsx`, `tests/unit/DiagramWorkspace.test.tsx`

**Interfaces:**
- Consumes: `MentionInputHandle.restore` (Task 2).
- Produces: `UseChatTurnArgs.onRejected?(text: string): void`. 응답이 `400`·`401`·`404`·`409`이면 `busy`가 풀린 뒤(`finally`에서 `setBusy(false)` 다음) 보낸 글(`trimmed`)로 한 번 부른다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

`useChatTurn.test.tsx`의 `setup()`에 `onRejected = vi.fn()`을 넘기고 돌려준다. 지금의 `"non-OK response removes the card"`는 아래처럼 바꾼다.

```tsx
test("a refusal before the turn starts drops my bubble, keeps the error and hands the text back", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: "다른 응답을 처리하고 있어요." }), { status: 409 })));
  const h = setup();
  await act(() => h.result.current.send("  x  "));
  expect(h.result.current.lines.map((l) => [l.kind, l.text])).toEqual([["error", "다른 응답을 처리하고 있어요."]]);
  expect(h.onRejected).toHaveBeenCalledWith("x");
  expect(h.result.current.busy).toBe(false);
});

test.each([400, 401, 404])("%i also hands the text back", async (status) => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status })));
  const h = setup();
  await act(() => h.result.current.send("x"));
  expect(h.onRejected).toHaveBeenCalledWith("x");
  expect(h.result.current.lines.some((l) => l.kind === "user")).toBe(false);
});

test("500, a network error and a mid-stream error keep the bubble and do not hand back", async () => {
  // 500
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
  let h = setup();
  await act(() => h.result.current.send("x"));
  expect(h.onRejected).not.toHaveBeenCalled();
  expect(h.result.current.lines[0]).toMatchObject({ kind: "user", text: "x" });
  // 네트워크
  vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("failed"); }));
  h = setup();
  await act(() => h.result.current.send("x"));
  expect(h.onRejected).not.toHaveBeenCalled();
  // 스트림 안의 error 이벤트
  vi.stubGlobal("fetch", vi.fn(async () => streamOf([nd([{ t: "error", message: "실패" }])])));
  h = setup();
  await act(() => h.result.current.send("x"));
  expect(h.onRejected).not.toHaveBeenCalled();
});
```

`"409 shows the server message as an error line"`와 `"an existing diagram chat posts its sessionId; errors are counted"`의 줄 기대값에서 `user` 줄을 뺀다(세션 줄에서도 말풍선이 지워진다). 오류 수(`errors`)는 그대로 1이다.

`DiagramWorkspace.test.tsx`에는 `useChatTurn` 목이 받은 `onRejected`를 `hookState.turn`으로 꺼내 부르면, 대화 탭 입력칸(`getByRole("textbox")`)에 그 글이 들어감을 확인하는 테스트를 더한다. 목 타입에 `onRejected?(text: string): void`를 더한다. 질문 세션에서 거절된 경우(설명 패널에서 첫 질문)에도 대화 탭 입력칸으로 간다는 것을 `"a first question that failed ..."` 테스트 모양을 빌려 확인한다.

- [ ] **Step 2: 돌려서 실패를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/useChatTurn.test.tsx tests/unit/DiagramWorkspace.test.tsx`
Expected: FAIL.

- [ ] **Step 3: 구현한다**

- `useChatTurn`: 내 말풍선에 미리 정한 id를 주고, `!res.ok || !res.body` 갈래에서 상태 코드가 되돌릴 목록이면 그 줄을 `update`로 지운다. 기본 대화와 세션 줄 모두 같은 `update`를 쓴다. 되돌릴 글은 지역 변수에 두고 `finally`의 마지막에 `argsRef.current.onRejected?.(text)`를 부른다.
- `DiagramWorkspace`: `useChatTurn` 인자에 `onRejected: (t) => mentionRef.current?.restore(t)`를 넘긴다. 새 세션 초안은 건드리지 않는다. 다시 보내면 지금 코드(`startNewDiagram`·`startNew`)가 초안을 비우고 다시 시작한다.

- [ ] **Step 4: 돌려서 통과를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/useChatTurn.test.tsx tests/unit/DiagramWorkspace.test.tsx tests/unit/ChatPanel.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/chat/useChatTurn.ts src/ui/DiagramWorkspace.tsx tests/unit/useChatTurn.test.tsx tests/unit/DiagramWorkspace.test.tsx
git commit -m "feat(chat): 차례 전에 거절된 글은 말풍선을 지우고 입력칸에 되돌린다"
```

---

### Task 4: AI 상태를 띠가 떠 있는 동안 다시 확인한다

**Files:**
- Create: `src/ui/chat/useLlmHealth.ts`
- Modify: `src/ui/DiagramWorkspace.tsx:726-744`
- Test: `tests/unit/useLlmHealth.test.tsx`

**Interfaces:**
- Consumes: `LlmHealth` (`src/ui/chat/ChatPanel.tsx`).
- Produces: `export function useLlmHealth(signal: number, opts?: { intervalMs?: number; onRecovered?(): void }): LlmHealth | null`.
  - 처음 마운트할 때와 `signal`이 바뀔 때 `/api/llm/health`를 부른다(지금 작업공간 코드와 같다. 실패하면 `{ qwen: "down", clef: "down" }`).
  - `qwen !== "ok"`인 동안 `intervalMs`(기본 `30_000`)마다, 그리고 `document`의 `visibilitychange`(보일 때)와 `window`의 `focus`에서 다시 부른다. `qwen === "ok"`이면 타이머와 리스너를 두지 않는다.
  - 앞 결과의 `qwen`이 `"ok"`가 아니었다가 `"ok"`가 되면 `onRecovered`를 한 번 부른다(처음 받은 `"ok"`는 회복이 아니다).
  - 언마운트하면 진행 중인 결과를 버린다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```tsx
// vi.useFakeTimers({ shouldAdvanceTime: true }) 와 fetch 목. 응답 순서를 배열로 준다.
test("while down it rechecks every 30s and calls onRecovered once when it comes back", async () => { /* down → down → ok: 30초씩 두 번 넘기면 fetch 3번, onRecovered 1번, 결과 ok */ });
test("when ok there is no interval and no focus recheck", async () => { /* ok 뒤 90초 넘기고 focus 를 쏴도 fetch 1번 */ });
test("returning to the window rechecks while down", async () => { /* down 뒤 visibilitychange(visible) 한 번, focus 한 번 → fetch 3번 */ });
test("a new error signal rechecks; first ok is not a recovery", async () => { /* ok 로 시작해 signal 을 바꾸면 fetch 2번, onRecovered 0번 */ });
test("a failed fetch counts as down", async () => { /* fetch throw → { qwen: "down", clef: "down" } */ });
```

각 테스트의 기대값은 주석에 적은 횟수와 상태 그대로 쓴다.

- [ ] **Step 2: 돌려서 실패를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/useLlmHealth.test.tsx`
Expected: FAIL(모듈 없음).

- [ ] **Step 3: 훅을 만들고, 작업공간의 상태 확인 코드(726-744줄)를 `const health = useLlmHealth(errorLines)`로 바꾼다**

`onRecovered`는 Task 5가 잇는다.

- [ ] **Step 4: 돌려서 통과를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/useLlmHealth.test.tsx tests/unit/DiagramWorkspace.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/chat/useLlmHealth.ts src/ui/DiagramWorkspace.tsx tests/unit/useLlmHealth.test.tsx
git commit -m "feat(chat): AI 서버 안내 띠가 떠 있는 동안 30초마다·창으로 돌아올 때 다시 확인한다"
```

---

### Task 5: AI가 살아나면 실패한 설명을 다시 만든다

**Files:**
- Modify: `src/ui/explain/useExplanations.ts`, `src/ui/DiagramWorkspace.tsx`
- Test: `tests/unit/useExplanations.test.tsx`

**Interfaces:**
- Consumes: `useLlmHealth(..., { onRecovered })` (Task 4).
- Produces: `useExplanations(...)`가 돌려주는 객체에 `retryFailed(): void`(정체성 고정)를 더한다.
  - 오류로 남은 항목 가운데 서버가 400으로 이유를 적어 거절한 것(`Entry.rejected: true`를 새로 단다)은 그대로 둔다.
  - 다시 쓰기 요청 한 줄(`instruction`)이 있던 실패는 `retry`와 같게 요청으로 다시 넣는다.
  - 나머지는 항목만 지운다. 그러면 지금 큐 규칙(선택한 대상 → 서명이 바뀐 노드)대로 다시 잡힌다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

```tsx
test("retryFailed re-queues failed targets but leaves refusals alone", async () => {
  const s = mkState(["a", "b"]);
  const { posts, result } = setup({}, { state: s });
  await waitFor(() => expect(posts).toHaveLength(1));
  await answer(posts[0]!, { ok: false, message: FAIL });          // a: AI 실패
  await waitFor(() => expect(posts).toHaveLength(2));
  await answer(posts[1]!, ok(s, "node", "b", nodeEx("b")));      // b: 성공
  act(() => result.current.rewrite("node", "b", "더 쉽게"));
  await waitFor(() => expect(posts).toHaveLength(3));
  const locked = "학습 중에는 바꿀 수 없어요. 학습을 그만두면 바꿀 수 있어요.";
  await answer(posts[2]!, { error: locked }, 400);               // b 다시 쓰기: 이유 있는 거절
  await flush();
  expect(posts).toHaveLength(3);
  act(() => result.current.retryFailed());
  await waitFor(() => expect(posts).toHaveLength(4));
  expect(posts[3]!.body).toEqual({ targetKind: "node", targetId: "a" });
  await answer(posts[3]!, ok(s, "node", "a", nodeEx("a")));
  await flush();
  expect(posts).toHaveLength(4);                                 // 거절된 b 는 다시 보내지 않는다
  expect(result.current.get("node", "b")).toMatchObject({ status: "error", message: locked });
});

test("retryFailed re-sends a rewrite that failed on the AI side with its instruction", async () => { /* rewrite → { ok:false } → retryFailed → body 에 instruction "더 쉽게" */ });
```

- [ ] **Step 2: 돌려서 실패를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/useExplanations.test.tsx`
Expected: FAIL.

- [ ] **Step 3: 구현하고, 작업공간에서 `useLlmHealth(errorLines, { onRecovered: explanations.retryFailed })`로 잇는다**

`DiagramWorkspace.test.tsx`에는 health 목이 down → ok로 바뀌면 설명 요청이 다시 나간다는 것까지는 넣지 않는다(훅 둘의 단위 테스트가 맡는다). 이음은 타입 검사와 기존 작업공간 테스트로 확인한다.

- [ ] **Step 4: 돌려서 통과를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/useExplanations.test.tsx tests/unit/DiagramWorkspace.test.tsx tests/unit/Explanation.test.tsx` 그리고 `npx tsc --noEmit`
Expected: PASS, 타입 오류 0.

- [ ] **Step 5: Commit**

```bash
git add src/ui/explain/useExplanations.ts src/ui/DiagramWorkspace.tsx tests/unit/useExplanations.test.tsx
git commit -m "feat(explain): AI 서버가 살아나면 실패한 설명을 다시 만든다(이유 있는 거절은 두고)"
```

---

### Task 6: 대화 인사에 시작 길 넷

**Files:**
- Modify: `src/ui/chat/ChatPanel.tsx`, `src/ui/chat/chat.module.css`, `src/canvas/Canvas.tsx`, `src/ui/DiagramWorkspace.tsx`
- Test: `tests/unit/ChatPanel.test.tsx`, `tests/unit/Canvas.test.tsx`, `tests/unit/DiagramWorkspace.test.tsx`

**Interfaces:**
- Produces:
  - `ChatPanelProps.onShowSamples?(): void`. 없으면 `샘플 구성도 보기` 단추를 그리지 않는다.
  - `CanvasProps.samplesOpenRequest?: number`. 값이 바뀌면(0·undefined 제외) 빈 화면의 `SamplePicker`를 연다(`usePopover`의 `setOpen(true)`, 첫 항목에 포커스).
  - 작업공간의 `onShowSamples`: 좁은 화면이면 `setPanelShown(false)`로 캔버스를 먼저 보이고, 토큰을 1 올린다.

- [ ] **Step 1: 실패하는 테스트를 쓴다**

`ChatPanel.test.tsx`의 `"empty diagram shows greeting, guide and example chips"`를 아래로 바꾼다.

```tsx
const PATHS = ["운영 중인 시스템 정리하기", "새로 설계하기", "샘플 구성도 보기"];
const RUN_ITEMS = ["지금 있는 서버와 역할 (예: WEB 2대, WAS 3대, DB 이중화)", "망 구분 (인터넷망·업무망·DMZ)", "붙어 있는 외부·연계 시스템 (결제, 문자, 다른 기관)", "알고 있는 불편이나 장애 (예: 야간 배치 때 느려짐)"];
const RUN_EXAMPLES = ["사내 IDC에서 WEB 2대, WAS 3대, Oracle DB 이중화로 운영 중이에요", "인터넷망과 업무망이 나뉘어 있고 망연계로 파일을 넘겨요", "AWS에 EC2 4대와 RDS 하나로 돌고 있어요. 한 대만 멈춰도 서는 곳을 짚어 주세요"];

test("empty diagram greets with four starting paths, nothing expanded", () => {
  render(<ChatPanel {...base({ emptyDiagram: true, onShowSamples: vi.fn() })} />);
  const g = screen.getByRole("group", { name: "InfraSketch 메시지" });
  expect(within(g).getByText(GREETING)).toBeInTheDocument();
  for (const p of PATHS) expect(within(g).getByRole("button", { name: p })).toBeInTheDocument();
  expect(within(g).getByRole("link", { name: "학습 모드로 배우기" })).toHaveAttribute("href", "/learn");
  expect(within(g).getByRole("button", { name: "운영 중인 시스템 정리하기" })).toHaveAttribute("aria-expanded", "false");
  expect(within(g).queryByText("이렇게 말하면 더 정확해요")).not.toBeInTheDocument();
});

test("each path expands its own guide and examples; the other closes", async () => {
  render(<ChatPanel {...base({ emptyDiagram: true })} />);
  const g = screen.getByRole("group", { name: "InfraSketch 메시지" });
  await userEvent.click(within(g).getByRole("button", { name: "운영 중인 시스템 정리하기" }));
  for (const t of RUN_ITEMS) expect(within(g).getByText(t)).toBeInTheDocument();
  for (const e of RUN_EXAMPLES) expect(within(g).getByRole("button", { name: e })).toBeInTheDocument();
  await userEvent.click(within(g).getByRole("button", { name: "새로 설계하기" }));
  expect(within(g).getByRole("button", { name: "새로 설계하기" })).toHaveAttribute("aria-expanded", "true");
  expect(within(g).getByRole("button", { name: "운영 중인 시스템 정리하기" })).toHaveAttribute("aria-expanded", "false");
  for (const e of EXAMPLES) expect(within(g).getByRole("button", { name: e })).toBeInTheDocument();
  expect(within(g).queryByText(RUN_ITEMS[0]!)).not.toBeInTheDocument();
});

test("샘플 구성도 보기 calls onShowSamples; no handler, no button; blocked disables the buttons but not the learn link", async () => {
  const onShowSamples = vi.fn();
  const { rerender } = render(<ChatPanel {...base({ emptyDiagram: true, onShowSamples })} />);
  await userEvent.click(screen.getByRole("button", { name: "샘플 구성도 보기" }));
  expect(onShowSamples).toHaveBeenCalledTimes(1);
  rerender(<ChatPanel {...base({ emptyDiagram: true })} />);
  expect(screen.queryByRole("button", { name: "샘플 구성도 보기" })).not.toBeInTheDocument();
  rerender(<ChatPanel {...base({ emptyDiagram: true, onShowSamples, busy: true })} />);
  expect(screen.getByRole("button", { name: "운영 중인 시스템 정리하기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "새로 설계하기" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "샘플 구성도 보기" })).toBeDisabled();
  expect(screen.getByRole("link", { name: "학습 모드로 배우기" })).toBeInTheDocument();
});
```

인사 문구는 `안녕하세요, InfraSketch예요. 운영 중인 시스템이든 새로 만들 서비스든 말씀해 주시면 인프라 구성도를 바로 그려 드릴게요.`로 바꾸고 `GREETING` 상수를 맞춘다. `"chip fills the input without sending"`은 `새로 설계하기`를 먼저 누른 뒤 예시를 누르게 고친다.

`Canvas.test.tsx`의 샘플 테스트 옆에: `samplesOpenRequest`를 1에서 2로 바꿔 다시 그리면 목록이 열리고 첫 `menuitem`에 포커스가 간다.

`DiagramWorkspace.test.tsx`: Canvas 목이 받은 `samplesOpenRequest`를 기록하고, 대화 탭의 `샘플 구성도 보기`를 누르면 그 값이 올라간다. 좁은 화면 테스트 모양을 빌려, 좁은 화면에서는 `구성도` 아래 탭이 선택된다.

- [ ] **Step 2: 돌려서 실패를 확인한다**

Run: `npx vitest run --project jsdom tests/unit/ChatPanel.test.tsx tests/unit/Canvas.test.tsx tests/unit/DiagramWorkspace.test.tsx`
Expected: FAIL.

- [ ] **Step 3: 구현한다**

- 인사 안의 네 단추는 지금 예시 칩과 같은 결의 작은 단추로 둔다(`styles.result` 계열). 학습은 `next/link`의 `Link`. 펼친 쪽은 `aria-expanded`와 `aria-controls`로 펼친 영역에 잇는다.
- 지금 `GUIDE_ITEMS`·`EXAMPLES`는 `새로 설계하기` 쪽으로 두고, 유지보수 쪽 목록·예시는 위 테스트 문구 그대로 상수로 둔다.
- 펼침 상태는 `ChatPanel` 안의 `useState`로 둔다(인사가 사라지면 같이 사라진다).

- [ ] **Step 4: 돌려서 통과를 확인한다**

Run: `npm test` 그리고 `npx tsc --noEmit` 그리고 `npm run lint`
Expected: 단위 테스트 모두 PASS, 타입 오류 0, lint 오류 0.

- [ ] **Step 5: Commit**

```bash
git add src/ui/chat/ChatPanel.tsx src/ui/chat/chat.module.css src/canvas/Canvas.tsx src/ui/DiagramWorkspace.tsx tests/unit/ChatPanel.test.tsx tests/unit/Canvas.test.tsx tests/unit/DiagramWorkspace.test.tsx
git commit -m "feat(chat): 빈 구성도 인사에 운영 정리·새 설계·샘플·학습 네 갈래를 둔다"
```

---

### 마무리 (계획 밖, 합칠 때)

- E2E 가운데 첫 인사 문구·예시 칩을 찾는 것은 없다(2026-12-01 확인). 그래서 E2E는 고치지 않는다.
- 문서 사이트 `architecture.md`(대화 입력·AI 상태 확인·첫 화면)는 main에 합칠 때 docs worktree에서 고친다.
