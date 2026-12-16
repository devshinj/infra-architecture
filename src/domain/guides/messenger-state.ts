// 메신저 — ④ 상태 변화(상태). 보낸 사람이 보는 메시지 한 건의 상태.
// 주고받는 순서와 맞춘다: 채팅 서버가 메시지 저장소에 저장하고 답하면 보냄, 받는 기기에 닿으면 전달됨,
// 답이 없으면 보내기 실패에서 다시 보낸다. 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const SENDING = '  state "보내는 중" as sending';
const SENT = '  state "보냄" as sent';
const FAILED = '  state "보내기 실패" as failed';
const DELIVERED = ['  state "전달됨" as delivered', '  state "읽음" as read'];
const DELETED = '  state "삭제됨" as deleted';

const START = "  [*] --> sending";
const SENT_MOVE = "  sending --> sent : 저장됨";
const FAIL_MOVES = ["  sending --> failed : 답이 없음", "  failed --> sending : 다시 보내기"];
const DELIVER_MOVES = ["  sent --> delivered : 받는 기기에 도착", "  delivered --> read : 상대가 읽음", "  read --> [*]"];

export const MESSENGER_STATE: TextGuideStage = {
  intro:
    "메신저에서 메시지 한 건이 보내져서 읽힐 때까지 어떤 상태를 거치는지 정해요. 보낸 사람 화면의 시계 표시·실패 표시·'1' 같은 작은 표시가 모두 이 상태에서 나와요.",
  recap:
    "업무 흐름에서 메시지는 먼저 저장하고, 실패하면 다시 보내고, 접속 중이면 바로 전달·아니면 푸시 뒤 읽음 표시로 정했어요. 주고받는 순서에서는 채팅 서버가 메시지 저장소에 저장한 뒤 보냄을 답하고, 받는 쪽 채팅 서버가 내려보내거나 푸시 대기열에 넣었어요.",
  outro:
    "메시지가 보내는 중 → 보냄 → 전달됨 → 읽음으로 가고, 답이 없으면 보내기 실패에서 다시 보내기로, 보낸 사람이 지우면 삭제됨으로 가게 정했어요. 다음 단계(저장할 데이터)에서는 메시지와 대화방을 어디에 남길지 정해요.",
  steps: [
    {
      id: "sending",
      goal: "메시지의 첫 상태",
      example: "보내기를 누르면 보내는 중 상태로 시작하게 해 줘",
      keywords: [["보내는 중", "보내는중", "전송 중", "전송중", "첫 상태", "처음 상태"]],
      text: lines(HEAD, SENDING, START),
      say: "상태는 '이 메시지가 지금 어디까지 갔나'를 한 낱말로 답하는 거예요. 보내기를 누르면 화면에 메시지가 뜨지만 아직 서버에 저장되지 않았어요. 그때가 보내는 중이에요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "보내기를 눌렀지만 서버의 답은 아직 없어요. 이때를 뭐라고 부를지 정해 보세요.",
    },
    {
      id: "sent",
      goal: "저장되면 보냄",
      example: "서버에 저장됐다는 답이 오면 보냄 상태로 바꿔 줘",
      keywords: [["보냄", "저장됐", "저장되"]],
      text: lines(HEAD, SENDING, SENT, START, SENT_MOVE),
      say: "채팅 서버가 메시지 저장소에 저장하고 답하면 보냄이에요. 주고받는 순서에서 저장한 뒤에 답하게 한 덕분에, 보냄이 뜬 메시지는 서버가 멈춰도 사라지지 않아요.",
      miss: "주고받는 순서에서 채팅 서버가 어떤 일을 마친 뒤 보낸 사람에게 답했는지 떠올려 보세요.",
    },
    {
      id: "failed",
      goal: "보내기 실패와 다시 보내기",
      example: "답이 안 오면 보내기 실패로 두고, 사용자가 다시 누르면 처음부터 다시 보내게 해 줘",
      keywords: [
        ["실패", "오류", "안 오", "안오"],
        ["다시", "재전송", "재시도"],
      ],
      text: lines(HEAD, SENDING, SENT, FAILED, START, SENT_MOVE, ...FAIL_MOVES),
      say: "연결이 끊겨 정해 둔 시간 안에 답이 없으면 보내기 실패로 둬요. 메시지를 지우지 않고 남겨 두면 사용자가 다시 보내기를 눌러 보내는 중으로 돌아가요.",
      notes: [{ kind: "caution", text: "실패로 보였지만 사실은 저장된 경우도 있어요. 앱이 메시지마다 붙인 고유 번호로 서버가 같은 메시지를 한 번만 저장해요." }],
      miss: "보내는 중에서 끝내 답이 오지 않을 수도 있어요. 그 메시지는 어떤 상태가 되고, 사용자는 무엇을 할 수 있나요?",
    },
    {
      id: "delivered",
      goal: "전달됨과 읽음",
      example: "받는 기기에 닿으면 전달됨, 상대가 열어 보면 읽음으로 가게 해 줘",
      keywords: [["전달됨", "전달", "닿으면", "읽음"]],
      text: lines(HEAD, SENDING, SENT, FAILED, ...DELIVERED, START, SENT_MOVE, ...FAIL_MOVES, ...DELIVER_MOVES),
      say: "받는 사람 기기에 닿으면 전달됨, 열어 보면 읽음이에요. 앱이 꺼져 있으면 푸시를 보내도 아직 전달됨이 아니에요. 앱을 열어 놓친 메시지를 받아 간 때가 전달됨이에요.",
      miss: "보냄 다음에는 받는 사람 쪽에서 두 가지 일이 일어나요. 기기에 닿았을 때와 사람이 봤을 때를 나눠 보세요.",
    },
    {
      id: "deleted",
      goal: "보낸 메시지 지우기",
      example: "보낸 사람이 지우면 삭제됨으로 가게 하고, 보낸 지 오래되면 못 지우게 해 줘",
      keywords: [["삭제", "지우", "지운", "회수"]],
      text: lines(
        HEAD,
        SENDING,
        SENT,
        FAILED,
        ...DELIVERED,
        DELETED,
        START,
        SENT_MOVE,
        ...FAIL_MOVES,
        ...DELIVER_MOVES,
        "  sent --> deleted : 보낸 사람이 삭제",
        "  delivered --> deleted : 보낸 사람이 삭제",
        "  deleted --> [*]",
      ),
      say: "보낸 사람이 지우면 삭제됨이에요. 이미 읽은 메시지는 상대가 봤으니 화살표를 두지 않았어요. 서비스마다 '보낸 뒤 몇 분 안'처럼 지울 수 있는 때도 정해요.",
      notes: [{ kind: "caution", text: "삭제됨은 메시지를 정말 없애는 게 아니라 표시를 바꾸는 거예요. 상대 화면에도 '삭제된 메시지'로 바꿔 보여 줘야 해서 기록은 남겨요." }],
      miss: "보낸 사람이 실수로 보낸 메시지를 거두고 싶어해요. 어느 상태에서 어디로 갈까요?",
    },
  ],
};
