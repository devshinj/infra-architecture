import { describe, expect, it } from "vitest";

import { CASES, blockProblem, judgeAnswer, parseArgs, retryFail, summarize, summaryRows, TEXT_KINDS } from "../../scripts/eval-mermaid-lib";

describe("parseArgs", () => {
  it("기본은 3번, 덤프 없음, 전 종류", () => {
    expect(parseArgs([])).toEqual({ runs: 3, dump: false, only: null });
  });
  it("--runs·--dump·--only 를 읽는다", () => {
    expect(parseArgs(["--runs", "5", "--dump", "--only", "er,sequence"])).toEqual({ runs: 5, dump: true, only: ["er", "sequence"] });
  });
  it("잘못된 횟수는 기본값, 모르는 종류는 오류", () => {
    expect(parseArgs(["--runs", "0"]).runs).toBe(3);
    expect(parseArgs(["--runs", "abc"]).runs).toBe(3);
    expect(() => parseArgs(["--only", "infra"])).toThrow(/모르는 종류: infra/);
  });
});

describe("CASES", () => {
  it("종류마다 새로 그리기 3·고치기 3, id 는 겹치지 않는다", () => {
    for (const k of TEXT_KINDS) {
      const cs = CASES[k];
      expect(cs.filter((c) => c.mode === "new")).toHaveLength(3);
      expect(cs.filter((c) => c.mode === "edit")).toHaveLength(3);
      expect(new Set(cs.map((c) => c.id)).size).toBe(cs.length);
    }
  });
  it("종류마다 특수문자가 든 요청이 있다", () => {
    for (const k of TEXT_KINDS) expect(CASES[k].some((c) => /[()/&#'"]/.test(c.text))).toBe(true);
  });
});

describe("판정", () => {
  it("블록 모양: 없음 → 안 닫힘 → 빔 순서", () => {
    expect(blockProblem({ block: null, closed: false })).toBe("no_block");
    expect(blockProblem({ block: "sequenceDiagram", closed: false })).toBe("unclosed");
    expect(blockProblem({ block: "  \n", closed: true })).toBe("empty");
    expect(blockProblem({ block: "sequenceDiagram", closed: true })).toBeNull();
  });
  it("검사 결과의 사유를 그대로 쓴다", () => {
    const ans = { block: "x", closed: true };
    expect(judgeAnswer(ans, { ok: true, text: "x" })).toBeNull();
    expect(judgeAnswer(ans, { ok: false, reason: "syntax", line: 2, message: "Parse error on line 2:" })).toBe("syntax");
    expect(judgeAnswer(ans, { ok: false, reason: "kind", found: "flowchart-v2" })).toBe("kind");
    expect(judgeAnswer({ block: null, closed: false })).toBe("no_block");
    expect(() => judgeAnswer(ans)).toThrow();
  });
  it("다시 쓰기: 블록이 없으면 하지 않고, 블록 문제는 문법 사유로 알린다", () => {
    expect(retryFail("no_block")).toBeNull();
    expect(retryFail("unclosed")).toMatchObject({ reason: "syntax", message: expect.stringMatching(/닫히지 않았어요/) });
    expect(retryFail("empty")).toMatchObject({ reason: "syntax", message: expect.stringMatching(/비어 있어요/) });
    const fail = { ok: false as const, reason: "directive" as const };
    expect(retryFail("directive", fail)).toBe(fail);
  });
});

describe("집계", () => {
  it("첫 답·다시 쓰기 포함 통과와 모든 시도의 실패 사유를 센다", () => {
    const sums = summarize([
      { kind: "er", caseId: "a", attempts: [null] },
      { kind: "er", caseId: "b", attempts: ["syntax", null] },
      { kind: "er", caseId: "c", attempts: ["syntax", "kind", "syntax"] },
      { kind: "sequence", caseId: "a", attempts: ["no_block"] },
    ]);
    // 종류 차례(TEXT_KINDS)로 나온다.
    expect(sums.map((s) => s.kind)).toEqual(["sequence", "er"]);
    expect(sums[1]).toEqual({ kind: "er", runs: 3, firstPass: 1, finalPass: 2, reasons: { syntax: 3, kind: 1 } });
    expect(summaryRows(sums)).toEqual([
      ["sequence", "0/1 (0%)", "0/1 (0%)", "no_block 1"],
      ["er", "1/3 (33%)", "2/3 (67%)", "syntax 3 · kind 1"],
    ]);
  });
  it("실패가 없으면 사유 칸은 -", () => {
    expect(summaryRows(summarize([{ kind: "state", caseId: "a", attempts: [null] }]))[0]![3]).toBe("-");
  });
});
