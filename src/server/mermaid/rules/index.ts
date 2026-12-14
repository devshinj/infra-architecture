import { kindDef, type TextKind } from "@/domain/diagramKinds";

import { classRules } from "./class";
import { erRules } from "./er";
import { flowchartRules } from "./flowchart";
import { sequenceRules } from "./sequence";
import { stateRules } from "./state";

export interface KindRules {
  /** 자주 쓰는 문법 요약 */
  summary: string;
  /** 머리말로 시작하는 짧은 예시(검사를 통과한다) */
  example: string;
  /** 지킬 것. 공통 세 줄 뒤에 종류별 줄이 붙는다 */
  musts: string[];
}

/**
 * 모든 종류에 공통으로 붙는 지킬 것. 큰따옴표 규칙은 종류마다 다르다(Mermaid 가 따옴표를 떼는 곳이 다르다):
 * 플로우·ER 은 감싸고, 시퀀스는 쓰지 않고, 상태·클래스는 이름에만 쓴다. 각 종류 파일에 둔다.
 */
const COMMON_MUSTS = [
  "id 는 영문 소문자·숫자·밑줄만 쓴다",
  "%%{ }%% 지시문과 style·classDef·click 줄을 쓰지 않는다",
  "첫 줄(머리말)을 바꾸지 않는다",
];

const withCommon = (r: KindRules): KindRules => ({ ...r, musts: [...COMMON_MUSTS, ...r.musts] });

export const RULES: Record<TextKind, KindRules> = {
  sequence: withCommon(sequenceRules),
  flowchart: withCommon(flowchartRules),
  class: withCommon(classRules),
  state: withCommon(stateRules),
  er: withCommon(erRules),
};

/** 프롬프트와 MCP 안내서가 같이 쓰는 글. 3,000자 이하. */
export function rulesText(kind: TextKind): string {
  const r = RULES[kind];
  const def = kindDef(kind);
  return [
    `[${def.labelKo} 작성 규칙] 첫 줄은 \`${def.header}\`${kind === "flowchart" ? " 뒤에 방향(TD·LR)" : ""}.`,
    r.summary,
    "지킬 것:",
    ...r.musts.map((m) => `- ${m}`),
    "예시:",
    "```",
    r.example,
    "```",
  ].join("\n");
}
