import { expect, test } from "vitest";

import {
  DIAGRAM_KINDS,
  defaultDiagramName,
  emptyTextState,
  engineOf,
  isDiagramKind,
  isTextState,
  kindDef,
  lineSummary,
} from "@/domain/diagramKinds";
import { emptyState } from "@/domain/types";

test("종류 목록은 순서가 정해져 있다", () => {
  expect(DIAGRAM_KINDS.map((k) => k.kind)).toEqual(["infra", "sequence", "flowchart", "class", "state", "er"]);
  expect(kindDef("state").header).toBe("stateDiagram-v2");
  expect(kindDef("infra").header).toBeNull();
});

test("엔진과 기본 이름", () => {
  expect(engineOf("infra")).toBe("infra");
  expect(engineOf("er")).toBe("mermaid");
  expect(defaultDiagramName("infra")).toBe("새 구성도");
  expect(defaultDiagramName("sequence")).toBe("새 시퀀스");
  expect(defaultDiagramName("er")).toBe("새 ER");
});

test("isDiagramKind", () => {
  expect(isDiagramKind("class")).toBe(true);
  expect(isDiagramKind("pie")).toBe(false);
  expect(isDiagramKind(undefined)).toBe(false);
});

test("lineSummary 는 줄 묶음 차이로 센다", () => {
  expect(lineSummary("a\nb", "a\nb\nc\nd\ne")).toBe("3줄 추가");
  expect(lineSummary("a\nb\nc", "a\nx")).toBe("1줄 추가, 2줄 삭제");
  expect(lineSummary("a\nb", "a")).toBe("1줄 삭제");
  expect(lineSummary("a", "a")).toBe("");
});

test("텍스트 상태", () => {
  expect(isTextState({ format: "mermaid", text: "" })).toBe(true);
  expect(isTextState(emptyState())).toBe(false);
  expect(emptyTextState()).toEqual({ format: "mermaid", text: "" });
});
