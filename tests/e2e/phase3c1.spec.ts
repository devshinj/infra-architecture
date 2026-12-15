import { expect, test, type Page } from "@playwright/test";

import { S1_NODE_COUNT } from "./fake-llm";

const uid = () => Math.random().toString(36).slice(2, 8);
const PLACEHOLDER = "만들고 싶은 서비스나 바꾸고 싶은 점을 말해 주세요. 노드를 오른쪽 클릭하면 참조를 붙일 수 있어요.";
const SEED_DEFINITION = /Redis\(Remote Dictionary Server\)는 데이터를 디스크가 아닌 메모리에 저장해/;

async function setup(page: Page) {
  const name = `ex${uid()}`;
  await page.goto("/signup");
  await page.getByLabel("아이디").fill(name);
  await page.getByLabel("이메일").fill(`${name}@b.co`);
  await page.getByLabel("비밀번호").fill("password1");
  await page.getByRole("button", { name: "가입하기" }).click();
  await page.getByRole("button", { name: "새 프로젝트" }).click();
  await page.getByRole("dialog").getByLabel("이름").fill("설명 테스트");
  await page.getByRole("dialog").getByRole("button", { name: "만들기" }).click();
  await page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/);
  await page.getByRole("tab", { name: "대화" }).click();
}

const nodes = (page: Page) => page.locator(".react-flow__node-infra");
const redis = (page: Page) => nodes(page).filter({ has: page.getByTitle("Redis Cluster") });

async function selectRedis(page: Page) {
  // 1280×720 에서는 화면 맞춤이 노드 이름을 읽을 수 있는 줌(10px)에서 멈추고 위쪽부터 보여 줘, 맨 아랫줄 Redis 는
  // 창 아래로 나간다. 사용자처럼 전체 보기로 구성도 전체를 띄운 뒤 누른다.
  await page.getByRole("button", { name: "전체 보기" }).click();
  await redis(page).click();
  await expect(page.getByRole("tab", { name: "설명" })).toHaveAttribute("aria-selected", "true");
  // 정의·왜 이렇게 짰나요는 「자세히」 접힘 절 안에 있다(펼친 상태는 기억된다). 접혀 있으면 편다.
  const details = page.locator("details", { has: page.locator("summary", { hasText: "자세히" }) });
  await expect(details).toBeVisible({ timeout: 30_000 });
  if (!(await details.evaluate((d) => (d as HTMLDetailsElement).open))) await details.locator("summary").click();
  await expect(details).toHaveJSProperty("open", true);
}

