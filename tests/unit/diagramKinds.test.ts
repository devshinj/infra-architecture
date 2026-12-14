import { expect, test } from "vitest";

import {
  DIAGRAM_KINDS,
  defaultDiagramName,
  emptyTextState,
  engineOf,
  freeDiagramName,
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

test("freeDiagramName: 기본 이름이 비어 있으면 그대로, 있으면 2, 3, … 을 붙인다", () => {
  expect(freeDiagramName("sequence", [])).toBe("새 시퀀스");
  expect(freeDiagramName("sequence", ["운영", "새 시퀀스 2"])).toBe("새 시퀀스");
  expect(freeDiagramName("sequence", ["새 시퀀스"])).toBe("새 시퀀스 2");
  expect(freeDiagramName("sequence", ["새 시퀀스", "새 시퀀스 2", "새 시퀀스 4"])).toBe("새 시퀀스 3");
  expect(freeDiagramName("infra", ["새 구성도"])).toBe("새 구성도 2");
});

test("freeDiagramName: 서버 겹침 검사처럼 대소문자와 앞뒤 공백을 무시한다", () => {
  expect(freeDiagramName("er", ["새 er"])).toBe("새 ER 2");
  expect(freeDiagramName("er", ["  새 ER  ", "새 Er 2"])).toBe("새 ER 3");
});
