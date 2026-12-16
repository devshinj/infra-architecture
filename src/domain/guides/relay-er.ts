// 지자체 연계 중계시스템 — ⑤ 저장할 데이터(ER). 지자체·기존 시스템·현황·연계 로그와 관계(통합 DB).
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). 현황은 원본 키와 기준 시각으로, 연계 로그는 멱등 키와 추적 번호로 찾는다
// (구성도 대본: 지자체 코드와 원본 키로 담고 기준 시각이 더 새로울 때만 덮어쓴다, 건마다 추적 번호·멱등 키).
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const RELAY_ER_ENTITY = {
  municipality: "municipality",
  system: "source_system",
  status: "status_record",
  log: "relay_log",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CORE = '  municipality ||--|{ source_system : "운영한다"';
const STATUS = '  source_system ||--o{ status_record : "올린다"';
const LOG = '  municipality ||--o{ relay_log : "보낸다"';
const RELATIONS = [CORE, STATUS, LOG];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("municipality", "int id PK"),
  ...entity("source_system", "int id PK", "int municipality_id FK"),
  ...entity("status_record", "int id PK", "int source_system_id FK", 'string source_key UK "원본 키"'),
  ...entity("relay_log", "int id PK", "int municipality_id FK", 'string idempotency_key UK "멱등 키"'),
];

const FIELDS = [
  ...entity("municipality", "int id PK", 'string code "지자체 코드"'),
  ...entity("source_system", "int id PK", "int municipality_id FK", 'string kind "시스템 종류"'),
  ...entity("status_record", "int id PK", "int source_system_id FK", 'string source_key UK "원본 키"', 'string value "현황 값"', 'datetime base_time "기준 시각"'),
  ...entity(
    "relay_log",
    "int id PK",
    "int municipality_id FK",
    'string idempotency_key UK "멱등 키"',
    'string trace_no "추적 번호"',
    'string status "연계 상태"',
    'datetime updated_at "바뀐 시각"',
  ),
];

export const RELAY_ER: TextGuideStage = {
  intro:
    "지자체 연계 중계시스템이 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(지자체·기존 시스템·현황·연계 로그)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 현황은 표준 형식으로 바꿔 보내고 더 새로운 것만 반영하게 했어요. 주고받는 순서에서는 중앙 중계 서버가 통합 DB 의 연계 로그에 받음·넘김을 적고, 다시 온 건은 멱등 키로 알아봤어요. 상태 변화에서는 연계 한 건이 보관·받음·넘김·반영·버림·전송 실패를 거치게 했어요.",
  outro:
    "지자체·기존 시스템·현황·연계 로그를 저장하고 키로 이었어요. 현황은 원본 키와 기준 시각으로, 연계 로그는 멱등 키와 추적 번호로 찾아요. 이걸로 지자체 연계 중계시스템 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "지자체와 기존 시스템",
      example: "지자체와 기존 시스템을 저장하고, 지자체 하나에 시스템이 여러 개 있게 이어 줘",
      keywords: [
        ["지자체", "municipality"],
        ["시스템", "source_system"],
      ],
      text: lines(HEAD, CORE),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 현황은 어느 지자체의 어느 시스템에서 왔는지로 찾아요. 지자체 하나에 기존 시스템이 여럿이고, 붙인 지자체엔 적어도 하나 있어요.",
      miss: "현황이 어디서 왔는지 남아야 해요. 어느 기관의 어느 시스템인지, 무엇과 무엇을 저장하고 어떻게 이을까요?",
    },
    {
      id: "status",
      goal: "시스템이 올린 현황",
      example: "기존 시스템마다 올린 현황을 저장해 줘",
      keywords: [["현황", "status_record"]],
      text: lines(HEAD, CORE, STATUS),
      say: "기존 시스템 하나는 현황을 여러 건 올려요. 시설물 하나, 주차장 하나가 각각 한 건이에요. 통합 DB 의 현황은 원본이 아니라 모아 온 사본이라, 원본에서 무엇이었는지 찾을 수 있어야 해요.",
      miss: "주고받는 순서에서 통합 DB 에 담은 것이 있었죠. 그것은 어느 시스템에서 왔고, 몇 건일 수 있을까요?",
    },
    {
      id: "relay_log",
      goal: "건마다 남는 연계 로그",
      example: "지자체마다 연계 로그를 건마다 남겨 줘",
      keywords: [["연계 로그", "연계로그", "로그", "relay_log"]],
      text: lines(HEAD, ...RELATIONS),
      say: "연계 로그는 보낸 건마다 한 줄이에요. 현황과 따로 두는 까닭은 반영되지 못하고 버림이나 전송 실패로 끝난 건도 남아야 해서예요. 어디서 멈췄는지 찾는 기록이에요.",
      notes: [{ kind: "link", text: "지자체 중계도 같은 추적 번호로 자기 쪽 연계 로그를 남겨요. 망연계 너머를 직접 볼 수 없어 양쪽 로그를 번호로 맞춰 봐요." }],
      miss: "상태 변화의 보관·받음·넘김·반영은 건마다 바뀌었어요. 그 기록을 어디에, 무엇과 이어 남길까요?",
    },
    {
      id: "keys",
      goal: "다시 온 자료를 알아보는 키",
      example: "엔티티마다 id 를 기본 키로 두고, 원본 키와 멱등 키는 겹치지 않게 유일 키로 해 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별", "유일"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 id 를 기본 키로 두고, 다시 온 자료를 알아보는 값에 유일 키(UK)를 걸어요. 현황은 원본 키로 같은 건을 찾아 덮어쓰고, 연계 로그는 멱등 키로 두 번 넘기지 않아요.",
      miss: "같은 자료가 두 번 올 수 있었어요. 그걸 같은 건으로 알아보려면 어떤 값이 겹치지 않아야 할까요?",
    },
    {
      id: "fields",
      goal: "기준 시각과 연계 상태 같은 값",
      example: "자료마다 기준 시각을, 보낸 건마다 추적 번호와 상태를 칸으로 넣어 줘",
      keywords: [["기준 시각", "시각", "추적 번호", "상태", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "현황은 '언제 기준'인지가 꼭 있어야 해요. 연계 로그에는 상태 변화에서 정한 상태와, 양쪽 로그를 맞춰 볼 번호를 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "현황에는 기준 시각을 남겨 더 새로운 것만 덮어쓰고, 화면에도 '언제 기준'으로 보여요. 연계 로그의 상태 칸에는 상태 변화에서 정한 보관·받음·넘김·반영이 들어가요.",
      miss: "상태 변화에서 정한 상태, 그리고 더 새로운 자료만 반영할 때 비교한 값을 떠올려 보세요.",
    },
  ],
};
