import { expect, test } from "vitest";

import type { TextKind } from "@/domain/diagramKinds";
import { validateMermaid } from "@/server/mermaid/validate";

const samples = {
  sequence: "sequenceDiagram\n participant U as 사용자\n U->>S: 주문",
  flowchart: "flowchart TD\n A[시작] --> B{확인}\n B -->|예| C[끝]",
  class: "classDiagram\n class Order{+id: string\n +pay()}\n Order <|-- SubOrder",
  state: "stateDiagram-v2\n [*] --> 대기\n 대기 --> 결제: 주문",
  er: "erDiagram\n ORDER ||--o{ ITEM : contains",
} as const;

// 처음 부를 때 jsdom·mermaid 를 불러와 데우느라 혼자서도 1초 넘게 걸린다. 전체 시험과 함께 돌면 기본 5초를 넘기는 일이 있어 넉넉히 둔다.
test("동시에 처음 불러도 둘 다 통과한다", async () => {
  const [a, b] = await Promise.all([validateMermaid("er", samples.er), validateMermaid("state", samples.state)]);
  expect(a.ok).toBe(true);
  expect(b.ok).toBe(true);
}, 30_000);

test("다섯 종류 모두 통과한다", async () => {
  for (const [kind, text] of Object.entries(samples)) expect((await validateMermaid(kind as TextKind, text)).ok).toBe(true);
});

test("틀린 글과 다른 종류는 거절한다", async () => {
  expect(await validateMermaid("class", "classDiagram\n class {{{")).toMatchObject({ ok: false, reason: "syntax", line: 2 });
  expect(await validateMermaid("er", samples.sequence)).toMatchObject({ ok: false, reason: "kind" });
});

test("frontmatter 는 config 든 title 만이든 거절하고, 정상 글은 그대로 통과한다", async () => {
  const body = "flowchart TD\n A-->B";
  const config = "---\nconfig:\n  theme: forest\n  themeCSS: '.node rect{fill:red}'\n---\n" + body;
  const title = "---\ntitle: 주문 흐름\n---\n" + body;
  for (const text of [config, title, "\n\n" + config, "﻿" + config, "  " + title, "﻿" + title]) {
    expect(await validateMermaid("flowchart", text)).toEqual({ ok: false, reason: "directive" });
  }
  expect(await validateMermaid("flowchart", body)).toEqual({ ok: true, text: body });
  for (const [kind, text] of Object.entries(samples)) expect((await validateMermaid(kind as TextKind, text)).ok).toBe(true);
});

test("검사 뒤 전역이 남지 않는다", async () => {
  await validateMermaid("er", samples.er);
  expect(typeof (globalThis as { window?: unknown }).window).toBe("undefined");
  expect(typeof (globalThis as { document?: unknown }).document).toBe("undefined");
});
