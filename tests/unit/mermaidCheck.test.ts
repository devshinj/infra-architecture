import { expect, test } from "vitest";

import { checkMermaidWith, checkMessage, normalizeText, type ParseFn } from "@/domain/mermaidCheck";

const ok: ParseFn = async () => ({ diagramType: "sequence" });

test("normalizeText 는 줄바꿈과 앞뒤 빈 줄만 정리한다", () => {
  expect(normalizeText("\r\n\r\nsequenceDiagram\r\n  A->>B: hi\r\n\r\n")).toBe("sequenceDiagram\n  A->>B: hi");
});

test("빈 글은 parse 를 부르지 않고 통과한다", async () => {
  const never: ParseFn = async () => {
    throw new Error("부르면 안 된다");
  };
  expect(await checkMermaidWith(never, "sequence", "  \n ")).toEqual({ ok: true, text: "" });
});

test("길이·지시문·종류 대조", async () => {
  expect(await checkMermaidWith(ok, "sequence", "x".repeat(20_001))).toEqual({ ok: false, reason: "too_long" });
  expect(await checkMermaidWith(ok, "sequence", "%%{init: {}}%%\nsequenceDiagram")).toEqual({ ok: false, reason: "directive" });
  expect(await checkMermaidWith(ok, "er", "sequenceDiagram\n A->>B: x")).toEqual({ ok: false, reason: "kind", found: "sequence" });
  expect(await checkMermaidWith(ok, "sequence", "sequenceDiagram\n A->>B: x")).toEqual({
    ok: true,
    text: "sequenceDiagram\n A->>B: x",
  });
});

test("frontmatter(--- 머리 설정)는 parse 전에 directive 로 거절한다(앞 빈 줄·BOM·공백 무관)", async () => {
  let called = false;
  const spy: ParseFn = async () => {
    called = true;
    return { diagramType: "flowchart" };
  };
  for (const text of [
    "---\ntitle: 주문\n---\nflowchart TD\n A-->B",
    "\n\n---\ntitle: 주문\n---\nflowchart TD\n A-->B",
    "﻿---\ntitle: 주문\n---\nflowchart TD\n A-->B",
    "  ---\n  title: 주문\n  ---\nflowchart TD\n A-->B",
  ]) {
    expect(await checkMermaidWith(spy, "flowchart", text)).toEqual({ ok: false, reason: "directive" });
  }
  expect(called).toBe(false);
});

test("parse 가 돌려준 설정(config)이 비어 있지 않으면 directive, 비어 있으면 통과", async () => {
  const withConfig: ParseFn = async () => ({ diagramType: "flowchart", config: { theme: "forest" } });
  expect(await checkMermaidWith(withConfig, "flowchart", "flowchart TD\n A-->B")).toEqual({ ok: false, reason: "directive" });
  const emptyConfig: ParseFn = async () => ({ diagramType: "flowchart", config: {} });
  expect(await checkMermaidWith(emptyConfig, "flowchart", "flowchart TD\n A-->B")).toEqual({ ok: true, text: "flowchart TD\n A-->B" });
});

test("문법 오류는 줄 번호를 뽑는다", async () => {
  const bad: ParseFn = async () => {
    throw new Error("Parse error on line 3:\n...\nExpecting 'X'");
  };
  expect(await checkMermaidWith(bad, "flowchart", "flowchart TD\n A[")).toMatchObject({ ok: false, reason: "syntax", line: 3 });
  const noLine: ParseFn = async () => {
    throw new Error("뭔가 틀렸다");
  };
  const r = await checkMermaidWith(noLine, "flowchart", "flowchart TD\n A[");
  expect(r).toMatchObject({ ok: false, reason: "syntax", message: "뭔가 틀렸다" });
  expect(r).not.toHaveProperty("line");
});

test("checkMessage 문구", () => {
  expect(checkMessage({ ok: false, reason: "syntax", line: 3, message: "" }, "flowchart")).toBe("3번째 줄에서 문법이 맞지 않아요.");
  expect(checkMessage({ ok: false, reason: "syntax", message: "" }, "flowchart")).toBe("문법이 맞지 않아요.");
  expect(checkMessage({ ok: false, reason: "kind", found: "er" }, "sequence")).toBe("이 다이어그램은 시퀀스예요. 다른 종류는 새로 만들어 주세요.");
  expect(checkMessage({ ok: false, reason: "kind", found: "sequence" }, "flowchart")).toBe("이 다이어그램은 플로우예요. 다른 종류는 새로 만들어 주세요.");
  expect(checkMessage({ ok: false, reason: "kind", found: "sequence" }, "class")).toBe("이 다이어그램은 클래스예요. 다른 종류는 새로 만들어 주세요.");
  expect(checkMessage({ ok: false, reason: "kind", found: "sequence" }, "state")).toBe("이 다이어그램은 상태예요. 다른 종류는 새로 만들어 주세요.");
  expect(checkMessage({ ok: false, reason: "kind", found: "sequence" }, "er")).toBe("이 다이어그램은 ER이에요. 다른 종류는 새로 만들어 주세요.");
  expect(checkMessage({ ok: false, reason: "directive" }, "er")).toBe("설정 지시문(%%{ }%%)은 쓸 수 없어요.");
  expect(checkMessage({ ok: false, reason: "too_long" }, "er")).toBe("글이 너무 길어요(최대 20,000자).");
});

test("병적 입력에서도 normalizeText 가 빠르고 결과가 맞다", () => {
  const n = 200_000;
  for (const [input, want] of [
    ["a" + "\n".repeat(n) + "x", "a" + "\n".repeat(n) + "x"],
    ["a" + "\n ".repeat(n), "a"],
    ["\n ".repeat(n) + "a", " a"],
    ["\n".repeat(n) + "a\n", "a"],
  ] as const) {
    const t0 = performance.now();
    const out = normalizeText(input);
    expect(performance.now() - t0).toBeLessThan(100);
    expect(out).toBe(want);
  }
});

test("정리 전 길이가 40,000자를 넘으면 parse 도 정리도 없이 too_long", async () => {
  let called = false;
  const spy: ParseFn = async () => {
    called = true;
    return { diagramType: "sequence" };
  };
  expect(await checkMermaidWith(spy, "sequence", "\n".repeat(40_001))).toEqual({ ok: false, reason: "too_long" });
  expect(called).toBe(false);
});
