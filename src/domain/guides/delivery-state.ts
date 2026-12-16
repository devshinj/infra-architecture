// 배달앱 — ④ 상태 변화(상태). 배달 주문 한 건이 결제돼서 배달이 끝날 때까지 거치는 상태.
// 업무 흐름·주고받는 순서와 맞춘다: 가게가 접수하면 가게 접수, 먼저 수락한 라이더가 배정되면 라이더 배정,
// 라이더가 배차를 취소하면 가게 접수로 돌아가 다시 찾는다. 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const PAID = '  state "결제 완료" as paid';
const ACCEPTED = '  state "가게 접수" as accepted';
const ASSIGNED = '  state "라이더 배정" as assigned';
const DELIVERY = ['  state "배달 중" as delivering', '  state "배달 완료" as delivered'];
const CANCELLED = '  state "주문 취소" as cancelled';

const START = "  [*] --> paid";
const ACCEPT_MOVE = "  paid --> accepted : 가게 접수";
const ASSIGN_MOVES = ["  accepted --> assigned : 라이더 수락", "  assigned --> accepted : 라이더 배차 취소"];
const DELIVERY_MOVES = ["  assigned --> delivering : 픽업", "  delivering --> delivered : 고객에게 전달", "  delivered --> [*]"];

export const DELIVERY_STATE: TextGuideStage = {
  intro:
    "배달앱의 주문 한 건이 결제돼서 배달이 끝날 때까지 어떤 상태를 거치는지 정해요. 고객·가게·라이더 세 앱이 같은 주문을 보며 '지금 무엇을 할 차례인가'를 아는 기준이 이 상태예요.",
  recap:
    "업무 흐름에서 가게가 접수하거나 거절하고, 접수하면 조리와 배차가 함께 시작돼 라이더가 픽업해 배달하게 했어요. 주고받는 순서에서는 주문 API 가 접수를 주문·가게 DB 에 저장하고 이벤트를 내며, 먼저 수락한 라이더 한 명만 배정하게 했어요.",
  outro:
    "주문이 결제 완료 → 가게 접수 → 라이더 배정 → 배달 중 → 배달 완료로 가고, 접수 전과 가게 사정이 생긴 때만 주문 취소로 가게 정했어요. 다음 단계(저장할 데이터)에서는 이 상태와 주문을 어디에 남길지 정해요.",
  steps: [
    {
      id: "paid",
      goal: "배달 주문의 첫 상태",
      example: "고객이 결제를 마치면 결제 완료 상태로 시작하게 해 줘",
      keywords: [["결제 완료", "결제완료", "첫 상태", "처음 상태", "결제가 끝", "결제를 마치"]],
      text: lines(HEAD, PAID, START),
      say: "상태는 '이 주문이 지금 어디까지 왔나'를 한 낱말로 답하는 거예요. 배달앱은 결제까지 끝나야 가게에 주문이 가니, 첫 상태는 결제 완료예요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "주문이 막 가게로 넘어갈 때를 뭐라고 부를지 정해 보세요. 고객은 이미 돈을 냈어요.",
    },
    {
      id: "accepted",
      goal: "가게 접수 상태",
      example: "가게가 접수 버튼을 누르면 가게 접수 상태로 넘어가게 해 줘",
      keywords: [["접수"]],
      text: lines(HEAD, PAID, ACCEPTED, START, ACCEPT_MOVE),
      say: "가게가 접수하면 가게 접수로 넘어가요. 이 상태부터 조리와 배차가 시작돼요. 세 앱 모두 이 한 낱말을 보고 고객은 기다리고, 가게는 조리하고, 배차 서비스는 라이더를 찾아요.",
      miss: "결제된 주문을 가게가 받아들였을 때를 뭐라고 부를까요?",
    },
    {
      id: "assigned",
      goal: "라이더 배정 상태",
      example: "라이더가 수락하면 라이더 배정으로 가고, 못 가게 되면 다시 찾게 해 줘",
      keywords: [["라이더"], ["배정", "수락", "배차"]],
      text: lines(HEAD, PAID, ACCEPTED, ASSIGNED, START, ACCEPT_MOVE, ...ASSIGN_MOVES),
      say: "라이더가 수락하면 라이더 배정이에요. 라이더도 사정이 생기면 배차를 취소할 수 있어서, 그때는 가게 접수로 돌아가 다시 라이더를 찾아요. 주문은 그대로 살아 있어요.",
      miss: "가게가 접수한 뒤 배달할 사람이 정해졌을 때, 그리고 그 사람이 못 가게 됐을 때를 생각해 보세요.",
    },
    {
      id: "delivering",
      goal: "배달 중과 배달 완료",
      example: "라이더가 음식을 픽업하면 배달 중, 고객에게 건네면 배달 완료로 가게 해 줘",
      keywords: [["배달 중", "배달중", "픽업", "건네", "배달 완료", "배달완료"]],
      text: lines(HEAD, PAID, ACCEPTED, ASSIGNED, ...DELIVERY, START, ACCEPT_MOVE, ...ASSIGN_MOVES, ...DELIVERY_MOVES),
      say: "라이더가 픽업하면 배달 중, 고객에게 건네면 배달 완료예요. 배달 중일 때만 고객 앱 지도에 라이더 위치를 보여 줘요. 상태가 화면에 무엇을 보일지도 정해요.",
      miss: "라이더가 정해진 뒤 음식이 고객 손에 닿기까지를 떠올려 보세요. 어디서 상태가 바뀔까요?",
    },
    {
      id: "cancel",
      goal: "배달 주문을 무를 수 있는 때",
      example: "가게가 거절하거나 고객이 바로 취소하면 주문 취소로 가게 해 줘",
      keywords: [["주문 취소", "주문취소", "거절", "고객 취소", "고객이 취소"]],
      text: lines(
        HEAD,
        PAID,
        ACCEPTED,
        ASSIGNED,
        ...DELIVERY,
        CANCELLED,
        START,
        ACCEPT_MOVE,
        ...ASSIGN_MOVES,
        ...DELIVERY_MOVES,
        "  paid --> cancelled : 가게 거절·고객 취소",
        "  accepted --> cancelled : 가게 사정 취소",
        "  cancelled --> [*]",
      ),
      say: "접수 전에는 가게가 거절하거나 고객이 바로 취소할 수 있어요. 접수 뒤에는 재료가 떨어진 것 같은 가게 사정 때만 취소해요. 라이더가 픽업한 뒤에는 음식이 떠나 취소 화살표가 없어요.",
      notes: [{ kind: "caution", text: "취소된 주문은 이미 결제가 끝났으니 PG사에 결제 취소를 요청해야 해요. 주문 취소가 되면 환불도 함께 처리해요." }],
      miss: "어느 상태까지는 주문을 무를 수 있을까요? 누가 무를 수 있는지도 함께 생각해 보세요.",
    },
  ],
};
