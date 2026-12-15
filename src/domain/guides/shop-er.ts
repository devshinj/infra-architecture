// 대형 쇼핑몰 — ⑤ 저장할 데이터(ER). 회원·상품·주문·주문 항목·결제·배송과 관계.
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). order 는 SQL 예약어라 shop_order 로 쓴다.
// 앞 단계와 이어지게: 업무 흐름의 장바구니 → 주문 항목, 로그인한 고객 → 회원, 상태 변화의 상태 → 주문의 status 칸.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험과 다른 단계가 이 이름으로 찾는다. */
export const SHOP_ER_ENTITY = {
  member: "member",
  product: "product",
  order: "shop_order",
  orderItem: "order_item",
  payment: "payment",
  delivery: "delivery",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const MEMBER_ORDER = '  member ||--o{ shop_order : "주문한다"';
const ITEMS = ['  shop_order ||--|{ order_item : "담는다"', '  product ||--o{ order_item : "담긴다"'];
const PAYMENT = '  shop_order ||--o| payment : "결제한다"';
const DELIVERY = '  shop_order ||--o| delivery : "배송한다"';
const RELATIONS = [MEMBER_ORDER, ...ITEMS, PAYMENT, DELIVERY];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("member", "int id PK"),
  ...entity("product", "int id PK"),
  ...entity("shop_order", "int id PK", "int member_id FK"),
  ...entity("order_item", "int id PK", "int order_id FK", "int product_id FK"),
  ...entity("payment", "int id PK", "int order_id FK"),
  ...entity("delivery", "int id PK", "int order_id FK"),
];

const FIELDS = [
  ...entity("member", "int id PK", 'string name "이름"'),
  ...entity("product", "int id PK", 'string name "상품 이름"', 'int price "지금 가격"'),
  ...entity("shop_order", "int id PK", "int member_id FK", 'string status "주문 상태"', 'datetime ordered_at "주문 시각"'),
  ...entity("order_item", "int id PK", "int order_id FK", "int product_id FK", 'int quantity "수량"', 'int price "주문 때 가격"'),
  ...entity("payment", "int id PK", "int order_id FK", 'int amount "결제 금액"', 'string approval_no "승인 번호"'),
  ...entity("delivery", "int id PK", "int order_id FK", 'string address "받는 주소"', 'string tracking_no "송장 번호"'),
];

export const SHOP_ER: TextGuideStage = {
  intro:
    "대형 쇼핑몰이 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(회원·주문·결제·배송)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 로그인한 고객이 장바구니의 상품 여럿을 한 번에 주문하게 했어요. 주고받는 순서에서는 주문 API 가 주문을 주문·회원 DB 에 저장하고 PG사의 승인을 받았어요. 상태 변화에서는 주문이 결제 대기·결제 완료·배송 중·주문 취소·환불 같은 상태를 거치게 했어요.",
  outro:
    "회원·상품·주문·주문 항목·결제·배송을 저장하고 키로 이었어요. 업무 흐름의 장바구니는 주문 항목이, 상태 변화의 상태는 주문의 상태 칸이 됐어요. 이걸로 대형 쇼핑몰 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "가장 먼저 저장할 것",
      example: "회원과 주문을 저장하고, 회원 한 명이 주문을 여러 번 하게 이어 줘",
      keywords: [
        ["회원", "고객", "member"],
        ["주문", "order"],
      ],
      text: lines(HEAD, MEMBER_ORDER),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 업무 흐름에서 로그인한 고객이 회원이고, 회원 한 명은 주문을 여러 번 하니 1:N 으로 이어요.",
      miss: "주문이 남으려면 누가 했는지도 남아야 해요. 어떤 둘을 먼저 저장하고 어떻게 이을까요?",
    },
    {
      id: "items",
      goal: "주문 항목과 상품",
      example: "주문 안에 주문 항목을 두고, 각 항목을 상품과 이어 줘",
      keywords: [
        ["항목", "order_item", "품목", "라인"],
        ["상품", "product", "물건"],
      ],
      text: lines(HEAD, MEMBER_ORDER, ...ITEMS),
      say: "장바구니로 상품 여럿을 한 번에 주문하니 주문과 상품은 다대다예요. 그래서 사이에 주문 항목을 두고, 주문 1:N 주문 항목과 상품 1:N 주문 항목 둘로 나눠요.",
      miss: "업무 흐름의 장바구니를 떠올려 보세요. 주문 한 건에 상품이 여럿이면 둘 사이에 무엇이 필요할까요?",
    },
    {
      id: "payment",
      goal: "결제 기록",
      example: "주문 하나에 결제를 하나 두고, 결제 전에는 없을 수 있게 해 줘",
      keywords: [["결제", "payment", "지불"]],
      text: lines(HEAD, MEMBER_ORDER, ...ITEMS, PAYMENT),
      say: "결제는 PG사와 주고받은 기록이라 주문과 따로 저장해요. 주문 하나에 결제 하나지만, 결제 대기 동안은 아직 없을 수 있어 '없거나 하나'로 이어요.",
      miss: "주고받는 순서에서 PG사의 승인을 받았어요. 그 결과는 어디에, 주문과 어떤 관계로 남길까요?",
    },
    {
      id: "delivery",
      goal: "배송 정보",
      example: "주문마다 배송 정보를 하나씩 따로 둬 줘",
      keywords: [["배송", "delivery", "택배"]],
      text: lines(HEAD, ...RELATIONS),
      say: "받는 주소·송장 번호 같은 배송 정보는 결제와 채우는 때도, 채우는 사람도 달라서 따로 둬요. 주문 하나에 배송 하나이고, 결제 전에는 아직 없어요.",
      miss: "상태 변화에서 결제 뒤에 이어지던 일이 있었죠. 그 일에 필요한 정보는 어디에 둘까요?",
    },
    {
      id: "keys",
      goal: "무엇으로 찾고 잇나",
      example: "엔티티마다 id 를 기본 키로 두고 외래 키로 서로 이어 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 바뀌지 않는 id 를 기본 키로 두고, 여럿 쪽이 하나 쪽의 id 를 외래 키로 가져요. 그래서 주문 항목은 주문과 상품의 id 를 둘 다 가져요.",
      miss: "이름은 겹치거나 바뀔 수 있어요. 각 줄을 무엇으로 콕 집어 찾고, 관계는 무엇으로 이을까요?",
    },
    {
      id: "fields",
      goal: "주문·주문 항목에 칸으로 남길 값",
      example: "주문에는 상태를, 주문 항목에는 주문할 때의 가격과 수량을 넣어 줘",
      keywords: [["가격", "상태", "금액", "주소", "수량", "속성", "컬럼"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "주문은 상태 변화에서 정한 상태를 가져요. 주문 항목에는 나중에 상품 가격이 바뀌어도 그대로 남아야 할 값을 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "주문의 상태 칸에는 상태 변화에서 정한 상태가 들어가요. 상품 가격은 바뀌니 주문 항목에 그때 가격을 따로 남겨야 지난 주문 금액이 변하지 않아요.",
      notes: [{ kind: "caution", text: "결제에는 PG사가 준 승인 번호를 남겨요. 환불하거나 금액을 맞춰 볼 때 이 번호로 찾아요." }],
      miss: "상태 변화에서 정한 상태, 그리고 나중에 바뀌면 곤란한 값을 떠올려 보세요. 무엇을 칸으로 남길까요?",
    },
  ],
};
