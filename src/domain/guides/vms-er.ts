// 영상 관리시스템(VMS) — ⑤ 저장할 데이터(ER). 사용자·카메라·내려받기 신청·승인·만든 파일과 관계(VMS DB).
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). user 는 흔한 예약어라 vms_user 로 쓴다.
// 영상 자체는 DB 가 아니라 녹화 서버의 영상 저장소에 있다(구성도 대본). 신청은 카메라와 구간으로 그 영상을 가리킨다.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const VMS_ER_ENTITY = {
  user: "vms_user",
  camera: "camera",
  request: "download_request",
  approval: "approval",
  file: "export_file",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CORE = '  vms_user ||--o{ download_request : "신청한다"';
const CAMERA = '  camera ||--o{ download_request : "대상이 된다"';
const APPROVAL = ['  download_request ||--o| approval : "결정된다"', '  vms_user ||--o{ approval : "승인한다"'];
const FILE = '  download_request ||--o| export_file : "만든다"';
const RELATIONS = [CORE, CAMERA, ...APPROVAL, FILE];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("vms_user", "int id PK"),
  ...entity("camera", "int id PK"),
  ...entity("download_request", "int id PK", "int user_id FK", "int camera_id FK"),
  ...entity("approval", "int id PK", "int request_id FK", "int approver_id FK"),
  ...entity("export_file", "int id PK", "int request_id FK"),
];

const FIELDS = [
  ...entity("vms_user", "int id PK", 'string name "이름"', 'string role "역할"'),
  ...entity("camera", "int id PK", 'string name "카메라 이름"'),
  ...entity(
    "download_request",
    "int id PK",
    "int user_id FK",
    "int camera_id FK",
    'datetime start_at "구간 시작"',
    'datetime end_at "구간 끝"',
    'string reason "사유"',
    'string status "신청 상태"',
  ),
  ...entity("approval", "int id PK", "int request_id FK", "int approver_id FK", 'string result "승인 또는 반려"', 'datetime decided_at "결정 시각"'),
  ...entity("export_file", "int id PK", "int request_id FK", 'string hash "해시값"', 'datetime delete_at "지울 날"'),
];

export const VMS_ER: TextGuideStage = {
  intro:
    "영상 관리시스템(VMS)이 내려받기를 위해 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(사용자·카메라·신청·승인·파일)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 운영자가 사유를 적어 신청하고 승인자가 승인하게 했어요. 주고받는 순서에서는 VMS 관리 서버가 신청과 승인 결과를 VMS DB 에 남기고, 내보내기 서버가 해시와 보관 기한을 알렸어요. 상태 변화에서는 신청이 승인 대기·승인됨·받을 수 있음·받음·기한 지남을 거치게 했어요.",
  outro:
    "사용자·카메라·내려받기 신청·승인·파일을 저장하고 키로 이었어요. 승인과 파일은 아직 없을 수 있고, 상태 변화의 상태는 신청의 상태 칸이 됐어요. 이걸로 영상 관리시스템(VMS) 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "신청한 사람과 내려받기 신청",
      example: "사용자와 내려받기 신청을 저장하고, 사용자 한 명이 신청을 여러 번 하게 이어 줘",
      keywords: [
        ["사용자", "운영자", "계정", "user"],
        ["신청", "request"],
      ],
      text: lines(HEAD, CORE),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 내려받기 신청은 누가 했는지로 찾아요. 사용자 한 명은 신청을 여러 번 하니 1:N 이에요.",
      miss: "영상이 밖으로 나간 기록이 남으려면 누가 신청했는지도 남아야 해요. 무엇과 무엇을 저장하고 어떻게 이을까요?",
    },
    {
      id: "camera",
      goal: "어느 카메라의 영상인가",
      example: "신청마다 어느 카메라 영상인지 카메라와 이어 줘",
      keywords: [["카메라", "camera", "채널"]],
      text: lines(HEAD, CORE, CAMERA),
      say: "신청은 카메라 한 대의 한 구간이에요. 카메라 한 대에는 신청이 여러 번 생겨서 1:N 이에요. 이렇게 이어 두면 '이 카메라 영상이 몇 번, 누구에게 나갔나'를 바로 찾아요.",
      miss: "신청은 어느 영상의 한 구간이었죠. 그 영상을 무엇으로 가리켜 신청과 이을까요?",
    },
    {
      id: "approval",
      goal: "승인 결과와 승인한 사람",
      example: "신청마다 승인 결과를 따로 두고 승인한 사람과 이어 줘",
      keywords: [["승인", "반려", "approval"]],
      text: lines(HEAD, CORE, CAMERA, ...APPROVAL),
      say: "승인 결과는 신청과 따로 남겨요. 승인 대기 동안은 아직 없어서 '없거나 하나'예요. 승인한 사람도 사용자라 사용자와 이어 두면, 신청자와 승인자가 같은지 바로 가려요.",
      miss: "상태 변화에서 승인자가 승인하거나 반려했어요. 그 결정과 결정한 사람을 어디에 어떻게 남길까요?",
    },
    {
      id: "file",
      goal: "만든 파일의 해시와 지울 날",
      example: "신청마다 만들어진 파일을 해시와 함께 따로 남겨 줘",
      keywords: [["파일", "export_file", "해시"]],
      text: lines(HEAD, ...RELATIONS),
      say: "만든 파일도 신청과 따로 남겨요. 파일 자체는 내보내기 서버에 있고 여기엔 해시값과 지울 날만 둬요. 승인 전이나 만들기 전에는 없어서 '없거나 하나'로 이어요.",
      miss: "내보내기 서버가 만든 파일이 있었죠. 그 파일이 무엇이었는지 나중에 확인하려면 무엇을 남길까요?",
    },
    {
      id: "keys",
      goal: "신청과 파일을 찾는 키",
      example: "엔티티마다 id 를 기본 키로 두고 외래 키로 서로 이어 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 바뀌지 않는 id 를 기본 키로 두고, 여럿 쪽이 하나 쪽의 id 를 외래 키로 가져요. 승인은 신청 id 와 승인한 사용자 id 를 둘 다 가져요.",
      miss: "카메라 이름은 바뀌고 같은 이름도 있을 수 있어요. 각 줄을 무엇으로 콕 집어 찾고, 관계는 무엇으로 이을까요?",
    },
    {
      id: "fields",
      goal: "구간·사유·상태 같은 값",
      example: "구간의 시작·끝 시각과 사유, 상태, 지울 날을 칸으로 넣어 줘",
      keywords: [["시각", "사유", "상태", "지울", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "신청에는 어느 구간을 왜 받는지가 있어야 해요. 상태 변화의 상태와, 파일이 바뀌지 않았는지 확인할 값을 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "신청에는 구간의 시작·끝 시각과 사유, 상태 변화에서 정한 상태를 남겨요. 파일에는 해시값과 지울 날을 두어, 나중에 받은 파일이 바뀌지 않았는지 해시로 맞춰 봐요.",
      notes: [{ kind: "caution", text: "영상 자체는 DB 에 넣지 않아요. 녹화 서버가 저장소에 카메라·시각 색인과 함께 두고, 신청은 카메라와 구간으로 그 영상을 가리켜요." }],
      miss: "상태 변화에서 정한 상태, 그리고 파일이 바뀌지 않았는지 확인할 값을 떠올려 보세요.",
    },
  ],
};
