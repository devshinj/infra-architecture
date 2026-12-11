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

test("동시에 처음 불러도 한 번만 준비한다", async () => {
  const [a, b] = await Promise.all([validateMermaid("er", samples.er), validateMermaid("state", samples.state)]);
  expect(a.ok).toBe(true);
  expect(b.ok).toBe(true);
});

test("다섯 종류 모두 통과한다", async () => {
  for (const [kind, text] of Object.entries(samples)) expect((await validateMermaid(kind as TextKind, text)).ok).toBe(true);
});

test("틀린 글과 다른 종류는 거절한다", async () => {
  expect(await validateMermaid("class", "classDiagram\n class {{{")).toMatchObject({ ok: false, reason: "syntax", line: 2 });
  expect(await validateMermaid("er", samples.sequence)).toMatchObject({ ok: false, reason: "kind" });
});

test("검사 뒤 전역이 남지 않는다", async () => {
  await validateMermaid("er", samples.er);
  expect(typeof (globalThis as { window?: unknown }).window).toBe("undefined");
  expect(typeof (globalThis as { document?: unknown }).document).toBe("undefined");
});
