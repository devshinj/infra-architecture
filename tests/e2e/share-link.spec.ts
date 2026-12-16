import { expect, test, type Browser, type Page } from "@playwright/test";

import { SHARE_MESSAGES } from "../../src/domain/share";

const uid = () => Math.random().toString(36).slice(2, 8);
const PASSWORD = "password1";
// "IDC WEB-WAS-DB 이중화" 샘플(src/domain/samples/idc-3tier.ts)의 노드 수.
const IDC_NODES = 12;

async function signup(page: Page, prefix: string): Promise<string> {
  const name = `${prefix}${uid()}`;
  await page.goto("/signup");
  await page.getByLabel("아이디").fill(name);
  await page.getByLabel("이메일").fill(`${name}@b.co`);
  await page.getByLabel("비밀번호").fill(PASSWORD);
  await page.getByRole("button", { name: "가입하기" }).click();
  return name;
}

async function newContextPage(browser: Browser) {
  const ctx = await browser.newContext();
  return { ctx, page: await ctx.newPage() };
}

test("공유 링크: 만들기 → 다른 사람이 가입해 받기 → 멈추면 쓸 수 없다", async ({ browser, request }) => {
  // A: 가입, 프로젝트, 샘플.
  const a = await newContextPage(browser);
  const aName = await signup(a.page, "sha");
  await expect(a.page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
  await a.page.getByRole("button", { name: "새 프로젝트" }).click();
  await a.page.getByRole("dialog").getByLabel("이름").fill("보낼 곳");
  await a.page.getByRole("dialog").getByRole("button", { name: "만들기" }).click();
  await a.page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/);
  await a.page.getByRole("button", { name: "샘플 불러오기" }).click();
  await a.page.getByRole("menuitem", { name: /IDC WEB-WAS-DB/ }).click();
  await expect(a.page.locator(".react-flow__node-infra")).toHaveCount(IDC_NODES, { timeout: 30_000 });

  // 사이드바 줄 ⋯ → 공유 링크 → 새 링크 만들기.
  const current = a.page.locator('nav button[aria-current="page"]').first();
  await current.hover();
  await current.locator("xpath=..").getByRole("button", { name: /메뉴$/ }).click();
  await a.page.getByRole("menuitem", { name: "공유 링크" }).click();
  const dialog = a.page.getByRole("dialog", { name: "공유 링크" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "새 링크 만들기" }).click();
  const urlEl = dialog.getByTestId("share-url");
  await expect(urlEl).toHaveCount(1);
  const url = ((await urlEl.textContent()) ?? "").trim();
  expect(url).toMatch(/\/share\/[A-Za-z0-9_-]{43}$/);
  const token = url.slice(url.lastIndexOf("/") + 1);
  const path = `/share/${token}`;
  await expect(dialog.getByText(/\d+\/\d+까지 · 아직 받은 사람이 없어요/)).toBeVisible();

  // 로그인 전 요청: 로그인 화면으로 가며 next 를 달고, API 는 여전히 401 JSON.
  const redirected = await request.get(path);
  expect(new URL(redirected.url()).pathname).toBe("/login");
  expect(redirected.url()).toContain(`next=${encodeURIComponent(path)}`);
  const api = await request.get("/api/diagrams/00000000-0000-4000-8000-000000000000/head", { maxRedirects: 0 });
  expect(api.status()).toBe(401);
  expect(api.headers()["content-type"]).toContain("application/json");

  await dialog.getByRole("button", { name: "닫기" }).click();
  await a.page.getByRole("button", { name: "로그아웃" }).click();
  await expect(a.page).toHaveURL(/\/login/);

  // B: 새 컨텍스트가 링크를 연다 → 로그인 화면(next) → 회원가입 → 링크로 돌아온다.
  const b = await newContextPage(browser);
  await b.page.goto(path);
  await expect(b.page).toHaveURL(/\/login/);
  expect(b.page.url()).toContain(`next=${encodeURIComponent(path)}`);
  await b.page.getByRole("link", { name: "회원가입" }).click();
  await expect(b.page).toHaveURL(/\/signup/);
  const bName = `shb${uid()}`;
  await b.page.getByLabel("아이디").fill(bName);
  await b.page.getByLabel("이메일").fill(`${bName}@b.co`);
  await b.page.getByLabel("비밀번호").fill(PASSWORD);
  await b.page.getByRole("button", { name: "가입하기" }).click();
  await b.page.waitForURL((u) => u.pathname === path);
  await expect(b.page.getByText(`노드 ${IDC_NODES} ·`)).toBeVisible();
  await expect(b.page.getByText("까지 받을 수 있어요")).toBeVisible();

  // 받기: 한 번만 눌러도 한 개만 생긴다(받는 중에는 단추가 잠긴다).
  const receive = b.page.getByRole("button", { name: "받기", exact: true });
  await receive.click();
  await b.page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/);
  await expect(b.page.locator(".react-flow__node-infra")).toHaveCount(IDC_NODES, { timeout: 30_000 });
  const received = b.page.getByRole("navigation", { name: "프로젝트" }).first();
  await expect(received.getByRole("button", { name: /^받은 구성도\s*,\s*다이어그램 1개$/ })).toBeVisible();
  await expect(b.page.getByRole("button", { name: /^받은 구성도\s*,\s*다이어그램 \d+개$/ })).toHaveCount(1);
  await expect(b.page.getByRole("button", { name: /^받은 구성도\s*,\s*다이어그램 2개$/ })).toHaveCount(0);

  // A: 공유 링크 목록에 「1명이 받았어요」, 멈추기.
  await a.page.goto("/login");
  await a.page.getByLabel("아이디").fill(aName);
  await a.page.getByLabel("비밀번호").fill(PASSWORD);
  await a.page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(a.page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
  await a.page.getByRole("button", { name: /^구성도\s*,/ }).first().click();
  await a.page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/);
  const cur2 = a.page.locator('nav button[aria-current="page"]').first();
  await cur2.hover();
  await cur2.locator("xpath=..").getByRole("button", { name: /메뉴$/ }).click();
  await a.page.getByRole("menuitem", { name: "공유 링크" }).click();
  const dialog2 = a.page.getByRole("dialog", { name: "공유 링크" });
  await expect(dialog2.getByText(/1명이 받았어요/)).toBeVisible();
  await dialog2.getByRole("button", { name: "멈추기" }).click();
  await expect(dialog2.getByTestId("share-url")).toHaveCount(0);
  await expect(dialog2.getByText("아직 만든 링크가 없어요")).toBeVisible();

  // C: 가입한 다른 사람이 같은 링크를 열면 쓸 수 없다는 문구.
  const c = await newContextPage(browser);
  await signup(c.page, "shc");
  await expect(c.page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
  await c.page.goto(path);
  await expect(c.page.getByText(SHARE_MESSAGES.unusable)).toBeVisible();
  await expect(c.page.getByRole("button", { name: "받기", exact: true })).toHaveCount(0);

  await a.ctx.close();
  await b.ctx.close();
  await c.ctx.close();
});
