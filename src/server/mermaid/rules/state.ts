import type { KindRules } from "./index";

export const stateRules: KindRules = {
  summary:
    "상태는 `state \"이름\" as id` 로 선언한다. 전이는 `a --> b : 사건`(따옴표 없이), 시작·끝은 `[*]`. 안에 상태를 담으려면 `state id { … }`, 선택은 `state id <<choice>>`.",
  example: [
    "stateDiagram-v2",
    '  state "대기" as waiting',
    '  state "결제 중" as paying',
    '  state "완료" as done',
    "  [*] --> waiting",
    "  waiting --> paying : 주문",
    "  paying --> done : 승인",
    "  paying --> waiting : 거절",
    "  done --> [*]",
  ].join("\n"),
  musts: [
    "첫 줄은 `stateDiagram-v2` 로 쓴다(`stateDiagram` 아님)",
    "한글 이름은 `state \"이름\" as id` 로만 붙인다. 전이 글은 `a --> b : 글` 로 따옴표 없이 쓴다",
    "한글 이름 상태는 먼저 선언하고, 전이에서는 id 만 쓴다",
    "시작·끝은 `[*]` 이고 한 줄에 `[*] --> id` 또는 `id --> [*]` 꼴로만 쓴다",
    "전이 글 안에 `:` 를 넣지 않는다",
    "`state id { … }` 는 반드시 `}` 로 닫는다",
  ],
};
