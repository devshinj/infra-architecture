import { JSDOM } from "jsdom";
import { expect, test } from "vitest";

import { kindDef, type TextKind } from "@/domain/diagramKinds";
import { validateMermaid } from "@/server/mermaid/validate";
import { RULES, rulesText } from "@/server/mermaid/rules";

const KINDS: TextKind[] = ["sequence", "flowchart", "class", "state", "er"];
const COMMON = [
  "id 는 영문 소문자·숫자·밑줄만 쓴다",
  "%%{ }%% 지시문과 style·classDef·click 줄을 쓰지 않는다",
  "첫 줄(머리말)을 바꾸지 않는다",
];
// Mermaid 가 따옴표를 떼어 읽는 종류(플로우·ER)에만 남는 규칙. 시퀀스·상태·클래스는 따옴표가 그림에 글자로 남는 곳이 있다.
const QUOTE = "한글이나 특수문자가 든 이름은 큰따옴표로 감싼다";

type Db = Record<string, (...a: unknown[]) => unknown>;
const vals = (x: unknown) => (x instanceof Map ? [...x.values()] : (x as unknown[])) as Record<string, unknown>[];

/** 그림에 찍히는 이름·글을 Mermaid 가 읽은 db 에서 꺼낸다(브라우저 없이 그림 글을 보는 길). */
function labelsOf(kind: TextKind, db: Db): string[] {
  const strs = (xs: unknown[]) => xs.flat().filter((x): x is string => typeof x === "string" && x !== "");
  switch (kind) {
    case "sequence":
      return strs([...vals(db.getActors!()).map((a) => a.description), ...vals(db.getMessages!()).map((m) => m.message)]);
    case "flowchart":
      return strs([
        ...vals(db.getVertices!()).map((v) => v.text),
        ...vals(db.getEdges!()).map((e) => e.text),
        ...vals(db.getSubGraphs!()).map((g) => g.title),
      ]);
    case "class":
      return strs([
        ...vals(db.getClasses!()).map((c) => c.label),
        ...vals(db.getRelations!()).flatMap((r) => [r.title, r.relationTitle1, r.relationTitle2]),
      ]);
    case "state":
      return strs([...vals(db.getStates!()).map((s) => s.descriptions), ...vals(db.getRelations!()).map((r) => r.relationTitle)]);
    case "er":
      return strs([
        ...vals(db.getRelationships!()).map((r) => r.roleA),
        ...vals(db.getEntities!()).flatMap((e) => vals(e.attributes).map((a) => a.comment)),
      ]);
  }
}

async function readLabels(kind: TextKind, text: string): Promise<string[]> {
  const g = globalThis as Record<string, unknown>;
  const prev = { window: g.window, document: g.document };
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
  g.window = dom.window;
  g.document = dom.window.document;
  try {
    const { default: mermaid } = await import("mermaid");
    const diagram = await mermaid.mermaidAPI.getDiagramFromText(text);
    return labelsOf(kind, diagram.db as unknown as Db);
  } finally {
    for (const k of ["window", "document"] as const) {
      if (prev[k] === undefined) delete g[k];
      else g[k] = prev[k];
    }
  }
}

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
    if (kind === "sequence") expect(example).not.toContain('"');
    else expect(example).toContain('"');
  }
});

test("예시를 Mermaid 가 읽은 이름·글에 큰따옴표가 글자로 남지 않는다", async () => {
  const expected: Record<TextKind, string[]> = {
    sequence: ["사용자", "웹 서버", "주문 요청", "주문 완료"],
    flowchart: ["주문 시작", "예", "배송"],
    class: ["주문", "주문 상품", "포함", "1", "many"],
    state: ["대기", "결제 중", "주문", "승인"],
    er: ["주문한다", "이름"],
  };
  for (const kind of KINDS) {
    const labels = await readLabels(kind, RULES[kind].example);
    for (const want of expected[kind]) expect(labels, kind).toContain(want);
    for (const l of labels) expect(l, `${kind}: ${l}`).not.toContain('"');
  }
}, 30_000);

test("모든 종류의 musts 에 공통 세 줄이 있고 종류별 줄이 3~6개 더 있다", () => {
  for (const kind of KINDS) {
    const { musts } = RULES[kind];
    for (const c of COMMON) expect(musts).toContain(c);
    expect(musts.length - COMMON.length).toBeGreaterThanOrEqual(3);
    expect(musts.length - COMMON.length).toBeLessThanOrEqual(6);
  }
});

test("따옴표 규칙은 종류를 따른다: 플로우·ER 은 감싸고, 시퀀스는 쓰지 않고, 상태·클래스는 이름에만", () => {
  expect(RULES.flowchart.musts).toContain(QUOTE);
  expect(RULES.er.musts).toContain(QUOTE);
  for (const kind of ["sequence", "state", "class"] as const) expect(RULES[kind].musts).not.toContain(QUOTE);
  expect(rulesText("sequence")).not.toContain('"');
  expect(RULES.sequence.musts.join("\n")).toContain("큰따옴표를 쓰지 않는다");
  // 상태는 `state "이름" as id` 한 방식만 안내하고, 전이 글은 따옴표 없이
  expect(RULES.state.summary).not.toMatch(/id : "/);
  expect(rulesText("state")).not.toMatch(/: "글"|: "사건"|: "이름"/);
  expect(rulesText("state")).toContain('state "이름" as id');
  // 클래스 관계 글은 따옴표 없이
  expect(rulesText("class")).not.toContain(': "글"');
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
