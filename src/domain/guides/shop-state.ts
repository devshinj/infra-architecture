// 대형 쇼핑몰 — ④ 상태 변화(상태). 주문 한 건이 거치는 상태와 취소·환불 갈래.
// 주고받는 순서와 맞춘다: 주문 API 가 주문을 저장하면 주문 접수, 재고를 잡으면 결제 대기,
// 결제가 실패하면 재고를 풀고 주문 접수로 돌아간다. 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const RECEIVED = '  state "주문 접수" as received';
const PAYMENT = ['  state "결제 대기" as awaiting_payment', '  state "결제 완료" as paid'];
const DELIVERY = ['  state "배송 준비" as preparing', '  state "배송 중" as shipping', '  state "배송 완료" as delivered'];
const CANCELLED = '  state "주문 취소" as cancelled';
const REFUNDED = '  state "환불" as refunded';

const START = "  [*] --> received";
const PAY_MOVES = [
  "  received --> awaiting_payment : 재고 예약됨",
  "  awaiting_payment --> paid : 결제 승인",
  "  awaiting_payment --> received : 결제 실패",
];
const DELIVERY_MOVES = [
  "  paid --> preparing : 포장 시작",
  "  preparing --> shipping : 택배 출발",
  "  shipping --> delivered : 고객 수령",
  "  delivered --> [*]",
];
const CANCEL_MOVES = [
  "  received --> cancelled : 재고 없음",
  "  awaiting_payment --> cancelled : 고객 취소",
  "  cancelled --> [*]",
];

export const SHOP_STATE: TextGuideStage = {
  intro:
    "대형 쇼핑몰의 주문 한 건이 처음 생겨서 끝날 때까지 어떤 상태를 거치는지 정해요. 고객 문의에 답하고, 취소를 받을지 말지 판단하는 기준이 이 상태예요.",
  recap:
    "업무 흐름에서 주문은 재고 확인 → 결제 → 완료 알림 순서로 정했어요. 주고받는 순서에서는 주문 API 가 주문을 먼저 저장하고 재고를 예약한 뒤 결제 대행사의 승인을 기다리며, 결제가 실패하면 재고 예약을 되돌리기로 했어요.",
  outro:
    "주문이 주문 접수 → 결제 대기 → 결제 완료 → 배송 준비 → 배송 중 → 배송 완료로 가고, 결제 전에는 주문 취소, 결제 뒤 배송 전에는 환불로 갈 수 있게 정했어요. 다음 단계(저장할 데이터)에서는 이 상태를 어디에 남길지 정해요.",
  steps: [
    {
      id: "received",
      goal: "주문의 첫 상태",
      example: "주문이 들어오면 주문 접수 상태로 시작하게 해 줘",
      keywords: [["접수", "들어오", "들어온", "생성", "만들어지", "처음 상태", "첫 상태"]],
      text: lines(HEAD, RECEIVED, START),
      say: "상태는 '이 주문이 지금 어디까지 왔나'를 한 낱말로 답하는 거예요. 주문 API 가 주문을 주문 DB 에 저장하는 순간이 첫 상태, 주문 접수예요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "주문이 막 생겼을 때를 뭐라고 부를지 정해 보세요. 주문 API 가 주문을 처음 저장한 때예요.",
    },
    {
      id: "payment",
      goal: "결제 대기와 결제 완료",
      example: "재고를 잡으면 결제 대기, 결제가 승인되면 결제 완료로 넘어가게 해 줘",
      keywords: [["결제"], ["대기", "완료", "승인", "기다"]],
      text: lines(HEAD, RECEIVED, ...PAYMENT, START, ...PAY_MOVES),
      say: "결제는 밖의 결제 대행사 답을 기다려야 해서, 재고를 잡아 둔 채 기다리는 결제 대기를 따로 둬요. 결제가 실패하면 재고를 풀고 주문 접수로 돌아가 다시 시도해요.",
      miss: "주문 접수 다음은 돈을 받는 일이에요. 답을 기다리는 동안과 돈을 받은 뒤를 나눠 생각해 보세요.",
    },
    {
      id: "delivery",
      goal: "배송 상태 나누기",
      example: "그다음 배송 준비, 배송 중, 배송 완료 순서로 가게 해 줘",
      keywords: [["배송", "택배", "발송"], ["준비", "배송 중", "배송중", "완료", "출발", "도착", "수령"]],
      text: lines(HEAD, RECEIVED, ...PAYMENT, ...DELIVERY, START, ...PAY_MOVES, ...DELIVERY_MOVES),
      say: "결제 뒤의 일은 배송 상태로 나눠요. 고객 문의 대부분이 '내 주문 어디쯤이에요?'라서, 배송 준비·배송 중·배송 완료를 나눠 둬야 바로 답할 수 있어요.",
      miss: "돈을 받은 뒤 상품이 고객 손에 닿기까지를 떠올려 보세요. 고객은 어디쯤인지 궁금해해요.",
    },
    {
      id: "cancel",
      goal: "결제 전 취소",
      example: "결제 전에는 고객이 취소하면 주문 취소가 되게 해 줘",
      keywords: [["취소", "그만"], ["결제 전", "결제전", "결제하기 전", "대기", "접수", "재고 없"]],
      text: lines(HEAD, RECEIVED, ...PAYMENT, ...DELIVERY, CANCELLED, START, ...PAY_MOVES, ...DELIVERY_MOVES, ...CANCEL_MOVES),
      say: "취소는 '어느 상태에서 할 수 있나'가 핵심이에요. 결제 전에는 돈이 오가지 않았으니 바로 주문 취소로 끝내요. 주문 접수에서 재고가 없을 때도 취소로 가요.",
      miss: "아직 돈을 받기 전에 고객이 마음을 바꾸면 주문은 어디로 가야 할까요?",
    },
    {
      id: "refund",
      goal: "결제 뒤 취소는 환불",
      example: "결제한 뒤에 취소하면 환불로 가게 하고, 배송이 시작되면 취소는 못 하게 해 줘",
      keywords: [["환불", "돌려주", "돌려 주", "돈을 돌려"]],
      text: lines(
        HEAD,
        RECEIVED,
        ...PAYMENT,
        ...DELIVERY,
        CANCELLED,
        REFUNDED,
        START,
        ...PAY_MOVES,
        ...DELIVERY_MOVES,
        ...CANCEL_MOVES,
        "  paid --> refunded : 고객 취소",
        "  preparing --> refunded : 고객 취소",
        "  refunded --> [*]",
      ),
      say: "결제 뒤 취소는 돈을 돌려줘야 해서 환불로 따로 둬요. 배송이 시작되면 상품이 이미 떠났으니 취소 화살표를 그리지 않아요. 그 뒤는 반품이라는 다른 일이에요.",
      notes: [{ kind: "caution", text: "환불은 결제 대행사에 결제 취소를 요청해야 끝나요. 그래서 결제 때 받은 승인 번호를 남겨 둬야 해요." }],
      miss: "이미 돈을 받은 뒤 취소하면 바로 끝낼 수 없어요. 무엇을 해 줘야 하고, 언제까지 받아 줄까요?",
    },
  ],
};