test("explanations and glossary", async ({ page }) => {
  await setup(page);
  await page.getByPlaceholder(PLACEHOLDER).fill("AWS 에 결제랑 카카오 로그인 붙는 쇼핑몰");
  await page.getByRole("button", { name: "보내기" }).click();
  await expect(nodes(page)).toHaveCount(S1_NODE_COUNT, { timeout: 30_000 });
  await expect(page.getByText(/^(?:\d+곳 바꿨어요|바꾼 곳이 없어요)/)).toBeVisible({ timeout: 30_000 });

  // 사전에 있는 노드: 시드 정의(기본 제공이라 검수 전이어도 AI 설명 배지 없음), 가짜 역할
  await selectRedis(page);
  const definition = page.locator("section").filter({ has: page.getByRole("heading", { name: "정의", exact: true }) });
  await expect(definition.getByText(SEED_DEFINITION)).toBeVisible({ timeout: 30_000 });
  await expect(definition.getByText("AI 설명")).toHaveCount(0);
  const role = page.locator("section").filter({ has: page.getByRole("heading", { name: "이 구성에서의 역할" }) });
  await expect(role.getByText("가짜 역할")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "왜 이렇게 짰나요" })).toBeVisible();

  // 다시 쓰기
  await page.getByRole("button", { name: "다시 쓰기" }).click();
  await page.getByPlaceholder("어떻게 고칠까요? (예: 더 쉽게)").fill("더 쉽게");
  await page.getByRole("button", { name: "다시 만들기" }).click();
  await expect(role.getByText("다시 쓴 역할")).toBeVisible({ timeout: 30_000 });

  // 연결선
  await page.locator('[data-edge-id="e-was1-cache"] .edge-hit').dispatchEvent("click");
  await expect(page.getByRole("heading", { name: "무엇이 오가나" })).toBeVisible();
  await expect(page.getByText("가짜 요청과 응답")).toBeVisible({ timeout: 30_000 });

  // 용어 사전에서 검수 완료(기본 제공 항목도 검수 버튼은 그대로)
  // 용어 사전은 사이드바 「고급 설정」 아래에 접혀 있다.
  await page.getByRole("button", { name: "고급 설정" }).click();
  await page.getByRole("link", { name: "용어 사전" }).click();
  await page.waitForURL(/\/glossary/);
  await page.getByLabel("용어 검색").fill("Redis");
  await page.getByRole("button", { name: /^Redis/ }).first().click();
  await page.getByRole("button", { name: "검수 완료" }).click();
  await expect(page.getByRole("button", { name: "검수 취소" })).toBeVisible();

  // 구성도로 돌아가 같은 노드: 여전히 AI 설명 배지 없음
  await page.goBack();
  await expect(nodes(page)).toHaveCount(S1_NODE_COUNT, { timeout: 30_000 });
  await selectRedis(page);
  await expect(definition.getByText(SEED_DEFINITION)).toBeVisible({ timeout: 30_000 });
  await expect(definition.getByText("AI 설명")).toHaveCount(0);
});

test("no page-level scroll", async ({ page }) => {
  await setup(page);
  const overflow = () => page.evaluate(() => ({ doc: document.scrollingElement!.scrollHeight - innerHeight, wide: document.scrollingElement!.scrollWidth - innerWidth }));
  const d = await overflow();
  expect(d.doc).toBeLessThanOrEqual(0);
  expect(d.wide).toBeLessThanOrEqual(0);
  // 구성도를 불러온 화면: 보기 팝오버를 연 채로, 구성 정보 카드를 펼친 채로도 문서가 넘치지 않는다.
  await page.getByPlaceholder(PLACEHOLDER).fill("AWS 에 결제랑 카카오 로그인 붙는 쇼핑몰");
  await page.getByRole("button", { name: "보내기" }).click();
  await expect(nodes(page)).toHaveCount(S1_NODE_COUNT, { timeout: 30_000 });
  await expect(page.getByText(/^(?:\d+곳 바꿨어요|바꾼 곳이 없어요)/)).toBeVisible({ timeout: 30_000 });
  expect((await overflow()).doc).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "보기", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "보기 옵션" })).toBeVisible();
  expect((await overflow()).doc).toBeLessThanOrEqual(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "구성 정보 펼치기" }).click();
  await expect(page.getByRole("button", { name: "구성 정보 접기" })).toBeVisible();
  expect((await overflow()).doc).toBeLessThanOrEqual(0);
  expect((await overflow()).wide).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "고급 설정" }).click();
  await page.getByRole("link", { name: "용어 사전" }).first().click();
  await page.waitForURL(/\/glossary/);
  const g =await overflow();
  expect(g.doc).toBeLessThanOrEqual(0);
  // 용어 목록은 끝까지 스크롤된다: 마지막 용어의 아래 끝이 화면 안에 들어온다.
  const last = page.getByRole("heading", { name: "용어 사전", level: 1 }).locator("xpath=..").locator("ul > li").last();
  await expect(last).toBeAttached();
  const bottom = await last.evaluate((li) => {
    let el: HTMLElement | null = li.parentElement;
    while (el && !(el.scrollHeight > el.clientHeight && getComputedStyle(el).overflowY === "auto")) el = el.parentElement;
    if (el) el.scrollTop = el.scrollHeight;
    return { li: li.getBoundingClientRect().bottom, view: innerHeight };
  });
  expect(bottom.li).toBeLessThanOrEqual(bottom.view);
});
