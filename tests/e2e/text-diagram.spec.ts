import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { RULES } from "../../src/server/mermaid/rules";
import { TEXT_BROKEN_LINE } from "./fake-llm";

// "IDC WEB-WAS-DB 이중화" 샘플(src/domain/samples/idc-3tier.ts)의 노드 수.
const IDC_NODES = 12;
const EMPTY = "어떤 그림인지 대화로 설명하거나, 코드 탭에 Mermaid 글을 붙여 넣어 시작하세요.";
const FAILED = "문법이 맞지 않아 그리지 못했어요.";
const SEQUENCE = RULES.sequence.example;
const XSS_NAME = "<img src=x onerror=window.__x=1>";

/** 스크린숏을 남길 폴더. 값이 있을 때만 찍는다(사람이 눈으로 확인하는 용도, 평소 실행에서는 찍지 않는다). */
const SHOTS = process.env.E2E_SHOTS_DIR ? path.resolve(process.env.E2E_SHOTS_DIR) : null;
async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), animations: "disabled" });
}

const uid = () => Math.random().toString(36).slice(2, 8);

async function signup(page: Page, name: string) {
  await page.goto("/signup");
  await page.getByLabel("아이디").fill(name);
  await page.getByLabel("이메일").fill(`${name}@b.co`);
  await page.getByLabel("비밀번호").fill("password1");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page.getByRole("button", { name: "새 프로젝트" })).toBeVisible();
}

async function newProject(page: Page, name: string) {
  await page.getByRole("button", { name: "새 프로젝트" }).click();
  await page.getByRole("dialog").getByLabel("이름").fill(name);
  await page.getByRole("dialog").getByRole("button", { name: "만들기" }).click();
  await page.waitForURL(/\/p\/[^/]+\/d\/[^/]+/);
}

/** 프로젝트 행 메뉴 → 새 다이어그램 → 종류를 골라 만든다. 이름은 종류를 따라간 기본값("새 시퀀스")을 쓴다. */
async function newTextDiagram(page: Page, project: string, kind: string) {
  const before = page.url();
  // 마우스가 있는 화면에서 줄의 ⋯ 는 줄에 올려야 나타나고 눌린다(app.module.css).
  await page.getByRole("button", { name: new RegExp(`^${project}\\s*,\\s*다이어그램 \\d+개$`) }).hover();
  await page.getByRole("button", { name: `${project} 메뉴` }).click();
  await page.getByRole("menuitem", { name: "새 다이어그램" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: kind, exact: true }).check();
  await expect(dialog.getByLabel("이름")).toHaveValue(`새 ${kind}`);
  await dialog.getByRole("button", { name: "만들기" }).click();
  await page.waitForURL((u) => u.toString() !== before && /\/p\/[^/]+\/d\/[^/]+/.test(u.toString()));
  await expect(item(page, kind, `새 ${kind}`)).toHaveAttribute("aria-current", "page");
}

/** 사이드바 항목 단추(접근 이름 「종류, 이름」). */
const item = (page: Page, kind: string, name: string) => page.getByRole("button", { name: new RegExp(`^${kind}\\s*,\\s*${name}$`) });
const stage = (page: Page) => page.getByTestId("mermaid-stage");
const code = (page: Page) => page.getByLabel("Mermaid 글");
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
/** 이력 줄 가운데 그 출처(AI·직접 입력·되돌리기) 글자가 있는 줄. */
const versionRows = (page: Page, source: string) => page.locator("li").filter({ has: page.getByText(source, { exact: true }) });

async function sendChat(page: Page, text: string) {
  await tab(page, "대화").click();
  await page.getByPlaceholder("그리거나 바꿀 내용을 말해 주세요.").fill(text);
  await page.getByRole("button", { name: "보내기", exact: true }).click();
}

/** `내보내기` 메뉴에서 형식 하나를 골라 내려받은 파일 이름과 내용을 돌려준다. */
async function exportAs(page: Page, format: string) {
  await page.getByRole("button", { name: "내보내기", exact: true }).click();
  const menu = page.getByRole("menu", { name: "내보내기" });
  await expect(menu).toBeVisible();
  const download = page.waitForEvent("download", { timeout: 60_000 });
  await menu.getByRole("menuitem", { name: format, exact: true }).click();
  const d = await download;
  await expect(page.getByText("내보냈어요.")).toBeVisible();
  return { name: d.suggestedFilename(), body: await readFile((await d.path())!) };
}

