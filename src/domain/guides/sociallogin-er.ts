// SNS 로그인 연동 앱 — ⑤ 저장할 데이터(ER). 회원·소셜 계정·약관 동의·로그인 기록과 관계(회원 DB).
// 엔티티 이름은 영문 소문자·밑줄로 쓴다(rules/er.ts). 구성도 대본처럼 회원과 '소셜 계정 연결'을 따로 두고,
// 제공자 이름과 제공자 회원번호 한 쌍으로 찾는다. 토큰은 회원 DB 가 아니라 토큰 저장소에 있어 여기 그리지 않는다.
import type { TextGuideStage } from "./types";

/** 대본이 정한 엔티티 이름. 시험이 이 이름으로 찾는다. */
export const SOCIAL_LOGIN_ER_ENTITY = {
  member: "member",
  socialAccount: "social_account",
  agreement: "terms_agreement",
  history: "login_history",
} as const;

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "erDiagram";
const CORE = '  member ||--o{ social_account : "연결한다"';
const AGREEMENT = '  member ||--|{ terms_agreement : "동의한다"';
const HISTORY = '  member ||--o{ login_history : "로그인한다"';
const RELATIONS = [CORE, AGREEMENT, HISTORY];

/** 엔티티 블록. 속성 줄은 들여쓰기 없이 받는다. */
const entity = (name: string, ...attrs: string[]): string[] => [`  ${name} {`, ...attrs.map((a) => `    ${a}`), "  }"];

const KEYS = [
  ...entity("member", "int id PK"),
  ...entity("social_account", "int id PK", "int member_id FK", 'string provider "제공자"', 'string provider_user_id UK "제공자와 한 쌍으로 유일"'),
  ...entity("terms_agreement", "int id PK", "int member_id FK"),
  ...entity("login_history", "int id PK", "int member_id FK"),
];

const FIELDS = [
  ...entity("member", "int id PK", 'string email "이메일"', 'string status "회원 상태"'),
  ...entity(
    "social_account",
    "int id PK",
    "int member_id FK",
    'string provider "제공자"',
    'string provider_user_id UK "제공자와 한 쌍으로 유일"',
    'datetime linked_at "연결 시각"',
  ),
  ...entity("terms_agreement", "int id PK", "int member_id FK", 'string terms_version "약관 버전"', 'datetime agreed_at "동의 시각"'),
  ...entity("login_history", "int id PK", "int member_id FK", 'string result "성공 또는 실패"', 'string ip "접속 주소"', 'datetime logged_at "로그인 시각"'),
];

