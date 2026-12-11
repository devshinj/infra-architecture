import { describe, expect, test } from "vitest";

import { createFenceSplitter } from "@/server/chat/fence";

function run(chunks: string[]) {
  const out: string[] = [];
  const s = createFenceSplitter((d) => out.push(d));
  for (const c of chunks) s.push(c);
  const end = s.end();
  return { prose: out.join(""), end };
}
const chars = (t: string) => [...t];

describe("createFenceSplitter", () => {
  test("조각 경계에 걸친 여는·닫는 줄을 잡고 블록 뒤 글은 버린다", () => {
    const r = run(["결제 단계를 넣었", "어요.\n``", "`mer", "maid\nsequenceDiagram\n A->>B: x\n`", "``\n덧붙임"]);
    expect(r.prose).toBe("결제 단계를 넣었어요.\n");
    expect(r.end).toEqual({ prose: "결제 단계를 넣었어요.", block: "sequenceDiagram\n A->>B: x", closed: true });
  });

  test("블록이 없으면 모든 글이 onProse 로 나간다", () => {
    const r = run(["노드는 ", "세 개예요.", "\n더 궁금한 게 있나요?"]);
    expect(r.prose).toBe("노드는 세 개예요.\n더 궁금한 게 있나요?");
    expect(r.end).toEqual({ prose: "노드는 세 개예요.\n더 궁금한 게 있나요?", block: null, closed: false });
  });

  test("닫히지 않은 블록은 끝까지 담고 closed 는 false", () => {
    const r = run(["바꿨어요.\n```mermaid\nerDiagram\n A ||--o{ B : has\n"]);
    expect(r.prose).toBe("바꿨어요.\n");
    expect(r.end).toEqual({ prose: "바꿨어요.", block: "erDiagram\n A ||--o{ B : has", closed: false });
  });

  test("블록 안에 ``` 줄이 또 있어도 첫 닫는 줄에서 끝난다", () => {
    const r = run(["```mermaid\nerDiagram\n A ||--o{ B : has\n```\n```\n나머지\n```mermaid\nx\n```\n"]);
    expect(r.end).toEqual({ prose: "", block: "erDiagram\n A ||--o{ B : has", closed: true });
  });

  test("```Mermaid 와 앞 공백을 잡는다", () => {
    expect(run(["글\n```Mermaid\nerDiagram\n```\n"]).end).toMatchObject({ block: "erDiagram", closed: true });
    expect(run(["글\n  ```MERMAID\nerDiagram\n  ```\n"]).end).toMatchObject({ block: "erDiagram", closed: true });
  });

  test("```ts 블록은 블록으로 보지 않고 글로 넘긴다", () => {
    const r = run(["예시예요.\n```ts\nconst a = 1;\n```\n끝"]);
    expect(r.prose).toBe("예시예요.\n```ts\nconst a = 1;\n```\n끝");
    expect(r.end.block).toBeNull();
  });

  test("```mermaidx 나 줄 중간의 ```mermaid 도 글이다", () => {
    expect(run(["```mermaidx\nfoo"]).end).toMatchObject({ block: null, prose: "```mermaidx\nfoo" });
    expect(run(["보세요 ```mermaid\nfoo"]).end).toMatchObject({ block: null, prose: "보세요 ```mermaid\nfoo" });
  });

  test("여는 줄 뒤 공백은 허용한다", () => {
    expect(run(["```mermaid   \nerDiagram\n```"]).end).toEqual({ prose: "", block: "erDiagram", closed: true });
  });

  test("CRLF 줄끝으로 와도 같다", () => {
    const r = run(["설명이에요.\r\n```mermaid\r\nerDiagram\r\n A ||--o{ B : has\r\n```\r\n끝"]);
    expect(r.end).toEqual({ prose: "설명이에요.", block: "erDiagram\n A ||--o{ B : has", closed: true });
  });

  test("블록 없이 글 끝이 백틱으로 끝나면 end() 에서 꼬리를 글로 내보낸다", () => {
    for (const tail of ["`", "``", "```", "```mer"]) {
      const r = run(["설명" + tail.slice(0, 0), "\n" + tail]);
      expect(r.prose).toBe("설명\n" + tail);
      expect(r.end).toEqual({ prose: "설명\n" + tail, block: null, closed: false });
    }
  });

  test("끝의 꼬리는 end() 전에는 붙들고 있다", () => {
    const out: string[] = [];
    const s = createFenceSplitter((d) => out.push(d));
    s.push("글\n``");
    expect(out.join("")).toBe("글\n");
    s.end();
    expect(out.join("")).toBe("글\n``");
  });

  test("조각이 한 글자씩 와도 결과가 같다", () => {
    const inputs = [
      "결제 단계를 넣었어요.\n```mermaid\nsequenceDiagram\n A->>B: x\n```\n덧붙임",
      "설명이에요.\r\n  ```Mermaid  \r\nerDiagram\r\n```\r\n끝",
      "그냥 답이에요.\n``",
      "예시.\n```ts\nx\n```\n",
      "```mermaid\nerDiagram\n A ||--o{ B : has",
    ];
    for (const t of inputs) {
      const whole = run([t]);
      expect(run(chars(t))).toEqual(whole);
      // 임의 분할(3글자씩, 7글자씩)
      for (const n of [2, 3, 7]) {
        const parts: string[] = [];
        for (let i = 0; i < t.length; i += n) parts.push(t.slice(i, i + n));
        expect(run(parts)).toEqual(whole);
      }
    }
  });
});

describe("createFenceSplitter onOpen", () => {
  test("여는 줄을 알아챈 때 한 번만 부르고, 블록이 없으면 부르지 않는다", () => {
    const seen: string[] = [];
    const s = createFenceSplitter((d) => seen.push(d), () => seen.push("<open>"));
    for (const c of chars("넣었어요.\n```mermaid\nsequenceDiagram\n```\n")) s.push(c);
    s.end();
    expect(seen.join("")).toBe("넣었어요.\n<open>");

    let opened = 0;
    const none = createFenceSplitter(() => {}, () => opened++);
    none.push("그냥 답이에요.\n```ts\nx\n```\n");
    none.end();
    expect(opened).toBe(0);
  });

  test("여는 줄로 끝난 답은 end() 에서 부른다", () => {
    let opened = 0;
    const s = createFenceSplitter(() => {}, () => opened++);
    s.push("바꿨어요.\n```mermaid");
    expect(opened).toBe(0);
    expect(s.end()).toEqual({ prose: "바꿨어요.", block: "", closed: false });
    expect(opened).toBe(1);
  });
});
