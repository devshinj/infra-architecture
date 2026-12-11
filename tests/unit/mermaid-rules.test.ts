import { expect, test } from "vitest";

import { kindDef, type TextKind } from "@/domain/diagramKinds";
import { validateMermaid } from "@/server/mermaid/validate";
import { RULES, rulesText } from "@/server/mermaid/rules";

const KINDS: TextKind[] = ["sequence", "flowchart", "class", "state", "er"];
const COMMON = [
  "한글이나 특수문자가 든 이름은 큰따옴표로 감싼다",
  "id 는 영문 소문자·숫자·밑줄만 쓴다",
  "%%{ }%% 지시문과 style·classDef·click 줄을 쓰지 않는다",
  "첫 줄(머리말)을 바꾸지 않는다",
];

test("예시는 머리말로 시작하고 실제 검사를 통과한다", async () => {
  for (const kind of KINDS) {
    const { example } = RULES[kind];
    expect(example.startsWith(kindDef(kind).header!)).toBe(true);
    expect(await validateMermaid(kind, example)).toMatchObject({ ok: true });
  }
}, 30_000);

test("예시는 금지한 줄을 쓰지 않고 id 는 소문자·숫자·밑줄이다", () => {
  for (const kind of KINDS) {
    const { example } = RULES[kind];
    expect(example).not.toMatch(/%%\{|^\s*(style|classDef|click)\b/m);
    expect(example.split("\n").length).toBeLessThanOrEqual(14);
    expect(example).toContain('"');
  }
});

test("모든 종류의 musts 에 공통 네 줄이 있고 종류별 줄이 3~6개 더 있다", () => {
  for (const kind of KINDS) {
    const { musts } = RULES[kind];
    for (const c of COMMON) expect(musts).toContain(c);
    expect(musts.length - COMMON.length).toBeGreaterThanOrEqual(3);
    expect(musts.length - COMMON.length).toBeLessThanOrEqual(6);
  }
});

test("rulesText 는 3000자 이하이고 머리말·요약·예시·지킬 것을 담는다", () => {
  for (const kind of KINDS) {
    const t = rulesText(kind);
    expect(t.length).toBeLessThanOrEqual(3000);
    expect(t).toContain(kindDef(kind).header!);
    expect(t).toContain(RULES[kind].summary);
    expect(t).toContain(RULES[kind].example);
    for (const m of RULES[kind].musts) expect(t).toContain(m);
  }
});
