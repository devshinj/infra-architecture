// 메신저 — ⑤ 저장할 데이터(ER). 회원·대화방·참여자·메시지·첨부와 관계.
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). 메시지는 대화방 번호와 방 안 순번으로 찾는다(구성도 대본의 메시지 저장소 키).
// 회원·대화방·참여자는 회원 DB, 메시지는 메시지 저장소에 나뉘어 있지만 관계는 한 장에 그린다.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const MESSENGER_ER_ENTITY = {
  member: "member",
  room: "chat_room",
  roomMember: "room_member",
  message: "message",
  attachment: "attachment",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CORE = ['  chat_room ||--o{ message : "담는다"', '  member ||--o{ message : "보낸다"'];
const ROOM_MEMBER = ['  member ||--o{ room_member : "참여한다"', '  chat_room ||--|{ room_member : "참여자"'];
const ATTACHMENT = '  message ||--o| attachment : "붙인다"';
const RELATIONS = [...CORE, ...ROOM_MEMBER, ATTACHMENT];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("member", "int id PK"),
  ...entity("chat_room", "int id PK"),
  ...entity("room_member", "int room_id PK, FK", "int member_id PK, FK"),
  ...entity("message", "int room_id PK, FK", 'int seq PK "방 안 순번"', "int sender_id FK"),
  ...entity("attachment", "int id PK", "int room_id FK", "int seq FK"),
];

const FIELDS = [
  ...entity("member", "int id PK", 'string name "이름"', 'string device_token "푸시 기기 토큰"'),
  ...entity("chat_room", "int id PK", 'string title "방 이름"'),
  ...entity("room_member", "int room_id PK, FK", "int member_id PK, FK", 'int last_read_seq "마지막으로 읽은 순번"'),
  ...entity(
    "message",
    "int room_id PK, FK",
    'int seq PK "방 안 순번"',
    "int sender_id FK",
    'string body "내용"',
    'datetime sent_at "보낸 시각"',
    'boolean deleted "삭제됨"',
  ),
  ...entity("attachment", "int id PK", "int room_id FK", "int seq FK", 'string file_key "파일 저장소 위치"', 'int size "크기"'),
];

export const MESSENGER_ER: TextGuideStage = {
  intro:
    "메신저가 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(회원·대화방·메시지·첨부)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 메시지는 먼저 저장하고 읽음 표시까지 이어지게 했어요. 주고받는 순서에서는 메시지를 대화방 번호·순번으로 메시지 저장소에 저장하고, 다시 연결하면 마지막 순번 뒤를 받게 했어요. 상태 변화에서는 메시지가 보냄·전달됨·읽음·삭제됨 같은 상태를 거치게 했어요.",
  outro:
    "회원·대화방·참여자·메시지·첨부를 저장하고 키로 이었어요. 메시지는 대화방 번호와 순번으로 찾고, 읽음은 참여자의 마지막으로 읽은 순번으로 남아요. 이걸로 메신저 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "대화방과 메시지",
      example: "대화방과 메시지를 저장하고, 대화방 하나에 메시지가 여러 개 쌓이게 이어 줘",
      keywords: [
        ["대화방", "채팅방", "chat_room"],
        ["메시지", "message"],
      ],
      text: lines(HEAD, ...CORE),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 메시지는 어느 대화방의 것인지와 누가 보냈는지로 찾아요. 대화방 하나에도, 회원 한 명에게도 메시지가 여럿이라 둘 다 1:N 이에요.",
      miss: "메시지가 남으려면 어디서 누가 보냈는지도 남아야 해요. 무엇과 무엇을 저장하고 어떻게 이을까요?",
    },
    {
      id: "room_member",
      goal: "대화방 참여자",
      example: "회원이 여러 대화방에 들어가고 대화방에도 여러 회원이 있게 참여자를 따로 둬 줘",
      keywords: [["참여자", "참여", "멤버", "room_member", "들어가"]],
      text: lines(HEAD, ...CORE, ...ROOM_MEMBER),
      say: "회원 한 명은 여러 대화방에, 대화방 하나에는 여러 회원이 있어요. 다대다라 사이에 참여자를 둬요. 대화방에는 참여자가 적어도 한 명 있어야 해서 '하나 이상'으로 이어요.",
      miss: "단체 대화방을 떠올려 보세요. 한 사람이 여러 방에, 한 방에 여러 사람이 있어요. 둘 사이에 무엇이 필요할까요?",
    },
    {
      id: "attachment",
      goal: "사진·파일 첨부",
      example: "메시지에 사진이나 파일을 붙이면 첨부를 따로 두고 이어 줘",
      keywords: [["첨부", "사진", "파일", "attachment"]],
      text: lines(HEAD, ...RELATIONS),
      say: "사진·파일 자체는 DB 가 아니라 파일 저장소에 올리고, 여기에는 위치와 크기만 남겨요. 대부분의 메시지에는 첨부가 없어서 '없거나 하나'로 이어요.",
      miss: "메신저로 사진도 보내요. 사진 파일은 어디에 두고, 메시지와는 무엇으로 이을까요?",
    },
    {
      id: "keys",
      goal: "메시지를 콕 집는 키",
      example: "엔티티마다 id 를 기본 키로 두고, 한 방 안의 순번으로 차례를 찾게 해 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별", "순번"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "메시지는 대화방 번호와 방 안 순번 둘로 콕 집어요. 순번이 있어야 한 방의 메시지를 차례대로 읽고, 다시 연결했을 때 '이 순번 뒤부터'를 받아요. 나머지는 id 를 기본 키로 둬요.",
      notes: [{ kind: "flow", text: "기본 키가 둘인 것을 복합 키라고 해요. 참여자도 대화방과 회원 id 둘로 한 줄을 집어요." }],
      miss: "메시지는 한 방 안에서 순서가 중요해요. 각 메시지를 무엇으로 콕 집고, 차례는 무엇으로 맞출까요?",
    },
    {
      id: "fields",
      goal: "읽음과 기기 토큰 같은 값",
      example: "방마다 마지막으로 읽은 위치와, 회원의 푸시용 기기 토큰을 칸으로 넣어 줘",
      keywords: [["읽은", "토큰", "본문", "시각", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "메시지에는 보낸 내용과 시각이 있어야 해요. 업무 흐름의 읽음 표시와 푸시 알림을 하려면 무엇을 알아야 할지 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "읽음은 메시지마다 두지 않고 참여자의 '마지막으로 읽은 순번' 하나로 남겨요. 단체방의 안 읽은 사람 수도 이 칸으로 세요. 회원에는 푸시를 보낼 기기 토큰을 둬요.",
      notes: [{ kind: "link", text: "회원·대화방·참여자는 회원 DB 에, 메시지는 메시지 저장소에 나뉘어 있어요. 저장소가 달라도 관계는 한 장에 그려 둬요." }],
      miss: "업무 흐름의 읽음 표시와 푸시 알림을 떠올려 보세요. 그 일을 하려면 무엇을 칸으로 남길까요?",
    },
  ],
};
