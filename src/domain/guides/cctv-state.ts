// 영상관제시스템 — ④ 상태 변화(상태). 사건 한 건이 발견돼 끝날 때까지 거치는 상태.
// 업무 흐름·주고받는 순서와 맞춘다: 확인해 보니 아니면 오탐 종결, 실제 상황이면 경찰서 상황실에 알려 경찰 대응 중,
// 사건 영상이 나중에 필요하면 영상 보존. 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const DETECTED = '  state "이상 감지" as detected';
const CHECKING = ['  state "확인 중" as checking', '  state "오탐 종결" as false_alarm'];
const RESPONDING = '  state "경찰 대응 중" as responding';
const CLOSED = '  state "종결" as closed';
const PRESERVED = '  state "영상 보존" as preserved';

const START = "  [*] --> detected";
const CHECK_MOVES = ["  detected --> checking : 관제요원 배정", "  checking --> false_alarm : 이상 없음", "  false_alarm --> [*]"];
const RESPOND_MOVE = "  checking --> responding : 실제 상황 신고";
const CLOSE_MOVES = ["  responding --> closed : 조치 끝", "  closed --> [*]"];

export const CCTV_STATE: TextGuideStage = {
  intro:
    "영상관제시스템에서 사건 한 건이 발견돼 끝날 때까지 어떤 상태를 거치는지 정해요. 관제 일지를 쓰고, '그 사건 지금 어디까지 왔나요?'에 답하는 기준이 이 상태예요.",
  recap:
    "업무 흐름에서 사건은 실제 상황 확인 → 경찰서 상황실에 알리기 → 따라가기 → 영상 보존 순서로 정했어요. 주고받는 순서에서는 관제 PC 가 VMS 관리 서버에 사건을 등록해 번호를 받고, 일방향 전송 장비로 경찰서 상황실에 영상을 보냈어요.",
  outro:
    "사건이 이상 감지 → 확인 중 → 경찰 대응 중 → 종결로 가고, 확인해 보니 아니면 오탐 종결, 영상이 나중에 필요하면 영상 보존으로 가게 정했어요. 다음 단계(저장할 데이터)에서는 사건과 기록을 어디에 남길지 정해요.",
  steps: [
    {
      id: "detected",
      goal: "관제 사건의 첫 상태",
      example: "알람이 울리거나 관제요원이 발견하면 이상 감지 상태로 시작하게 해 줘",
      keywords: [["감지", "발견", "알람", "첫 상태", "처음 상태"]],
      text: lines(HEAD, DETECTED, START),
      say: "상태는 '이 사건이 지금 어디까지 왔나'를 한 낱말로 답하는 거예요. 알람이 울리거나 관제요원이 화면에서 이상한 것을 본 순간이 첫 상태, 이상 감지예요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "사건이 막 생겼을 때를 뭐라고 부를지 정해 보세요. 관제요원이 처음 알아챈 때예요.",
    },
    {
      id: "checking",
      goal: "확인 중과 오탐 종결",
      example: "관제요원이 영상을 확인하는 동안은 확인 중, 아무 일 없으면 오탐 종결로 가게 해 줘",
      keywords: [["확인", "오탐", "살펴"]],
      text: lines(HEAD, DETECTED, ...CHECKING, START, ...CHECK_MOVES),
      say: "확인 중을 따로 두면 누가 맡아 보고 있는 사건과 아직 아무도 안 본 사건이 갈려요. 아무 일 없으면 오탐 종결로 끝내요. 오탐도 상태로 남겨야 오탐이 잦은 카메라가 보여요.",
      miss: "감지된 것이 진짜 사건인지 관제요원이 보는 동안, 그리고 아니라고 밝혀졌을 때를 나눠 보세요.",
    },
    {
      id: "responding",
      goal: "경찰 대응 중",
      example: "실제 상황이면 경찰서 상황실에 알리고 경찰 대응 중으로 넘어가게 해 줘",
      keywords: [["경찰", "출동", "대응"]],
      text: lines(HEAD, DETECTED, ...CHECKING, RESPONDING, START, ...CHECK_MOVES, RESPOND_MOVE),
      say: "실제 상황이면 경찰서 상황실에 알리고, 경찰이 조치하는 동안은 경찰 대응 중이에요. 이 상태인 동안 관제요원은 주변 카메라로 따라가고, 협약 카메라 영상이 경찰서로 가요.",
      miss: "진짜 사건이라고 확인했어요. 누군가에게 알리고 그쪽이 움직이는 동안을 뭐라고 부를까요?",
    },
    {
      id: "closed",
      goal: "실제 사건의 종결",
      example: "상황이 끝나면 사건을 마무리하는 상태로 가게 해 줘",
      keywords: [["상황이 끝", "상황 끝", "조치가 끝", "조치 끝", "마무리", "해결"]],
      text: lines(HEAD, DETECTED, ...CHECKING, RESPONDING, CLOSED, START, ...CHECK_MOVES, RESPOND_MOVE, ...CLOSE_MOVES),
      say: "경찰이 조치를 마치면 종결로 끝내요. 오탐 종결과 따로 두는 까닭은 통계와 보고 때문이에요. 한 달에 실제 사건이 몇 건이었는지는 종결만 세면 돼요.",
      miss: "경찰 대응이 다 끝난 사건은 어디로 가야 할까요? 오탐과는 따로 세고 싶어요.",
    },
    {
      id: "preserved",
      goal: "사건 영상을 남기는 상태",
      example: "종결한 뒤 영상을 남겨 둬야 하면 영상 보존 상태로 가게 해 줘",
      keywords: [["보존", "반출", "보관", "지워지지"]],
      text: lines(
        HEAD,
        DETECTED,
        ...CHECKING,
        RESPONDING,
        CLOSED,
        PRESERVED,
        START,
        ...CHECK_MOVES,
        RESPOND_MOVE,
        ...CLOSE_MOVES,
        "  closed --> preserved : 영상 보존 요청",
        "  preserved --> [*]",
      ),
      say: "녹화 영상은 보관 기간이 지나면 지워져요. 경찰이 나중에 반출을 요청할 수 있는 사건은 영상 보존으로 옮겨 자동 삭제에서 빼요. 반출이 끝나거나 보존 기간이 지나면 이 상태를 벗어나요.",
      notes: [
        { kind: "caution", text: "보존을 걸면 그 구간 영상이 저장소에 계속 남아요. 보존 기간과 이유를 함께 적어 두지 않으면 지울 수 없는 영상이 쌓여요." },
      ],
      miss: "사건은 끝났지만 영상은 며칠 뒤 저절로 지워져요. 나중에 필요할 사건은 어떤 상태로 둘까요?",
    },
  ],
};
