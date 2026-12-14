import type { KindRules } from "./index";

export const classRules: KindRules = {
  summary:
    "클래스는 `class Id[\"이름\"] { … }` 안에 `+필드: 타입`, `+메서드()` 를 한 줄씩 쓴다. 관계는 `A <|-- B`(상속), `A *-- B`(합성), `A o-- B`(집합), `A --> B`(연관), `A ..> B`(의존) 이고 `: 글` 로 이름을 붙인다(따옴표 없이). 양끝 수는 `A \"1\" *-- \"many\" B`.",
  example: [
    "classDiagram",
    '  class order["주문"] {',
    "    +id: string",
    "    +total: int",
    "    +pay()",
    "  }",
    '  class item["주문 상품"] {',
    "    +name: string",
    "  }",
    '  order "1" *-- "many" item : 포함',
    "  order <|-- gift_order",
  ].join("\n"),
  musts: [
    "클래스 id 는 영문으로 쓴다. 한글 이름은 `class id[\"이름\"]`, 관계 양끝 수는 `\"1\"` 처럼 따옴표, 관계 글은 `: 글` 로 따옴표 없이 쓴다",
    "멤버는 클래스 `{ }` 안에 한 줄에 하나씩 쓰고, 메서드는 `이름()` 처럼 괄호를 붙인다",
    "제네릭은 `~T~` 꼴로 쓰고 `<T>` 꼴은 쓰지 않는다",
    "상속은 `부모 <|-- 자식` 방향으로 쓴다(화살촉이 부모 쪽)",
    "관계 글에 `{` `}` 를 넣지 않는다",
  ],
};
