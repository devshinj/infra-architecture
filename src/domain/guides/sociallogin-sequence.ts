// SNS 로그인 연동 앱 — ③ 주고받는 순서(시퀀스). 카카오 첫 로그인과 그 뒤의 API 호출.
// 참여자 이름은 구성도 SNS 로그인 대본과 같게 쓴다(사용자 브라우저·인증 서버·카카오 로그인·회원 DB·토큰 저장소·서비스 API).
// 시퀀스 글에는 큰따옴표를 쓰지 않는다(rules/sequence.ts). 메시지 내용에 `;`·`#` 를 넣지 않는다.
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const ACTORS = [
  "sequenceDiagram",
  "  participant user as 사용자 브라우저",
  "  participant auth as 인증 서버",
  "  participant kakao as 카카오 로그인",
  "  participant db as 회원 DB",
  "  participant store as 토큰 저장소",
  "  participant api as 서비스 API",
];
const REDIRECT = [
  "  user->>auth: 로그인 시작",
  "  auth-->>user: 카카오 로그인으로 보내기(state 포함)",
  "  user->>kakao: 로그인·동의",
  "  kakao-->>user: 인가 코드(리디렉트 URI)",
  "  user->>auth: 인가 코드와 state 전달",
];
const EXCHANGE = [
  "  auth->>kakao: 인가 코드로 토큰 요청(클라이언트 시크릿)",
  "  kakao-->>auth: 카카오 토큰",
  "  auth->>kakao: 사용자 정보 조회",
  "  kakao-->>auth: 카카오 회원번호",
];
const MEMBER = [
  "  auth->>db: 카카오 회원번호로 계정 연결 찾기",
  "  alt 연결 있음",
  "    db-->>auth: 우리 회원",
  "  else 처음 옴",
  "    auth->>db: 회원 만들고 계정 연결",
  "  end",
];
const TOKEN = ["  auth->>store: 리프레시 토큰 저장(만료 14일)", "  auth-->>user: 액세스·리프레시 토큰"];

