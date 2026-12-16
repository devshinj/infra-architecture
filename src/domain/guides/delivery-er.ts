// 배달앱 — ⑤ 저장할 데이터(ER). 고객·가게·메뉴·주문·주문 메뉴·라이더와 관계.
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). order 는 SQL 예약어라 delivery_order 로 쓴다.
// 라이더 위치는 저장하지 않는다: 구성도 대본에서 위치는 위치 캐시에만 두고 DB 에 쓰지 않는다.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const DELIVERY_ER_ENTITY = {
  customer: "customer",
  store: "store",
  menu: "menu",
  order: "delivery_order",
  orderMenu: "order_menu",
  rider: "rider",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CORE = ['  customer ||--o{ delivery_order : "주문한다"', '  store ||--o{ delivery_order : "받는다"'];
const MENU = ['  store ||--o{ menu : "판다"', '  delivery_order ||--|{ order_menu : "담는다"', '  menu ||--o{ order_menu : "담긴다"'];
const RIDER = '  rider |o--o{ delivery_order : "배달한다"';
const RELATIONS = [...CORE, ...MENU, RIDER];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("customer", "int id PK"),
  ...entity("store", "int id PK"),
  ...entity("menu", "int id PK", "int store_id FK"),
  ...entity("rider", "int id PK"),
  ...entity("delivery_order", "int id PK", "int customer_id FK", "int store_id FK", "int rider_id FK"),
  ...entity("order_menu", "int id PK", "int order_id FK", "int menu_id FK"),
];

const FIELDS = [
  ...entity("customer", "int id PK", 'string phone "연락처"'),
  ...entity("store", "int id PK", 'string name "가게 이름"'),
  ...entity("menu", "int id PK", "int store_id FK", 'string name "메뉴 이름"', 'int price "지금 가격"'),
  ...entity("rider", "int id PK", 'string name "이름"'),
  ...entity(
    "delivery_order",
    "int id PK",
    "int customer_id FK",
    "int store_id FK",
    "int rider_id FK",
    'string status "주문 상태"',
    'string address "배달 주소"',
  ),
  ...entity("order_menu", "int id PK", "int order_id FK", "int menu_id FK", 'int quantity "수량"', 'int price "주문 때 가격"'),
];

export const DELIVERY_ER: TextGuideStage = {
  intro:
    "배달앱이 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(고객·가게·메뉴·주문·라이더)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 가게가 접수하면 조리와 배차가 함께 시작되게 했어요. 주고받는 순서에서는 주문 API 가 주문을 주문·가게 DB 에 저장하고, 라이더 위치는 위치 캐시에서 찾았어요. 상태 변화에서는 주문이 가게 접수·라이더 배정·배달 중·주문 취소 같은 상태를 거치게 했어요.",
  outro:
    "고객·가게·메뉴·주문·주문 메뉴·라이더를 저장하고 키로 이었어요. 배차 전에는 라이더가 비어 있고, 상태 변화의 상태는 주문의 상태 칸이 됐어요. 이걸로 배달앱 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "고객·가게와 배달 주문",
      example: "고객과 가게, 주문을 저장하고 고객도 가게도 주문을 여러 개 갖게 이어 줘",
      keywords: [
        ["고객", "customer"],
        ["가게", "store"],
        ["주문", "order"],
      ],
      text: lines(HEAD, ...CORE),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 배달 주문은 누가 시켰는지와 어느 가게가 받았는지로 찾아요. 고객도 가게도 주문을 여러 개 가지니 둘 다 1:N 이에요.",
      miss: "주문 한 건에는 시킨 사람과 받은 곳이 있어요. 무엇과 무엇을 저장하고 주문과 어떻게 이을까요?",
    },
    {
      id: "menu",
      goal: "가게 메뉴와 주문 메뉴",
      example: "가게마다 메뉴를 두고, 주문에 담긴 메뉴를 주문 메뉴로 따로 둬 줘",
      keywords: [["메뉴", "menu"]],
      text: lines(HEAD, ...CORE, ...MENU),
      say: "가게는 메뉴를 여럿 팔고, 주문 한 건에 메뉴가 여럿 들어가요. 주문과 메뉴는 다대다라 사이에 주문 메뉴를 둬요. 주문에는 메뉴가 하나 이상 있어야 해서 '하나 이상'으로 이어요.",
      miss: "고객은 한 가게에서 메뉴 여러 개를 한 번에 시켜요. 가게·메뉴·주문을 어떻게 이을까요?",
    },
    {
      id: "rider",
      goal: "배차 전에는 없는 라이더",
      example: "라이더를 저장하고, 배차 전에는 주문에 라이더가 없을 수 있게 이어 줘",
      keywords: [["라이더", "rider", "배달원", "기사"]],
      text: lines(HEAD, ...RELATIONS),
      say: "라이더 한 명은 주문을 여러 번 배달해요. 그런데 배차 전 주문에는 아직 라이더가 없어요. 그래서 주문 쪽에서 보면 라이더는 '없거나 하나'예요. 기호 |o 가 그 뜻이에요.",
      notes: [{ kind: "flow", text: "|| 는 정확히 하나, |o 는 없거나 하나예요. 상태 변화의 라이더 배정 전과 뒤가 이 기호 하나에 담겨요." }],
      miss: "상태 변화에서 라이더 배정은 가게 접수 뒤에 왔어요. 그 전의 주문에는 라이더가 있나요? 그걸 어떻게 이을까요?",
    },
    {
      id: "keys",
      goal: "배달 주문을 찾고 잇는 키",
      example: "엔티티마다 id 를 기본 키로 두고 외래 키로 서로 이어 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 바뀌지 않는 id 를 기본 키로 두고, 여럿 쪽이 하나 쪽의 id 를 외래 키로 가져요. 주문은 고객·가게·라이더 세 id 를 가져요. 라이더 id 는 배차 전에는 비어 있어요.",
      miss: "가게 이름은 바뀌고 같은 이름도 있을 수 있어요. 각 줄을 무엇으로 콕 집어 찾고, 관계는 무엇으로 이을까요?",
    },
    {
      id: "fields",
      goal: "주문·담긴 메뉴에 남길 값",
      example: "주문에는 상태와 배달 주소를, 담긴 품목에는 그때 가격과 수량을 칸으로 넣어 줘",
      keywords: [["상태", "주소", "가격", "수량", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "주문은 상태 변화에서 정한 상태를 가져요. 주문 메뉴에는 나중에 가게가 값을 바꿔도 그대로 남아야 할 값을 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "주문의 상태 칸에는 상태 변화에서 정한 상태가 들어가요. 메뉴 가격은 가게가 바꾸니 주문 메뉴에 그때 가격을 남겨요. 라이더의 지금 위치는 여기 두지 않고 위치 캐시에만 둬요.",
      notes: [{ kind: "caution", text: "라이더 위치는 몇 초마다 바뀌어 DB 에 쓰면 쓰기를 감당하기 어려워요. 위치 캐시에 최신 값 하나만 두고, 필요하면 배달 기록만 따로 남겨요." }],
      miss: "상태 변화에서 정한 상태, 그리고 가게가 나중에 바꿔도 곤란하지 않아야 할 값을 떠올려 보세요.",
    },
  ],
};
