// 배달앱 — ③ 주고받는 순서(시퀀스). 가게가 접수한 주문에 라이더가 배정되기까지 시스템 안에서 오가는 순서.
// 참여자 이름은 구성도 배달앱 대본과 같게 쓴다(가게 앱·주문 API·주문·가게 DB·주문 이벤트·배차 서비스·위치 캐시·라이더 앱).
// 시퀀스 글에는 큰따옴표를 쓰지 않는다(rules/sequence.ts). 메시지 내용에 `;`·`#` 를 넣지 않는다.
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const ACTORS = [
  "sequenceDiagram",
  "  participant store as 가게 앱",
  "  participant api as 주문 API",
  "  participant db as 주문·가게 DB",
  "  participant event as 주문 이벤트",
  "  participant dispatch as 배차 서비스",
  "  participant geo as 위치 캐시",
];
const ACCEPT = ["  store->>api: 주문 접수", "  api->>db: 접수로 바꾸기"];
const REPLY = "  api-->>store: 접수됨";
const EVENT = "  api->>event: 접수 이벤트 내기";
const CONSUME = ["  dispatch->>event: 접수 이벤트 받아 가기", "  dispatch->>db: 아직 배차 전인지 확인"];
const FIND = [
  "  dispatch->>geo: 가게 주변 라이더 찾기",
  "  geo-->>dispatch: 가까운 라이더 목록",
  "  dispatch->>event: 배차 제안 이벤트 내기",
  "  Note over event: 알림 워커가 라이더 앱에 푸시",
];

