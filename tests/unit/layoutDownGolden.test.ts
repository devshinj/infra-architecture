import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, expect, test } from "vitest";

// ELK 적재가 느려 파일 맨 위에서 불러 수집 단계에서 적재한다(tokens.test.ts 주석 참고).
import { buildDisplayGraph, defaultDisplayOptions } from "@/canvas/display";
import type { Layout } from "@/canvas/layout";
import { defaultViewLayout, viewLayout } from "@/canvas/layoutMetrics";
import type { DiagramState } from "@/domain/types";
import { fx } from "../fixtures/spike";

// 위→아래 배치 지문: 기준 구성도마다 기본 화면·모두 펼친 화면의 Layout 전체(JSON)를 sha256 으로 적는다. 배치 방향 고르기
// (2026-12-03)가 위→아래 결과를 한 픽셀도 바꾸지 않는지 지킨다. 값이 바뀌면 다시 적지 말고 원인을 찾는다.
// 다시 적기: UPDATE_GOLDEN=1 npx vitest run tests/unit/layoutDownGolden.test.ts
const GOLDEN = join(process.cwd(), "tests/fixtures/layout/down-golden.json");
const UPDATE = process.env.UPDATE_GOLDEN === "1";

const baseline = JSON.parse(readFileSync(join(process.cwd(), "tests/fixtures/layout/baseline.json"), "utf8")) as Record<string, unknown>;
const golden = UPDATE ? {} : (JSON.parse(readFileSync(GOLDEN, "utf8")) as Record<string, { default: string; expanded: string }>);
const written: Record<string, { default: string; expanded: string }> = {};

const load = (name: string): DiagramState =>
  name.startsWith("state-")
    ? (JSON.parse(readFileSync(join(process.cwd(), `tests/fixtures/layout/${name}.json`), "utf8")) as DiagramState)
    : fx(name);

const hash = (layout: Layout): string => createHash("sha256").update(JSON.stringify(layout)).digest("hex");

const LIMIT = 30_000;

test.each(Object.keys(baseline))("%s: 위→아래 배치 지문이 그대로다", async (name) => {
  const st = load(name);
  const def = hash((await defaultViewLayout(st)).layout);
  const expanded = hash((await viewLayout(buildDisplayGraph(st, { ...defaultDisplayOptions(st), collapsed: new Set() }))).layout);
  if (UPDATE) {
    written[name] = { default: def, expanded };
    return;
  }
  expect({ default: def, expanded }).toEqual(golden[name]);
}, LIMIT);

afterAll(() => {
  if (!UPDATE) return;
  // 돌린 것만 덮어쓰고 안 돌린 구성도(-t 로 골라 돌린 경우)의 지문은 기존 파일에서 그대로 둔다. 기준 구성도 순서대로 적는다.
  const existing = JSON.parse(readFileSync(GOLDEN, "utf8")) as Record<string, { default: string; expanded: string }>;
  const merged = { ...existing, ...written };
  const ordered = Object.fromEntries(Object.keys(baseline).filter((k) => merged[k]).map((k) => [k, merged[k]]));
  writeFileSync(GOLDEN, `${JSON.stringify(ordered, null, 2)}\n`);
});
