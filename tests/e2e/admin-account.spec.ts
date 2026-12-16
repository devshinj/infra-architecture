import { expect, test, type Browser, type Page } from "@playwright/test";
import { createHash, randomBytes } from "node:crypto";

import postgres from "postgres";

import { E2E_DB_URL } from "./global-setup";

const uid = () => Math.random().toString(36).slice(2, 8);
const PASSWORD = "password1";

async function signupAndLand(page: Page, prefix: string): Promise<string> {
  const name = `${prefix}${uid()}`;
  await page.goto("/signup");
  await page.getByLabel("아이디").fill(name);
  await page.getByLabel("이메일").fill(`${name}@b.co`);
  await page.getByLabel("비밀번호").fill(PASSWORD);
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
  return name;
}

async function grantAdmin(username: string) {
  const sql = postgres(E2E_DB_URL, { max: 1, onnotice: () => {} });
  try {
    await sql`UPDATE users SET is_admin = true WHERE username = ${username}`;
  } finally {
    await sql.end();
  }
}

async function signupInNewContext(browser: Browser, prefix: string): Promise<string> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const name = await signupAndLand(page, prefix);
  await ctx.close();
  return name;
}

test("관리자: 계정을 만들고, 다른 사용자를 멈추면 그 사용자는 로그인이 막힌다", async ({ page, browser }) => {
  const target = await signupInNewContext(browser, "tgt");
  const admin = await signupAndLand(page, "adm");
  await grantAdmin(admin);
  await page.reload();

  // 「고급 설정」 묶음을 펼쳐 「관리자」 로 들어간다.
  await page.getByRole("button", { name: "고급 설정" }).click();
  await page.getByRole("link", { name: "관리자" }).first().click();
  await page.waitForURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "관리자", level: 1 })).toBeVisible();

  // 계정 만들기: 비밀번호 없이 만들어져 「비밀번호 없음」 배지가 붙는다.
  const invited = `inv${uid()}`;
  const create = page.getByRole("region", { name: "계정 만들기" });
  await create.getByLabel("아이디").fill(invited);
  await create.getByLabel("이메일").fill(`${invited}@b.co`);
  await create.getByRole("button", { name: "계정 만들기" }).click();
  const invitedRow = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: invited, exact: true }) });
  await expect(invitedRow).toBeVisible();
  await expect(invitedRow.getByText("비밀번호 없음")).toBeVisible();

  // 다른 가입 사용자 멈추기(확인 창을 거친다).
  await page.getByLabel("아이디나 이메일로 거르기").fill(target);
  await page.getByRole("button", { name: "거르기" }).click();
  const targetRow = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: target, exact: true }) });
  await expect(targetRow).toBeVisible();
  await targetRow.getByRole("button", { name: `${target} 메뉴` }).click();
  await page.getByRole("menuitem", { name: "멈추기" }).click();
  await page.getByRole("button", { name: "멈추기", exact: true }).click();
  await expect(targetRow.getByText("멈춤", { exact: true })).toBeVisible();

  // 멈춘 사용자로 로그인하면 멈춤 문구가 나온다.
  const ctx = await browser.newContext();
  const other = await ctx.newPage();
  await other.goto("/login");
  await other.getByLabel("아이디").fill(target);
  await other.getByLabel("비밀번호").fill(PASSWORD);
  await other.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(other.getByRole("alert").filter({ hasText: "이 계정은 멈춰 있어요. 관리자에게 문의해 주세요" })).toBeVisible();
  await ctx.close();
});

test("일반 사용자는 /admin 에서 404 화면을 보고 사이드바에 「관리자」 가 없다", async ({ page }) => {
  await signupAndLand(page, "usr");
  await page.getByRole("button", { name: "고급 설정" }).click();
  await expect(page.getByRole("link", { name: "망 지식" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "관리자" })).toHaveCount(0);

  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "찾는 화면이 없어요" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "사용자" })).toHaveCount(0);
});

