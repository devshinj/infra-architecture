import { expect, test } from "vitest";

import { SHARE_LIMITS, SHARE_MESSAGES, SHARE_TOKEN_RE, RECEIVED_PROJECT_NAME, countsOf } from "@/domain/share";
import { emptyState } from "@/domain/types";
import type { DiagramState } from "@/domain/types";

test("countsOf 인프라는 노드·연결·흐름 수를 센다", () => {
  const s = emptyState();
  s.nodes = { a: {}, b: {}, c: {} } as unknown as DiagramState["nodes"];
  s.edges = { e1: {}, e2: {} } as unknown as DiagramState["edges"];
  expect(countsOf("infra", s, 1)).toEqual({ nodes: 3, edges: 2, flows: 1, lines: 0 });
});

test("countsOf 글은 빈 줄을 뺀 줄 수만 센다", () => {
  expect(countsOf("sequence", { format: "mermaid", text: "a\nb\n\nc" }, 0)).toEqual({
    nodes: 0,
    edges: 0,
    flows: 0,
    lines: 3,
  });
});

test("상수", () => {
  expect(SHARE_LIMITS).toEqual({ ttlDays: 7, perDiagram: 10, maxBytes: 1_048_576, receivePerHour: 30 });
  expect(SHARE_TOKEN_RE.test("a".repeat(43))).toBe(true);
  expect(SHARE_TOKEN_RE.test("a".repeat(42))).toBe(false);
  expect(SHARE_TOKEN_RE.test("a".repeat(42) + "+")).toBe(false);
  expect(RECEIVED_PROJECT_NAME).toBe("받은 구성도");
  expect(SHARE_MESSAGES.unusable).toBe("만료됐거나 멈춘 링크예요. 보낸 사람에게 새 링크를 부탁해 주세요");
});