export const DELIVERY_SEQUENCE: TextGuideStage = {
  intro:
    "배달앱에서 가게가 주문을 접수한 뒤 라이더가 배정되기까지 시스템 안에서 무엇이 오가는지 정해요. 누가 누구를 직접 부르고, 무엇을 이벤트로 알리는지가 이 단계의 핵심이에요.",
  recap:
    "업무 흐름에서 가게가 접수하면 조리와 배차가 함께 시작되고, 라이더가 수락하지 않으면 범위를 넓혀 다시 찾기로 했어요. 시스템 구성에서는 주문 API 와 주문·가게 DB 를 두고, 상태가 바뀌면 주문 이벤트를 내어 알림 큐·배차 큐가 받게 했어요. 라이더 위치는 위치 캐시에 둬요.",
  outro:
    "가게 앱의 접수를 주문 API 가 저장하고 주문 이벤트 하나만 낸 뒤, 배차 서비스가 그 이벤트를 받아 위치 캐시에서 주변 라이더를 찾고, 먼저 수락한 라이더 한 명만 배정하는 순서를 정했어요. 다음 단계(상태 변화)에서는 그사이 주문이 거치는 상태를 정해요.",
  steps: [
    {
      id: "actors",
      goal: "접수·배차에 참여하는 쪽",
      example: "참여자로 가게 앱, 주문 API, 주문·가게 DB, 주문 이벤트, 배차 서비스, 위치 캐시를 세워 줘",
      keywords: [["참여", "등장", "participant", "세워", "출연"]],
      text: lines(...ACTORS),
      say: "주고받는 순서는 누가 나오는지부터 정해요. 접수를 받는 주문 API 와 저장하는 주문·가게 DB, 소식을 퍼뜨리는 주문 이벤트, 라이더를 고르는 배차 서비스와 위치 캐시가 나와요.",
      miss: "가게가 접수한 뒤 라이더가 정해지기까지 누가 필요할까요? 가게 앱부터 시작해 관여하는 쪽을 차례로 말해 보세요.",
    },
    {
      id: "accept",
      goal: "가게 접수를 저장하고 답하기",
      example: "가게 앱이 접수하면 주문 API 가 주문·가게 DB 에 접수로 바꾸고 답하게 해 줘",
      keywords: [["접수"], ["저장", "바꾸", "답", "db"]],
      text: lines(...ACTORS, ...ACCEPT, REPLY),
      say: "가게가 접수 버튼을 누르면 주문 API 가 주문 상태를 접수로 바꿔 주문·가게 DB 에 저장하고 바로 답해요. 가게 태블릿은 저장이 끝났다는 답만 기다리고, 배차는 기다리지 않아요.",
      miss: "가게가 접수 버튼을 눌렀어요. 그 요청을 누가 받아서 어디에 남기고, 가게에 무엇을 돌려줄까요?",
    },
    {
      id: "event",
      goal: "배차는 이벤트로 알린다",
      example: "주문 API 는 배차를 직접 부르지 않고 접수 이벤트 하나만 내게 해 줘",
      keywords: [["이벤트"], ["내게", "내고", "내기", "발행", "알리", "퍼뜨"]],
      text: lines(...ACTORS, ...ACCEPT, EVENT, REPLY),
      say: "주문 API 는 배차 서비스를 직접 부르지 않고 접수 이벤트 하나만 내요. 고객 알림·배차처럼 이 소식이 필요한 쪽이 각자 받아 가요. 받는 쪽이 늘어도 주문 API 는 고칠 게 없어요.",
      notes: [{ kind: "link", text: "이벤트는 저장이 끝난 뒤에 내요. 저장 전에 내면 배차 서비스가 DB 에 아직 없는 접수를 볼 수 있어요." }],
      miss: "접수 뒤에는 고객 알림도, 배차도 시작돼야 해요. 주문 API 가 그 쪽들을 하나하나 부를까요?",
    },
    {
      id: "consume",
      goal: "배차 서비스가 이벤트를 받아 시작",
      example: "배차 서비스가 접수 이벤트를 받아 가서 아직 배차 전인지 확인하게 해 줘",
      keywords: [
        ["배차 서비스", "배차서비스"],
        ["받아", "꺼내", "구독", "확인"],
      ],
      text: lines(...ACTORS, ...ACCEPT, EVENT, REPLY, ...CONSUME),
      say: "배차 서비스는 배차 큐에서 접수 이벤트를 받아 가요. 같은 이벤트가 두 번 올 수도 있어서, 먼저 주문·가게 DB 에서 이 주문이 아직 배차 전인지 확인하고 시작해요.",
      notes: [{ kind: "caution", text: "이벤트 대기열은 같은 메시지를 두 번 줄 수 있어요. 두 번 받아도 결과가 같게 만드는 것을 멱등이라고 해요." }],
      miss: "주문 이벤트가 나갔어요. 라이더를 고르는 쪽은 언제 무엇을 받아서 일을 시작할까요?",
    },
    {
      id: "find",
      goal: "위치 캐시에서 주변 라이더 찾기",
      example: "위치 캐시에서 가게 주변 라이더를 찾아 배차 제안을 보내게 해 줘",
      keywords: [["위치", "주변", "가까운"], ["라이더"]],
      text: lines(...ACTORS, ...ACCEPT, EVENT, REPLY, ...CONSUME, ...FIND),
      say: "배차 서비스는 위치 캐시에서 가게 반경 안의 라이더를 가까운 순으로 찾아요. 라이더 위치는 몇 초마다 바뀌어 DB 가 아니라 위치 캐시에만 둬요. 고른 라이더에게는 제안 이벤트로 푸시가 가요.",
      miss: "라이더를 고르려면 지금 가게 가까이에 누가 있는지 알아야 해요. 어디에서 찾을까요?",
    },
    {
      id: "confirm",
      goal: "먼저 수락한 라이더 한 명만",
      example: "라이더가 수락하면 먼저 수락한 한 명만 배정하고 나머지는 이미 배정됐다고 답해 줘",
      keywords: [["수락", "배정", "확정"]],
      text: lines(
        ...ACTORS,
        "  participant rider as 라이더 앱",
        ...ACCEPT,
        EVENT,
        REPLY,
        ...CONSUME,
        ...FIND,
        "  rider->>api: 배차 수락",
        "  api->>db: 배정 전일 때만 라이더 적기",
        "  alt 먼저 수락함",
        "    api-->>rider: 배차 확정",
        "  else 이미 배정됨",
        "    api-->>rider: 다른 라이더가 먼저 수락",
        "  end",
      ),
      say: "제안을 받은 라이더 둘이 거의 동시에 수락할 수 있어요. 주문 API 는 DB 에서 아직 배정 전일 때만 라이더를 적고, 늦게 온 수락에는 이미 배정됐다고 답해요. 한 주문에 라이더는 한 명이에요.",
      notes: [{ kind: "caution", text: "'배정 전이면 적기'를 읽기와 쓰기로 나누면 둘 다 통과할 수 있어요. 조건을 건 수정 한 번으로 확인과 기록을 함께 해요." }],
      miss: "제안을 받은 라이더 여럿이 동시에 수락하면 어떻게 될까요? 한 주문에 라이더는 몇 명이어야 하나요?",
    },
  ],
};
