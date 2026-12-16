// 지자체 연계 중계시스템 — ④ 상태 변화(상태). 연계 한 건(추적 번호 하나)이 보내져서 반영될 때까지.
// 주고받는 순서와 맞춘다: 지자체 중계가 디스크에 적으면 보관, 중앙 중계가 연계 로그에 받음·넘김을 적고,
// 통합 관리 서버가 더 새로운 자료만 반영한다. 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const STORED = '  state "보관" as stored';
const RECEIVED = ['  state "받음" as received', '  state "넘김" as forwarded'];
const APPLIED = ['  state "반영" as applied', '  state "버림" as skipped'];
const FAILED = '  state "전송 실패" as failed';

const START = "  [*] --> stored";
const RECEIVE_MOVES = ["  stored --> received : 중앙 중계 수신", "  received --> forwarded : 수집 큐에 저장됨"];
const APPLY_MOVES = ["  forwarded --> applied : 통합 DB 에 담음", "  forwarded --> skipped : 더 오래된 자료", "  applied --> [*]", "  skipped --> [*]"];
const RETRY_MOVE = "  stored --> stored : 응답 없어 다시 보내기";

export const RELAY_STATE: TextGuideStage = {
  intro:
    "지자체 연계 중계시스템에서 연계 한 건이 보내져서 반영될 때까지 어떤 상태를 거치는지 정해요. '이 자료가 어디서 멈췄나요?'에 연계 로그로 답하는 기준이 이 상태예요.",
  recap:
    "업무 흐름에서 현황은 디스크에 먼저 적고, 응답이 없으면 다시 보내고, 더 새로운 자료만 반영하기로 했어요. 주고받는 순서에서는 중앙 중계 서버가 연계 로그에 받음·넘김을 적고, 다시 온 건은 멱등 키로 한 번만 넘겼어요.",
  outro:
    "연계 한 건이 보관 → 받음 → 넘김 → 반영으로 가고, 응답이 없으면 보관에서 다시 보내고, 횟수를 넘기면 전송 실패로, 오래된 자료면 버림으로 가게 정했어요. 다음 단계(저장할 데이터)에서는 연계 로그와 현황을 어디에 남길지 정해요.",
  steps: [
    {
      id: "stored",
      goal: "연계 건의 첫 상태",
      example: "지자체 중계가 디스크에 적으면 보관 상태로 시작하게 해 줘",
      keywords: [["보관", "디스크", "적으면", "첫 상태", "처음 상태"]],
      text: lines(HEAD, STORED, START),
      say: "상태는 '이 자료가 지금 어디까지 갔나'를 한 낱말로 답하는 거예요. 지자체 중계 서버가 표준 형식으로 바꿔 디스크에 적은 순간이 첫 상태, 보관이에요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "현황을 보내기 직전, 지자체 중계 서버가 먼저 한 일이 있었죠. 그때를 뭐라고 부를까요?",
    },
    {
      id: "received",
      goal: "받음과 넘김",
      example: "중앙 중계가 받으면 받음, 지자체별 큐에 넣으면 넘김으로 가게 해 줘",
      keywords: [["받음", "넘김", "받으면", "큐"]],
      text: lines(HEAD, STORED, ...RECEIVED, START, ...RECEIVE_MOVES),
      say: "중앙 중계 서버가 자료를 받아 연계 로그에 적으면 받음, 지자체별 큐가 저장했다고 답하면 넘김이에요. 둘을 나눠야 '받았지만 큐에 못 넣은' 건을 찾아 이어서 처리해요.",
      miss: "주고받는 순서에서 중앙 중계 서버가 연계 로그에 두 번 적었어요. 각각 무엇을 마친 때였나요?",
    },
    {
      id: "applied",
      goal: "반영과 버림",
      example: "통합 DB 에 담으면 반영으로 가고, 기준 시각이 오래된 자료면 버림으로 가게 해 줘",
      keywords: [["반영", "버림", "버려", "오래된"]],
      text: lines(HEAD, STORED, ...RECEIVED, ...APPLIED, START, ...RECEIVE_MOVES, ...APPLY_MOVES),
      say: "통합 관리 서버가 큐에서 꺼내 통합 DB 에 담으면 반영이에요. 이미 더 새로운 값이 있으면 담지 않고 버림으로 끝내요. 버림도 상태로 남겨야 '왜 화면이 안 바뀌었나'에 답해요.",
      miss: "넘김 다음에는 통합 관리 서버가 꺼내 담아요. 담았을 때와, 더 새로운 값이 이미 있어 담지 않았을 때를 나눠 보세요.",
    },
    {
      id: "retry",
      goal: "응답이 없으면 보관에서 다시",
      example: "중앙의 응답이 없으면 그대로 두었다가 다시 보내게 해 줘",
      keywords: [
        ["응답이 없", "응답 없", "답이 없"],
        ["다시", "재시도", "재전송"],
      ],
      text: lines(HEAD, STORED, ...RECEIVED, ...APPLIED, START, ...RECEIVE_MOVES, ...APPLY_MOVES, RETRY_MOVE),
      say: "중앙의 응답이 없으면 자료는 보관에 그대로 있고, 지자체 중계가 간격을 늘리며 다시 보내요. 자기에게 돌아오는 화살표는 '상태는 그대로, 일은 되풀이'라는 뜻이에요.",
      miss: "보냈는데 중앙에서 받았다는 응답이 오지 않았어요. 자료는 어느 상태에 머물고, 지자체 쪽은 무엇을 할까요?",
    },
    {
      id: "failed",
      goal: "다시 보내도 안 되면 전송 실패",
      example: "재시도 횟수를 넘기면 전송 실패로 가고 사람에게 알리게 해 줘",
      keywords: [["전송 실패", "전송실패", "횟수", "포기"]],
      text: lines(
        HEAD,
        STORED,
        ...RECEIVED,
        ...APPLIED,
        FAILED,
        START,
        ...RECEIVE_MOVES,
        ...APPLY_MOVES,
        RETRY_MOVE,
        "  stored --> failed : 재시도 횟수 넘음",
        "  failed --> stored : 운영자가 다시 보냄",
      ),
      say: "다시 보내기를 정한 횟수만큼 해도 응답이 없으면 전송 실패로 두고 사람에게 알려요. 원인을 고친 뒤 운영자가 다시 보내면 보관으로 돌아가요. 자료는 지우지 않아요.",
      notes: [{ kind: "caution", text: "전송 실패가 쌓이는 지자체가 있으면 그 구간(기존 시스템·망연계·회선)을 먼저 봐요. 구간마다 마지막 성공 시각을 남겨 두면 빨리 가려요." }],
      miss: "다시 보내기를 몇 번 해도 응답이 없어요. 끝없이 되풀이할까요, 아니면 어디로 보내 사람이 보게 할까요?",
    },
  ],
};
