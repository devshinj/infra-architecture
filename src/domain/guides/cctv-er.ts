// 영상관제시스템 — ⑤ 저장할 데이터(ER). 카메라·관제요원·사건·경찰서 제공 기록·열람 기록과 관계.
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). 영상 파일은 DB 가 아니라 영상 저장소에 있다(구성도 대본).
// 앞 단계와 이어지게: 상태 변화의 상태 → 사건의 status 칸, 주고받는 순서의 경찰서 제공 → 제공 기록.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const CCTV_ER_ENTITY = {
  camera: "camera",
  operator: "operator",
  incident: "incident",
  shareLog: "share_log",
  viewLog: "view_log",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CAMERA_INCIDENT = '  camera ||--o{ incident : "찍었다"';
const OPERATOR = '  operator ||--o{ incident : "맡는다"';
const SHARE = '  incident ||--o{ share_log : "제공한다"';
const VIEW = ['  operator ||--o{ view_log : "열람한다"', '  camera ||--o{ view_log : "열람된다"'];
const RELATIONS = [CAMERA_INCIDENT, OPERATOR, SHARE, ...VIEW];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("camera", "int id PK"),
  ...entity("operator", "int id PK"),
  ...entity("incident", "int id PK", "int camera_id FK", "int operator_id FK"),
  ...entity("share_log", "int id PK", "int incident_id FK"),
  ...entity("view_log", "int id PK", "int operator_id FK", "int camera_id FK"),
];

const FIELDS = [
  ...entity("camera", "int id PK", 'string location "설치 위치"'),
  ...entity("operator", "int id PK", 'string name "이름"'),
  ...entity("incident", "int id PK", "int camera_id FK", "int operator_id FK", 'string status "사건 상태"', 'datetime occurred_at "일어난 시각"'),
  ...entity("share_log", "int id PK", "int incident_id FK", 'string agency "받은 기관"', 'string reason "제공 사유"', 'datetime shared_at "제공 시각"'),
  ...entity("view_log", "int id PK", "int operator_id FK", "int camera_id FK", 'datetime viewed_at "열람 시각"'),
];

