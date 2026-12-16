// 동영상 스트리밍 — ⑤ 저장할 데이터(ER). 업로더(회원)·영상·화질별 변환본·변환 작업과 관계(메타데이터 DB).
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). 영상 파일은 버킷에 있고 DB 에는 위치만 둔다(구성도 대본).
// 시청 기록은 구성도에서 로그 버킷에 쌓으므로 이 DB 에 그리지 않는다.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const STREAMING_ER_ENTITY = {
  member: "member",
  video: "video",
  rendition: "rendition",
  job: "transcode_job",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CORE = '  member ||--o{ video : "올린다"';
const RENDITION = '  video ||--o{ rendition : "화질별로 만든다"';
const JOB = '  video ||--o{ transcode_job : "변환한다"';
const RELATIONS = [CORE, RENDITION, JOB];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("member", "int id PK"),
  ...entity("video", "int id PK", "int member_id FK"),
  ...entity("rendition", "int id PK", "int video_id FK"),
  ...entity("transcode_job", "int id PK", "int video_id FK"),
];

const FIELDS = [
  ...entity("member", "int id PK", 'string name "채널 이름"'),
  ...entity("video", "int id PK", "int member_id FK", 'string title "제목"', 'string status "영상 상태"', 'string raw_key "원본 파일 위치"'),
  ...entity("rendition", "int id PK", "int video_id FK", 'string resolution "화질"', 'string playlist_key "재생 목록 위치"'),
  ...entity("transcode_job", "int id PK", "int video_id FK", 'int attempt "몇 번째 시도"', 'string error "실패 까닭"'),
];

export const STREAMING_ER: TextGuideStage = {
  intro:
    "동영상 스트리밍 서비스가 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(업로더·영상·변환본·변환 작업)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 영상은 화질별로 변환하고 실패하면 다시 하게 했어요. 주고받는 순서에서는 API 서버가 영상을 메타데이터 DB 에 만들고, 변환 워커가 변환본 버킷에 화질별 파일을 둔 뒤 공개로 바꿨어요. 상태 변화에서는 영상이 변환 대기·변환 중·공개·변환 실패·비공개를 거치게 했어요.",
  outro:
    "회원·영상·변환본·변환 작업을 저장하고 키로 이었어요. 영상 파일은 버킷에, DB 에는 위치와 상태만 두고, 상태 변화의 상태는 영상의 상태 칸이 됐어요. 이걸로 동영상 스트리밍 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "업로더와 영상",
      example: "회원과 영상을 저장하고, 회원 한 명이 영상을 여러 편 올리게 이어 줘",
      keywords: [
        ["회원", "업로더", "member", "채널"],
        ["영상", "video"],
      ],
      text: lines(HEAD, CORE),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 영상은 누가 올렸는지로 찾고, 업로더 한 명은 영상을 여러 편 올려요. 그래서 회원 1:N 영상이에요.",
      miss: "영상 정보를 남기려면 누가 올렸는지도 남아야 해요. 어떤 둘을 먼저 저장하고 어떻게 이을까요?",
    },
    {
      id: "rendition",
      goal: "화질별 변환본",
      example: "영상마다 화질별 변환본을 따로 둬 줘",
      keywords: [["화질", "변환본", "rendition", "해상도"]],
      text: lines(HEAD, CORE, RENDITION),
      say: "영상 한 편에 1080p·720p·480p 변환본이 여럿이에요. 변환 전에는 하나도 없어서 '없거나 여럿'으로 이어요. 재생 앱은 이 목록을 보고 망 속도에 맞는 화질을 골라요.",
      miss: "변환 워커가 영상 한 편을 여러 화질로 만들었어요. 그 결과를 영상과 어떤 관계로 남길까요?",
    },
    {
      id: "job",
      goal: "변환 작업 기록",
      example: "영상마다 변환을 시도할 때마다 작업 기록을 남겨 줘",
      keywords: [["작업", "시도", "transcode_job", "job"]],
      text: lines(HEAD, ...RELATIONS),
      say: "변환은 실패하면 다시 해서 영상 한 편에 작업이 여러 번 생겨요. 시도마다 한 줄씩 남겨 두면 몇 번째에 왜 실패했는지 보고, 세 번 넘었는지도 세요.",
      miss: "상태 변화에서 변환은 실패하면 다시 시도했어요. 몇 번째인지, 왜 실패했는지는 어디에 남길까요?",
    },
    {
      id: "keys",
      goal: "영상과 변환본을 찾는 키",
      example: "엔티티마다 id 를 기본 키로 두고 외래 키로 서로 이어 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 바뀌지 않는 id 를 기본 키로 두고, 여럿 쪽이 하나 쪽의 id 를 외래 키로 가져요. 변환본과 변환 작업은 모두 영상의 id 를 가져요.",
      miss: "제목은 바뀌고 같은 제목도 있을 수 있어요. 각 줄을 무엇으로 콕 집어 찾고, 관계는 무엇으로 이을까요?",
    },
    {
      id: "fields",
      goal: "상태와 파일 위치 같은 값",
      example: "영상에는 상태와 제목, 원본 파일 위치를 칸으로 넣어 줘",
      keywords: [["상태", "위치", "제목", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "영상은 상태 변화에서 정한 상태를 가져요. 파일은 버킷에 있으니 DB 에는 무엇을 남겨야 찾아갈 수 있을지 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "영상의 상태 칸에는 상태 변화에서 정한 상태가 들어가요. 영상 파일은 DB 가 아니라 버킷에 두고, 여기에는 원본 위치와 화질별 재생 목록 위치만 남겨요.",
      notes: [{ kind: "caution", text: "시청 기록은 양이 많아 이 DB 에 넣지 않아요. 구성도처럼 몇 분씩 묶어 로그 버킷에 쌓고 따로 분석해요." }],
      miss: "상태 변화에서 정한 상태, 그리고 버킷에 있는 파일을 찾아갈 값을 떠올려 보세요. 무엇을 칸으로 남길까요?",
    },
  ],
};