test("시퀀스 다이어그램: 대화·코드·이력·오류 초안·HTML 글·내보내기, 구성도는 그대로", async ({ page }) => {
  await signup(page, `txt${uid()}`);
  await newProject(page, "주문");

  await test.step("1) 새 다이어그램 → 시퀀스 → 만들기 → 빈 상태 문구", async () => {
    await newTextDiagram(page, "주문", "시퀀스");
    await expect(page.getByText(EMPTY)).toBeVisible();
    await expect(stage(page)).toHaveCount(0);
  });

  await test.step("2) 대화로 그리면 그림이 생기고 이력에 AI 버전이 하나 는다", async () => {
    await sendChat(page, "주문 흐름 그려 줘");
    await expect(stage(page).locator("svg")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(EMPTY)).toHaveCount(0);
    await expect(stage(page)).toContainText("주문 요청");
    // 규칙 예시의 이름·메시지가 큰따옴표 없이 그려진다(시퀀스는 따옴표를 글자로 남긴다).
    await expect(stage(page)).toContainText("사용자");
    // 그림의 글(text 요소)만 본다. stage 의 글에는 SVG <style> 의 CSS 따옴표도 섞여 있다.
    const labels = await stage(page).locator("svg text").allTextContents();
    expect(labels.join("")).toContain("주문 요청");
    expect(labels.filter((l) => l.includes('"'))).toEqual([]);
    await tab(page, "이력").click();
    await expect(versionRows(page, "AI")).toHaveCount(1);
  });

  await test.step("3) 코드 탭에서 한 줄을 더해 저장 → 직접 입력 버전, 1줄 추가", async () => {
    await tab(page, "코드").click();
    await expect(code(page)).toHaveValue(SEQUENCE);
    await code(page).fill(`${SEQUENCE}\n  user->>web: 다시 요청`);
    const save = page.getByRole("button", { name: "저장", exact: true });
    await expect(save).toBeEnabled();
    await save.click();
    await expect(save).toBeDisabled();
    await expect(stage(page)).toContainText("다시 요청");
    await shot(page, "wide-picture-code");
    await tab(page, "이력").click();
    const row = versionRows(page, "직접 입력");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("1줄 추가");
  });

  await test.step("4) 틀린 글 → 오류 문구, 저장 꺼짐, 그림 그대로", async () => {
    await tab(page, "코드").click();
    const picture = await stage(page).innerHTML();
    await code(page).fill(`${SEQUENCE}\n  user->>web: 다시 요청\n${TEXT_BROKEN_LINE}`);
    await expect(page.getByText(/번째 줄에서 문법이 맞지 않아요\.|^문법이 맞지 않아요\.$/)).toBeVisible();
    await expect(code(page)).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("button", { name: "저장", exact: true })).toBeDisabled();
    expect(await stage(page).innerHTML()).toBe(picture);
    await page.getByRole("button", { name: "되돌리기", exact: true }).click();
    await expect(code(page)).toHaveValue(`${SEQUENCE}\n  user->>web: 다시 요청`);
  });

  await test.step("5) 이력에서 앞 버전으로 되돌리기 → 그림과 코드가 그 글로", async () => {
    await tab(page, "이력").click();
    await versionRows(page, "AI").getByRole("button").first().click();
    await page.getByRole("button", { name: "이 버전으로 되돌리기", exact: true }).click();
    await expect(versionRows(page, "되돌리기")).toHaveCount(1);
    await expect(stage(page)).not.toContainText("다시 요청");
    await expect(stage(page)).toContainText("주문 요청");
    await tab(page, "코드").click();
    await expect(code(page)).toHaveValue(SEQUENCE);
  });

  await test.step("6) 틀리게 그려 달라면 실패 문구와 코드 탭에서 열기 → 초안과 오류", async () => {
    await sendChat(page, "틀리게 그려 줘");
    await expect(page.getByText(FAILED)).toBeVisible({ timeout: 30_000 });
    const open = page.getByRole("button", { name: "코드 탭에서 열기", exact: true });
    await expect(open).toBeEnabled();
    await open.click();
    await expect(tab(page, "코드")).toHaveAttribute("aria-selected", "true");
    await expect(code(page)).toHaveValue(new RegExp(`^sequenceDiagram\\n${TEXT_BROKEN_LINE.replace(/[()]/g, "\\$&")}$`));
    await expect(page.getByText("2번째 줄에서 문법이 맞지 않아요.")).toBeVisible();
    await expect(page.getByRole("button", { name: "저장", exact: true })).toBeDisabled();
    // 그림은 저장된 글 그대로다.
    await expect(stage(page)).toContainText("주문 요청");
  });

  await test.step("7) HTML 같은 이름의 참여자 → 스크립트는 돌지 않고 글자로 보인다", async () => {
    const text = `sequenceDiagram\n  participant a as "${XSS_NAME}"\n  a->>a: 안녕`;
    await code(page).fill(text);
    const save = page.getByRole("button", { name: "저장", exact: true });
    await expect(save).toBeEnabled();
    await save.click();
    await expect(save).toBeDisabled();
    await expect(stage(page)).toContainText("안녕");
    await expect(stage(page)).toContainText(XSS_NAME);
    await expect(stage(page).locator("img")).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __x?: unknown }).__x)).toBeUndefined();
  });

  await test.step("8) 내보내기: 파일 이름 <프로젝트>-<다이어그램>, .mmd 는 글, .svg 는 <svg, PNG 머리", async () => {
    const saved = await code(page).inputValue();
    const svg = await exportAs(page, "SVG");
    expect(svg.name).toBe("주문-새 시퀀스.svg");
    expect(svg.body.toString("utf8").startsWith("<svg")).toBe(true);
    const mmd = await exportAs(page, "Mermaid 글(.mmd)");
    expect(mmd.name).toBe("주문-새 시퀀스.mmd");
    expect(mmd.body.toString("utf8")).toBe(saved);
    const png = await exportAs(page, "PNG");
    expect(png.name).toBe("주문-새 시퀀스.png");
    expect([...png.body.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  await test.step("9) 같은 프로젝트의 구성도는 설명·흐름 탭이 있고 그대로 돈다", async () => {
    await item(page, "구성도", "새 구성도").click();
    await expect(item(page, "구성도", "새 구성도")).toHaveAttribute("aria-current", "page");
    await expect(tab(page, "설명")).toBeVisible();
    await expect(tab(page, "흐름")).toBeVisible();
    await page.getByRole("button", { name: "샘플 불러오기" }).click();
    await page.getByRole("menuitem", { name: "IDC WEB-WAS-DB 이중화" }).click();
    await expect(page.locator(".react-flow__node-infra")).toHaveCount(IDC_NODES);
    await page.getByTitle("WAS #1").click();
    await expect(page.getByRole("tab", { name: "설명", selected: true })).toBeVisible();
  });
});

test("좁은 화면(390px): 아래 탭 그림·대화·코드·이력이 보이고 눌린다", async ({ page }) => {
  await signup(page, `txn${uid()}`);
  await newProject(page, "결제");
  await newTextDiagram(page, "결제", "시퀀스");
  await sendChat(page, "결제 흐름 그려 줘");
  await expect(stage(page).locator("svg")).toBeVisible({ timeout: 30_000 });

  await page.setViewportSize({ width: 390, height: 844 });
  const bar = page.getByRole("tablist", { name: "작업 화면" });
  await expect(bar).toBeVisible();
  for (const name of ["그림", "대화", "코드", "이력"]) await expect(bar.getByRole("tab", { name, exact: true })).toBeVisible();

  await bar.getByRole("tab", { name: "코드", exact: true }).click();
  await expect(bar.getByRole("tab", { name: "코드", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(code(page)).toBeVisible();
  await expect(code(page)).toHaveValue(SEQUENCE);
  await shot(page, "narrow-code");

  await bar.getByRole("tab", { name: "이력", exact: true }).click();
  await expect(versionRows(page, "AI")).toHaveCount(1);

  await bar.getByRole("tab", { name: "대화", exact: true }).click();
  await expect(page.getByPlaceholder("그리거나 바꿀 내용을 말해 주세요.")).toBeVisible();

  await bar.getByRole("tab", { name: "그림", exact: true }).click();
  await expect(bar.getByRole("tab", { name: "그림", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(stage(page).locator("svg")).toBeVisible();
  // 좁은 화면에서 처음 열면 그림 탭이고 그림이 화면에 맞춰진다.
  await page.reload();
  await expect(bar.getByRole("tab", { name: "그림", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(stage(page).locator("svg")).toBeVisible();
  await shot(page, "narrow-picture");
});