test("내 계정: 비밀번호를 바꾸면 같은 화면에 머물고, 새 비밀번호로 다시 로그인한다", async ({ page }) => {
  const name = await signupAndLand(page, "acc");
  await page.getByRole("link", { name: "내 계정" }).first().click();
  await page.waitForURL(/\/account$/);

  const next = "newpassword2";
  await page.getByLabel("지금 비밀번호", { exact: true }).first().fill(PASSWORD);
  await page.getByLabel("새 비밀번호", { exact: true }).fill(next);
  await page.getByLabel("새 비밀번호 확인").fill(next);
  await page.getByRole("button", { name: "비밀번호 바꾸기" }).click();
  await expect(page.getByText("비밀번호를 바꿨어요. 다른 기기의 로그인은 끊었어요")).toBeVisible();
  // 같은 주소로 다시 그리며 알림을 붙인다(?notice=password). 로그인 화면으로 가지 않는다.
  await expect(page).toHaveURL(/\/account(\?notice=password)?$/);

  await page.getByRole("button", { name: "로그아웃" }).first().click();
  await page.waitForURL(/\/login/);
  await page.getByLabel("아이디").fill(name);
  await page.getByLabel("비밀번호").fill(next);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
});

/** 이메일 확인 링크를 DB 에 직접 만든다(E2E 에는 메일 서버가 없다). 토큰을 돌려준다. */
async function plantEmailLink(username: string, newEmail: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const sql = postgres(E2E_DB_URL, { max: 1, onnotice: () => {} });
  try {
    await sql`INSERT INTO email_change_tokens (token_hash, user_id, new_email, expires_at)
      SELECT ${createHash("sha256").update(token).digest("hex")}, id, ${newEmail}, now() + interval '1 hour' FROM users WHERE username = ${username}`;
  } finally {
    await sql.end();
  }
  return token;
}

async function emailOf(username: string): Promise<string> {
  const sql = postgres(E2E_DB_URL, { max: 1, onnotice: () => {} });
  try {
    const [row] = await sql`SELECT email FROM users WHERE username = ${username}`;
    return String(row.email);
  } finally {
    await sql.end();
  }
}

test("이메일 확인 링크는 열기만 해서는 바뀌지 않고, 「바꾸기」 를 눌러야 바뀐다", async ({ page }) => {
  const name = await signupAndLand(page, "mail");
  const token = await plantEmailLink(name, `${name}-new@b.co`);

  await page.goto(`/verify-email/${token}`);
  await expect(page.getByText("이 주소로 이메일을 바꿀까요?")).toBeVisible();
  await expect(page.getByText(`${name}-new@b.co`)).toBeVisible();
  expect(await emailOf(name)).toBe(`${name}@b.co`); // 열기만 했다

  await page.reload(); // 다시 열어도 그대로 쓸 수 있다
  await expect(page.getByRole("button", { name: "바꾸기" })).toBeVisible();

  await page.getByRole("button", { name: "바꾸기" }).click();
  await page.waitForURL(/\/account\?notice=email$/);
  await expect(page.getByText("이메일이 바뀌었어요")).toBeVisible();
  expect(await emailOf(name)).toBe(`${name}-new@b.co`);

  await page.goto(`/verify-email/${token}`); // 이미 쓴 링크
  await expect(page.getByText("만료됐거나 이미 쓴 링크예요")).toBeVisible();
});

test("로그인하지 않은 채 확인 링크를 눌러도 바뀌고 로그인 화면으로 간다", async ({ page, browser }) => {
  const name = await signupInNewContext(browser, "mailb");
  const token = await plantEmailLink(name, `${name}-new@b.co`);
  await page.goto(`/verify-email/${token}`);
  await page.getByRole("button", { name: "바꾸기" }).click();
  await page.waitForURL(/\/login\?notice=email$/);
  await expect(page.getByText("이메일이 바뀌었어요")).toBeVisible();
  expect(await emailOf(name)).toBe(`${name}-new@b.co`);
});
