import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// 학습 가이드 카드 모양(DESIGN.md · One Signal Rule 보충). CSS 글을 읽어 확인한다.
const css = readFileSync(join(process.cwd(), "src/ui/guide/guide.module.css"), "utf8");

function rule(source: string, selector: string): string {
  const start = source.search(new RegExp("(^|\\n)" + selector.replace(".", "\\.") + " \\{"));
  const m = start < 0 ? null : source.slice(start).match(/\{([^}]*)\}/);
  if (!m) throw new Error(`rule not found: ${selector}`);
  return m[1];
}

test("the guide band is a pale lime sheet with a lime title", () => {
  const band = rule(css, ".band");
  expect(band).toContain("background: color-mix(in srgb, var(--accent) 12%, var(--bg-canvas))");
  expect(band).toContain("border-bottom: 1px solid color-mix(in srgb, var(--accent) 35%, var(--line-node))");
  expect(rule(css, ".bandTitle")).toContain("color: var(--accent)");
});

test("a long title wraps and the dot row never shrinks", () => {
  expect(rule(css, ".bandTitle")).toMatch(/min-width:\s*0/);
  expect(rule(css, ".bandTitle")).toContain("overflow-wrap: anywhere");
  expect(rule(css, ".dots")).toMatch(/flex:\s*none/);
});

test("an open note sits in a small raised tile without a line", () => {
  const note = rule(css, ".noteText");
  expect(note).toContain("background: var(--bg-panel-raised)");
  expect(note).toMatch(/border:\s*1px solid transparent/);
  expect(note).toContain("border-radius: var(--radius-control)");
});

// 학습 화면은 흰 구분선 대신 면 밝기로 나눈다(DESIGN.md · Learning Surfaces, 2026-12-16 사용자 결정).
test("topic cards and the guide card body sit on the card surface with a soft border", () => {
  expect(rule(css, ".topic")).toContain("background: var(--surface-card)");
  expect(rule(css, ".topic")).toMatch(/border:\s*1px solid var\(--line-shell\)/);
  expect(rule(css, ".cardBody")).toContain("background: var(--surface-card)");
  expect(rule(css, ".courseCompact")).toContain("background: var(--surface-card)");
  expect(rule(css, ".courseCompact")).not.toContain("border-bottom");
});

test("course rows and run rows are raised tiles with gaps, not ruled lines", () => {
  expect(rule(css, ".courseList")).not.toContain("border");
  expect(rule(css, ".courseList")).toMatch(/gap:\s*6px/);
  expect(rule(css, ".courseRow")).toContain("background: var(--bg-panel-raised)");
  expect(rule(css, ".runs")).not.toContain("border");
  expect(rule(css, ".run")).toContain("background: var(--bg-panel-raised)");
  expect(css).not.toMatch(/\.courseRow \+ \.courseRow|\.runs li \+ li/);
});

test("a course row stays on one line: the title truncates first, chips and the button never shrink", () => {
  expect(rule(css, ".courseRow")).not.toContain("flex-wrap: wrap");
  const title = rule(css, ".courseTitle");
  expect(title).toMatch(/min-width:\s*0/);
  expect(title).toContain("white-space: nowrap");
  expect(title).toContain("text-overflow: ellipsis");
  expect(rule(css, ".courseMeta")).toMatch(/flex:\s*none/);
  expect(css).toContain(".courseRow > button:last-child { flex: none; margin-left: auto; }");
});

test("progress pills: active sky, done moss with a check, not started steel", () => {
  expect(rule(css, ".statusPill")).toContain("color: var(--text-secondary)");
  expect(css).toMatch(/\.statusPill\[data-status="active"\] \{ color: var\(--status-active\); background: color-mix\(in srgb, var\(--status-active\) 16%, transparent\); \}/);
  expect(css).toMatch(/\.statusPill\[data-status="done"\] \{ color: var\(--status-done\); background: color-mix\(in srgb, var\(--status-done\) 16%, transparent\); \}/);
  expect(css).toMatch(/\.statusPill\[data-status="done"\]::before \{[^}]*"✓ "/);
});

test("stage kind chips take the stage hue as text and a 14% fill", () => {
  for (const s of ["flow", "infra", "sequence", "state", "er"]) {
    expect(css).toContain(`.courseRow[data-stage="${s}"], .stageKind[data-stage="${s}"] { --stage: var(--stage-${s}); }`);
  }
  const chip = rule(css, ".stageKind");
  expect(chip).toContain("color: var(--stage, var(--text-secondary))");
  expect(chip).toContain("background: color-mix(in srgb, var(--stage, var(--text-secondary)) 14%, transparent)");
  // 대화 카드 머리의 단계 단추도 같은 색. 지금 단계는 연두 그대로.
  expect(rule(css, ".courseStage")).toContain("color: var(--stage, var(--text-primary))");
  expect(css).toContain(".courseCompact .courseRow[aria-current=\"step\"] .courseTitle { flex: none; font-size: 12px; line-height: 1.5; padding: 2px 8px; color: var(--accent);");
});

test("the guide sheet uses no shadow or gradient", () => {
  expect(css).not.toMatch(/gradient|box-shadow/);
});
