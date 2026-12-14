import type { KindRules } from "./index";

export const erRules: KindRules = {
  summary:
    "엔터티 이름은 영문 소문자·밑줄(`order_item`)로 쓰고, 관계는 `a ||--o{ b : \"글\"` 꼴이다. 칸 수: `||` 정확히 하나, `o|` 없거나 하나, `}o` 없거나 여럿, `}|` 하나 이상. 속성은 `entity { 타입 이름 PK }` 안에 한 줄씩 쓴다.",
  example: [
    "erDiagram",
    '  customer ||--o{ shop_order : "주문한다"',
    '  shop_order ||--|{ order_item : "포함한다"',
    "  customer {",
    "    int id PK",
    '    string name "이름"',
    "  }",
    "  shop_order {",
    "    int id PK",
    "    int customer_id FK",
    "  }",
  ].join("\n"),
  musts: [
    "한글이나 특수문자가 든 이름은 큰따옴표로 감싼다",
    "엔터티 이름은 영문 소문자와 밑줄만 쓰고 한글 이름은 속성 주석이나 관계 글로 적는다",
    "관계는 `a ||--o{ b : \"글\"` 꼴이고 `:` 뒤 글은 반드시 있어야 하며 큰따옴표로 감싼다",
    "속성은 `타입 이름` 순서로 쓴다(타입이 먼저). 키는 `PK`·`FK`·`UK` 뒤에 쓰고, 주석은 마지막에 큰따옴표로 쓴다",
    "속성 타입에 `(`·`)`·`,` 를 쓰지 않는다(`varchar(20)` 대신 `string`)",
  ],
};