export const CCTV_ER: TextGuideStage = {
  intro:
    "영상관제시스템이 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(카메라·사건·관제요원·경찰서 제공)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 관제요원이 사건을 확인해 경찰서 상황실에 알리고 영상을 보존하게 했어요. 주고받는 순서에서는 VMS 관리 서버에 사건을 등록해 번호를 받고, 일방향 전송 장비로 협약 카메라 영상을 보냈어요. 상태 변화에서는 사건이 확인 중·경찰 대응 중·종결·영상 보존 같은 상태를 거치게 했어요.",
  outro:
    "카메라·관제요원·사건·제공 기록·열람 기록을 저장하고 키로 이었어요. 상태 변화의 상태는 사건의 상태 칸이 됐고, 개인영상정보를 보고 준 일은 기록으로 남아요. 이걸로 영상관제시스템 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "사건과 사건을 찍은 카메라",
      example: "카메라와 사건을 저장하고, 카메라 하나에서 사건이 여러 번 생기게 이어 줘",
      keywords: [
        ["카메라", "camera"],
        ["사건", "incident"],
      ],
      text: lines(HEAD, CAMERA_INCIDENT),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 사건은 어느 카메라에서 일어났는지로 찾아요. 카메라 한 대에서 사건이 여러 번 날 수 있으니 1:N 으로 이어요.",
      miss: "사건 기록을 남기려면 그 사건이 어디서 찍혔는지도 남아야 해요. 어떤 둘을 먼저 저장하고 어떻게 이을까요?",
    },
    {
      id: "operator",
      goal: "사건을 맡은 관제요원",
      example: "관제요원을 저장하고 관제요원 한 명이 여러 사건을 맡게 해 줘",
      keywords: [["관제요원", "요원", "operator", "담당자"]],
      text: lines(HEAD, CAMERA_INCIDENT, OPERATOR),
      say: "사건마다 누가 맡았는지 남겨요. 관제 일지를 쓰고, 경찰에 알린 사람을 찾고, 교대 때 넘겨받을 때 필요해요. 관제요원 한 명이 여러 사건을 맡으니 1:N 이에요.",
      miss: "상태 변화에서 확인 중은 누군가 맡아 보는 상태였어요. 그 사람을 어디에 남길까요?",
    },
    {
      id: "share",
      goal: "경찰서에 준 영상 기록",
      example: "경찰서에 영상을 제공할 때마다 제공 기록을 사건에 이어서 남겨 줘",
      keywords: [["제공", "경찰", "share"]],
      text: lines(HEAD, CAMERA_INCIDENT, OPERATOR, SHARE),
      say: "협약 카메라 영상을 경찰서 상황실에 보낼 때마다 한 줄씩 남겨요. 개인영상정보를 다른 기관에 준 일이라 언제·무엇을·왜 줬는지 남겨야 해요. 사건 하나에 여러 번 줄 수 있어요.",
      notes: [{ kind: "caution", text: "제공 기록은 정보 주체가 열람을 청구하거나 감사를 받을 때 근거가 돼요. 지우거나 고치지 못하게 둬요." }],
      miss: "주고받는 순서에서 경찰서 상황실로 영상을 보냈어요. 그 일을 어디에 어떤 관계로 남길까요?",
    },
    {
      id: "view",
      goal: "누가 어느 카메라를 봤나",
      example: "누가 어느 카메라 영상을 열람했는지 기록을 남겨 줘",
      keywords: [["열람", "봤는지", "보았는지", "조회"]],
      text: lines(HEAD, ...RELATIONS),
      say: "관제요원이 어느 카메라를 언제 봤는지도 남겨요. 사건이 없어도 영상을 보는 일 자체가 개인영상정보 열람이라서예요. 한 사람이 여러 번, 한 카메라가 여러 번 열람되니 사이에 열람 기록을 둬요.",
      notes: [{ kind: "link", text: "열람 기록은 VMS DB 와 따로 접속 기록 서버에도 보내 둬요. 관리자가 VMS 안의 기록을 지워도 원본이 남아요." }],
      miss: "사건이 아니어도 관제요원은 계속 영상을 봐요. 그 일을 남겨야 한다면 무엇과 무엇을 이을까요?",
    },
    {
      id: "keys",
      goal: "사건·기록을 찾고 잇는 키",
      example: "엔티티마다 id 를 기본 키로 두고 외래 키로 서로 이어 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 바뀌지 않는 id 를 기본 키로 두고, 여럿 쪽이 하나 쪽의 id 를 외래 키로 가져요. 그래서 열람 기록은 관제요원과 카메라의 id 를 둘 다 가져요.",
      miss: "카메라 이름은 바뀌고 같은 이름도 있을 수 있어요. 각 줄을 무엇으로 콕 집어 찾고, 관계는 무엇으로 이을까요?",
    },
    {
      id: "fields",
      goal: "사건·기록에 칸으로 남길 값",
      example: "사건에는 상태와 일어난 시각을, 보낸 기록에는 받은 곳과 사유를 칸으로 넣어 줘",
      keywords: [["상태", "시각", "사유", "위치", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "사건은 상태 변화에서 정한 상태를 가져요. 경찰서에 영상을 준 기록에는 나중에 감사를 받을 때 물어볼 값을 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "사건의 상태 칸에는 상태 변화에서 정한 상태가 들어가요. 제공 기록에는 받은 기관과 사유·시각을, 열람 기록에는 본 시각을 남겨요. 영상 자체는 DB 가 아니라 영상 저장소에 있어요.",
      notes: [{ kind: "caution", text: "영상 파일은 DB 에 넣지 않아요. 녹화 서버가 저장소에 시각 색인과 함께 쓰고, 사건은 카메라와 시각으로 그 영상을 찾아요." }],
      miss: "상태 변화에서 정한 상태, 그리고 감사 때 물어볼 값을 떠올려 보세요. 무엇을 칸으로 남길까요?",
    },
  ],
};
