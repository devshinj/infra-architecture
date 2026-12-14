import type { KindRules } from "./index";

export const sequenceRules: KindRules = {
  summary:
    "참여자를 `participant id as 이름` 으로 먼저 선언하고, 메시지는 `보내는id->>받는id: 내용` 한 줄씩 쓴다. 답장은 `-->>`, 분기는 `alt 조건 … else … end`, 반복은 `loop … end`, 참고 글은 `Note over a,b: 글`.",
  example: [
    "sequenceDiagram",
    "  participant user as 사용자",
    "  participant web as 웹 서버",
    "  participant db as 데이터베이스",
    "  user->>web: 주문 요청",
    "  web->>db: 재고 조회",
    "  db-->>web: 재고 있음",
    "  alt 재고 있음",
    "    web-->>user: 주문 완료",
    "  else 재고 없음",
    "    web-->>user: 품절 안내",
    "  end",
  ].join("\n"),
  musts: [
    "큰따옴표를 쓰지 않는다. 참여자는 `participant id as 이름`, 메시지는 `a->>b: 내용` 그대로 쓴다",
    "참여자는 먼저 선언하고, 메시지에서는 id 만 쓴다",
    "메시지 화살표는 `->>`(요청)·`-->>`(답장)만 쓰고 `:` 뒤에 내용을 쓴다. 내용에 `;` 와 `#` 는 쓰지 않는다",
    "`alt`·`loop`·`opt`·`par` 는 반드시 `end` 로 닫는다. `else` 는 `alt` 안에서만 쓴다",
    "`Note` 는 `Note over a,b: 글` 또는 `Note right of a: 글` 꼴만 쓴다",
  ],
};