export const SOCIAL_LOGIN_ER: TextGuideStage = {
  intro:
    "SNS 로그인 연동 앱이 무엇을 저장해야 하는지 정해요. 앞 단계들에서 오간 이름(회원·소셜 계정·약관·로그인 기록)이 실제로 남는 데이터가 돼요. 기준은 '나중에 다시 찾아야 하는가'예요.",
  recap:
    "업무 흐름에서 처음 온 사람은 회원을 만들고 카카오 계정을 이었어요. 주고받는 순서에서는 인증 서버가 '카카오 + 회원번호'로 회원 DB 의 계정 연결을 찾고, 리프레시 토큰은 토큰 저장소에 두었어요. 상태 변화에서는 리프레시 토큰이 사용 중·교체됨·만료·폐기를 거치게 했어요.",
  outro:
    "회원·소셜 계정·약관 동의·로그인 기록을 저장하고 키로 이었어요. 소셜 계정은 제공자와 제공자 회원번호 한 쌍으로 찾고, 토큰은 회원 DB 가 아니라 토큰 저장소에 둬요. 이걸로 SNS 로그인 연동 앱 학습의 다섯 단계를 모두 마쳤어요.",
  steps: [
    {
      id: "core",
      goal: "회원과 소셜 계정 연결",
      example: "회원과 소셜 계정을 저장하고, 회원 한 명이 카카오·네이버 계정을 여럿 잇게 해 줘",
      keywords: [
        ["회원", "member"],
        ["소셜", "계정", "social_account", "연결"],
      ],
      text: lines(HEAD, CORE),
      say: "저장할 데이터는 나중에 다시 찾아야 하는 것부터 정해요. 우리 회원과 카카오 계정은 따로 두고 이어요. 한 회원이 카카오·네이버·구글을 여럿 이을 수 있으니 1:N 이에요.",
      miss: "카카오 회원번호로 우리 회원을 찾았었죠. 그러려면 무엇과 무엇을 저장하고 어떻게 이어야 할까요?",
    },
    {
      id: "agreement",
      goal: "약관 동의 기록",
      example: "회원이 동의한 약관을 따로 남겨 줘",
      keywords: [["약관", "동의", "agreement"]],
      text: lines(HEAD, CORE, AGREEMENT),
      say: "가입할 때 동의한 약관은 따로 남겨요. 약관은 바뀌니 어느 버전에 언제 동의했는지가 중요해요. 회원이 되려면 필수 약관에 동의해야 해서 '하나 이상'으로 이어요.",
      miss: "회원을 새로 만들 때 서비스 이용에 동의받는 것이 있어요. 그것을 어디에, 회원과 어떻게 이어 남길까요?",
    },
    {
      id: "history",
      goal: "로그인 기록",
      example: "로그인할 때마다 성공·실패를 로그인 기록으로 남겨 줘",
      keywords: [["로그인 기록", "기록", "이력", "history"]],
      text: lines(HEAD, ...RELATIONS),
      say: "로그인 성공·실패를 기록으로 남겨요. 누가 언제 어디서 로그인했는지 찾을 수 있어야 도용을 알아채요. 회원 한 명에 기록이 많이 쌓이니 1:N 이에요.",
      notes: [{ kind: "link", text: "구성도에서는 감사 로그를 모니터링 쪽 로그로 모았어요. 표로 둘지 로그로 둘지는 얼마나 오래 두고 어떻게 찾을지에 따라 정해요." }],
      miss: "상태 변화에서 옛 토큰 재사용으로 도난을 알아챘어요. 나중에 무슨 일이 있었는지 찾으려면 무엇을 남길까요?",
    },
    {
      id: "keys",
      goal: "제공자와 회원번호 한 쌍의 키",
      example: "엔티티마다 id 를 기본 키로 두고, 제공자와 제공자 회원번호 한 쌍은 겹치지 않게 해 줘",
      keywords: [["키", "pk", "fk", "id", "아이디", "식별", "겹치지"]],
      text: lines(HEAD, ...RELATIONS, ...KEYS),
      say: "엔티티마다 id 를 기본 키로 두고, 소셜 계정에는 '제공자 + 제공자 회원번호' 한 쌍이 겹치지 않게 유일 키를 걸어요. 같은 카카오 계정이 두 회원에 붙는 일을 DB 가 막아요.",
      miss: "같은 카카오 계정이 우리 회원 둘에 붙으면 곤란해요. 소셜 계정을 무엇으로 콕 집고, 무엇이 겹치지 않아야 할까요?",
    },
    {
      id: "fields",
      goal: "남길 값과 남기지 않을 값",
      example: "회원에는 이메일을, 각 줄에는 버전·결과·시각을 칸으로 넣어 줘",
      keywords: [["이메일", "버전", "시각", "결과", "속성", "컬럼", "칸"]],
      // "모르겠어요"는 답이 아니라 도움 요청이다. Clef 가 이 단계 이야기로 보고 맞음으로 받기도 해서 먼저 실마리를 준다.
      conflicts: [
        {
          pattern: ["모르겠"],
          reply: "약관 동의에는 '어느 버전에 언제'가 있어야 해요. 로그인 기록에는 도용을 알아챌 때 물어볼 값을 떠올려 보세요.",
        },
      ],
      text: lines(HEAD, ...RELATIONS, ...FIELDS),
      say: "약관은 버전과 동의 시각을, 로그인 기록은 결과·접속 주소·시각을 남겨요. 카카오 토큰과 우리 리프레시 토큰은 여기 두지 않아요. 토큰은 토큰 저장소에 기한과 함께 둬요.",
      notes: [{ kind: "caution", text: "카카오가 준 이메일은 없거나 바뀔 수 있어요. 회원을 찾는 키로 쓰지 말고, 찾을 때는 늘 제공자 회원번호를 써요." }],
      miss: "약관 동의와 로그인 기록에서 나중에 물어볼 값을 떠올려 보세요. 토큰도 여기 둘까요?",
    },
  ],
};