export const SOCIAL_LOGIN_SEQUENCE: TextGuideStage = {
  intro:
    "SNS 로그인 연동 앱에서 카카오 첫 로그인과 그 뒤의 API 호출이 시스템 안에서 어떻게 오가는지 정해요. 누가 누구에게 무엇을 내고, 무엇을 밖에 보이지 않게 하는지가 이 단계의 핵심이에요.",
  recap:
    "업무 흐름에서 로그인은 카카오에서 동의 → 인가 코드를 토큰으로 바꾸기 → 처음이면 회원 만들고 연결 → 우리 토큰 내주기 순서로 정했어요. 시스템 구성에서는 인증 서버가 카카오 로그인과 이야기하고, 회원 DB·토큰 저장소·시크릿 보관을 두고, 서비스 API 가 토큰을 검증하게 했어요.",
  outro:
    "사용자 브라우저가 카카오에서 받아 온 인가 코드를 인증 서버가 시크릿과 함께 토큰으로 바꾸고, 회원 DB 에서 계정 연결을 찾거나 만들고, 리프레시 토큰을 토큰 저장소에 두고 우리 토큰을 내주며, 서비스 API 는 공개 키로 직접 검증하는 순서를 정했어요. 다음 단계(상태 변화)에서는 로그인이 거치는 상태를 정해요.",
  steps: [
    {
      id: "actors",
      goal: "소셜 로그인에 참여하는 쪽",
      example: "참여자로 사용자 브라우저, 인증 서버, 카카오 로그인, 회원 DB, 토큰 저장소, 서비스 API 를 세워 줘",
      keywords: [["참여", "등장", "participant", "세워", "출연"]],
      text: lines(...ACTORS),
      say: "주고받는 순서는 누가 나오는지부터 정해요. 우리 쪽에는 인증 서버·회원 DB·토큰 저장소·서비스 API 가, 밖에는 카카오 로그인이 있어요. 사용자 브라우저는 둘 사이를 오가요.",
      miss: "카카오로 로그인해 우리 API 를 쓰기까지 누가 필요할까요? 우리 쪽과 바깥쪽을 나눠 말해 보세요.",
    },
    {
      id: "redirect",
      goal: "카카오로 보내고 인가 코드 받기",
      example: "브라우저를 카카오 로그인으로 보내고, 동의하면 인가 코드를 들고 인증 서버로 돌아오게 해 줘",
      keywords: [["인가 코드", "리디렉트", "돌아오", "돌려보내"]],
      text: lines(...ACTORS, ...REDIRECT),
      say: "인증 서버는 브라우저를 카카오로 보내면서 state 값을 함께 보내요. 카카오에서 동의하면 인가 코드가 붙어 우리 주소로 돌아오고, 인증 서버는 돌아온 state 가 보낸 것과 같은지 확인해요.",
      notes: [{ kind: "caution", text: "state 를 확인하지 않으면 남이 만든 인가 코드로 내 브라우저를 로그인시키는 공격에 당해요." }],
      miss: "카카오 화면은 우리 서버 밖에 있어요. 사용자를 거기로 보냈다가 다시 우리에게 돌아오게 하려면 무엇이 오가야 할까요?",
    },
    {
      id: "exchange",
      goal: "서버끼리 토큰 교환",
      example: "인증 서버가 클라이언트 시크릿으로 카카오에서 토큰을 받고 회원번호를 확인하게 해 줘",
      keywords: [["시크릿", "교환", "토큰 요청", "토큰을 받"]],
      text: lines(...ACTORS, ...REDIRECT, ...EXCHANGE),
      say: "토큰 교환은 브라우저가 아니라 인증 서버가 카카오와 직접 해요. 클라이언트 시크릿을 함께 내야 해서 밖에 보이면 안 되는 일이에요. 받은 카카오 토큰으로 카카오 회원번호를 확인해요.",
      miss: "인증 서버가 인가 코드를 받았어요. 누구인지 알아내려면 누구와 무엇을 주고받아야 할까요?",
    },
    {
      id: "member",
      goal: "회원번호로 우리 회원 찾기",
      example: "카카오 회원번호로 회원 DB 에서 연결된 회원을 찾고, 없으면 새로 만들어 이어 줘",
      keywords: [["연결된 회원", "계정 연결", "새로 만들", "회원을 만들", "회원을 찾"]],
      text: lines(...ACTORS, ...REDIRECT, ...EXCHANGE, ...MEMBER),
      say: "인증 서버는 '카카오 + 회원번호' 한 쌍으로 회원 DB 의 계정 연결을 찾아요. 있으면 그 회원으로 로그인하고, 처음이면 회원과 계정 연결을 새로 만들어요.",
      miss: "카카오 회원번호를 알았어요. 이 사람이 우리 회원 누구인지는 어디서 찾고, 없으면 무엇을 할까요?",
    },
    {
      id: "token",
      goal: "우리 토큰을 내주고 저장",
      example: "리프레시 토큰은 만료 시간과 함께 저장소에 두고, 액세스 토큰과 같이 내줘",
      keywords: [["리프레시", "액세스", "만료"]],
      text: lines(...ACTORS, ...REDIRECT, ...EXCHANGE, ...MEMBER, ...TOKEN),
      say: "인증 서버는 짧은 액세스 토큰(예: 15분)과 긴 리프레시 토큰(예: 14일)을 내줘요. 리프레시 토큰은 토큰 저장소에 만료 시간과 함께 두어, 로그아웃하거나 연결이 끊기면 지워서 막아요.",
      miss: "회원을 찾았어요. 앞으로 우리 서비스를 쓸 때 보여 줄 것을 내줘야 해요. 무엇을 내주고, 어디에 남겨 둘까요?",
    },
    {
      id: "api",
      goal: "API 는 토큰을 직접 검증",
      example: "서비스 API 는 요청마다 인증 서버에 묻지 않고 공개 키로 토큰 서명을 직접 검증하게 해 줘",
      keywords: [["공개 키", "공개키", "서명", "검증", "jwks"]],
      text: lines(
        ...ACTORS,
        ...REDIRECT,
        ...EXCHANGE,
        ...MEMBER,
        ...TOKEN,
        "  user->>api: 액세스 토큰으로 요청",
        "  Note over api: 공개 키로 서명과 만료를 직접 확인",
        "  api-->>user: 응답",
      ),
      say: "서비스 API 는 요청마다 인증 서버에 묻지 않아요. 인증 서버의 공개 키를 받아 두고, 액세스 토큰의 서명과 만료를 스스로 확인해요. 그래서 인증 서버가 잠깐 느려도 API 는 돌아요.",
      miss: "로그인이 끝나고 사용자가 API 를 불러요. 서비스 API 는 이 토큰이 진짜인지 누구에게 물어야 할까요?",
    },
  ],
};
