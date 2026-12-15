import { expect, test, type Page } from "@playwright/test";

import { getGuide } from "../../src/domain/guides";
import { textSamplesFor } from "../../src/domain/samples/text";

const uid = () => Math.random().toString(36).slice(2, 8);
const SEQ_STEPS = getGuide("shop")!.textStages!.sequence!.steps;
const STEP1_EXAMPLE = SEQ_STEPS[0]!.example;
const N = SEQ_STEPS.length;
const STATE_N = getGuide("shop")!.textStages!.state!.steps.length;
const ER_SAMPLE = textSamplesFor("er")[0]!.title;
const CODE_NOTE = "학습 중에는 코드를 고칠 수 없어요. 학습을 그만두면 고칠 수 있어요.";

const card = (page: Page) => page.getByRole("region", { name: "학습 단계" });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const stage = (page: Page) => page.getByTestId("mermaid-stage");

async function signup(page: Page, name: string) {
  await page.goto("/signup");
  await page.getByLabel("아이디").fill(name);
  await page.getByLabel("이메일").fill(`${name}@b.co`);
  await page.getByLabel("비밀번호").fill("password1");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
}

test("학습 과정: 글 단계(주고받는 순서) 시작 → 걸음 답하기 → 단계 줄로 상태 변화로 이동", async ({ page }) => {
  await signup(page, `crs${uid()}`);
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "학습 모드", level: 1 })).toBeVisible();
  await page.getByRole("article", { name: "대형 쇼핑몰" }).getByRole("listitem").filter({ hasText: "③ 주고받는 순서" }).getByRole("button", { name: "시작" }).click();
  await page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/, { timeout: 30_000 });
  await tab(page, "대화").click();

  await expect(card(page)).toContainText(`1 / ${N}`, { timeout: 15_000 });
  await expect(card(page)).toContainText(STEP1_EXAMPLE);

  // 학습 중에는 코드를 고칠 수 없다.
  await tab(page, "코드").click();
  await expect(page.getByText(CODE_NOTE)).toBeVisible();
  await tab(page, "대화").click();

  // 1걸음 예시를 보낸다 → 카드 2 / N, 코드에 participant 줄.
  await card(page).getByRole("button", { name: "입력창에 넣기" }).click();
  await page.getByRole("button", { name: "보내기", exact: true }).click();
  await expect(card(page)).toContainText(`2 / ${N}`, { timeout: 30_000 });
  await expect(stage(page).locator("svg")).toBeVisible({ timeout: 30_000 });
  await tab(page, "코드").click();
  await expect(page.getByLabel("Mermaid 글")).toHaveValue(/participant customer/);
  await tab(page, "대화").click();

  // 단계 줄에서 ④ 상태 변화를 눌러 옮겨 간다.
  const before = page.url();
  await card(page).getByRole("button", { name: /④ 상태 변화/ }).click();
  await page.waitForURL((u) => u.toString() !== before && /\/p\/[^/]+\/d\/[^/]+/.test(u.toString()), { timeout: 30_000 });
  await tab(page, "대화").click();
  // 지금 단계는 ④(글자, aria-current), ③ 은 이제 누르는 단추. 카드는 상태 변화 1 / N.
  await expect(card(page).locator('li[aria-current="step"]')).toContainText("④ 상태 변화", { timeout: 15_000 });
  await expect(card(page).getByRole("button", { name: /④ 상태 변화/ })).toHaveCount(0);
  await expect(card(page).getByRole("button", { name: /③ 주고받는 순서/ })).toBeVisible();
  await expect(card(page)).toContainText(`1 / ${STATE_N}`);
});

test("글 샘플: 새 ER 다이어그램에서 샘플 불러오기 → 쇼핑몰 샘플이 그려진다", async ({ page }) => {
  await signup(page, `smp${uid()}`);
  await page.getByRole("button", { name: "새 프로젝트" }).click();
  await page.getByRole("dialog").getByLabel("이름").fill("몰");
  await page.getByRole("dialog").getByRole("button", { name: "만들기" }).click();
  await page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/);
  const before = page.url();
  await page.getByRole("button", { name: /^몰\s*,\s*다이어그램 \d+개$/ }).hover();
  await page.getByRole("button", { name: "몰 메뉴" }).click();
  await page.getByRole("menuitem", { name: "새 다이어그램" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "ER", exact: true }).check();
  await dialog.getByRole("button", { name: "만들기" }).click();
  await page.waitForURL((u) => u.toString() !== before && /\/p\/[^/]+\/d\/[^/]+/.test(u.toString()));

  await page.getByRole("button", { name: "샘플 불러오기" }).click();
  await page.getByRole("menuitem", { name: ER_SAMPLE }).click();
  await expect(stage(page).locator("svg")).toBeVisible({ timeout: 30_000 });
  await tab(page, "코드").click();
  await expect(page.getByLabel("Mermaid 글")).toHaveValue(/^erDiagram/);
});
