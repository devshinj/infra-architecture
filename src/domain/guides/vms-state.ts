// 영상 관리시스템(VMS) — ④ 상태 변화(상태). 내려받기 신청 한 건이 승인받아 파일이 되고 지워질 때까지.
// 주고받는 순서와 맞춘다: VMS 관리 서버가 신청을 승인 대기로 남기고, 승인되면 내보내기 서버가 파일을 만들고,
// 파일은 7일 뒤 지운다(구성도 대본). 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const REQUESTED = '  state "승인 대기" as requested';
const DECIDED = ['  state "승인됨" as approved', '  state "반려" as rejected'];
const EXPORTING = ['  state "파일 만드는 중" as exporting', '  state "받을 수 있음" as ready'];
const DOWNLOADED = '  state "받음" as downloaded';
const EXPIRED = '  state "기한 지남" as expired';

const START = "  [*] --> requested";
const DECIDE_MOVES = ["  requested --> approved : 승인", "  requested --> rejected : 반려", "  rejected --> [*]"];
const EXPORT_MOVES = ["  approved --> exporting : 작업 시작", "  exporting --> ready : 파일 완성", "  exporting --> approved : 만들기 실패"];
const DOWNLOAD_MOVE = "  ready --> downloaded : 내려받음";

export const VMS_STATE: TextGuideStage = {
  intro:
    "영상 관리시스템(VMS)에서 내려받기 신청 한 건이 승인받아 파일이 되고 지워질 때까지 어떤 상태를 거치는지 정해요. 승인자의 대기 목록과 운영자의 '받을 수 있음' 표시가 모두 이 상태에서 나와요.",
  recap:
    "업무 흐름에서 내려받기는 신청 → 승인(반려면 고쳐서 다시) → 파일 만들기 → 7일 안에 받기 순서로 정했어요. 주고받는 순서에서는 VMS 관리 서버가 신청과 승인 결과를 VMS DB 에 남기고, 내보내기 서버가 파일을 만들어 완료를 알렸어요.",
  outro:
    "신청이 승인 대기 → 승인됨 → 파일 만드는 중 → 받을 수 있음 → 받음으로 가고, 반려면 거기서 끝나며, 7일이 지나면 받았든 안 받았든 기한 지남으로 파일을 지우게 정했어요. 다음 단계(저장할 데이터)에서는 신청과 파일을 어디에 남길지 정해요.",
  steps: [
    {
      id: "requested",
      goal: "내려받기 신청의 첫 상태",
      example: "신청하면 승인 대기 상태로 시작하게 해 줘",
      keywords: [["승인 대기", "승인대기", "첫 상태", "처음 상태"]],
      text: lines(HEAD, REQUESTED, START),
      say: "상태는 '이 신청이 지금 어디까지 왔나'를 한 낱말로 답하는 거예요. 운영자가 신청하면 VMS 관리 서버가 VMS DB 에 기록하는 순간이 첫 상태, 승인 대기예요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "운영자가 막 신청을 마쳤어요. 아직 아무도 보지 않은 이때를 뭐라고 부를지 정해 보세요.",
    },
    {
      id: "decided",
      goal: "승인됨과 반려",
      example: "승인자가 승인하면 승인됨, 반려하면 반려로 가게 해 줘",
      keywords: [["승인됨", "승인하", "반려"]],
      text: lines(HEAD, REQUESTED, ...DECIDED, START, ...DECIDE_MOVES),
      say: "승인자가 승인하면 승인됨, 반려하면 반려예요. 반려된 신청은 그대로 끝내고, 운영자가 고쳐서 내면 새 신청으로 다시 시작해요. 누가 언제 왜 반려했는지가 신청마다 남아요.",
      miss: "승인 대기인 신청을 승인자가 봤어요. 결정은 두 가지예요. 각각 어떤 상태로 보낼까요?",
    },
    {
      id: "exporting",
      goal: "파일 만드는 중과 받을 수 있음",
      example: "내보내기 서버가 일을 시작하면 파일 만드는 중, 다 되면 받을 수 있음으로 가게 해 줘",
      keywords: [["만드는 중", "만드는중", "받을 수 있", "준비"]],
      text: lines(HEAD, REQUESTED, ...DECIDED, ...EXPORTING, START, ...DECIDE_MOVES, ...EXPORT_MOVES),
      say: "내보내기 서버가 작업을 시작하면 파일 만드는 중, 다 되면 받을 수 있음이에요. 만들다 실패하면 승인됨으로 돌아가 다시 만들어요. 승인을 다시 받을 필요는 없어요.",
      miss: "승인이 났어요. 내보내기 서버가 파일을 만드는 동안과 다 만든 뒤를 나눠 보세요.",
    },
    {
      id: "downloaded",
      goal: "내려받으면 받음",
      example: "운영자가 파일을 내려받으면 받음 상태로 가게 해 줘",
      keywords: [["받음", "내려받으면", "내려받았"]],
      text: lines(
        HEAD,
        REQUESTED,
        ...DECIDED,
        ...EXPORTING,
        DOWNLOADED,
        START,
        ...DECIDE_MOVES,
        ...EXPORT_MOVES,
        DOWNLOAD_MOVE,
        "  downloaded --> [*]",
      ),
      say: "운영자가 파일을 받으면 받음이에요. 받은 뒤에도 파일은 기한까지 내보내기 서버에 남지만, 받음이 찍혀야 '승인됐는데 아무도 안 받아 간' 신청을 가려낼 수 있어요.",
      miss: "파일이 준비됐고 운영자가 받아 갔어요. 이 신청은 어떤 상태가 될까요?",
    },
    {
      id: "expired",
      goal: "기한이 지나면 파일 지우기",
      example: "7일이 지나면 기한 지남으로 가고 파일을 지우게 해 줘",
      keywords: [["7일", "기한", "지우", "삭제", "만료"]],
      text: lines(
        HEAD,
        REQUESTED,
        ...DECIDED,
        ...EXPORTING,
        DOWNLOADED,
        EXPIRED,
        START,
        ...DECIDE_MOVES,
        ...EXPORT_MOVES,
        DOWNLOAD_MOVE,
        "  ready --> expired : 7일 지남",
        "  downloaded --> expired : 7일 지남",
        "  expired --> [*]",
      ),
      say: "받을 수 있는 파일은 7일(예시)이 지나면 지워 기한 지남이 돼요. 받아 간 파일도 같은 날 지워요. 내보내기 서버에 파일을 오래 두면 그 자체가 새어 나갈 곳이에요.",
      miss: "파일을 내보내기 서버에 계속 두면 위험해요. 받았든 안 받았든 언제 어떤 상태로 끝낼까요?",
    },
  ],
};
