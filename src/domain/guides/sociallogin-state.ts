// SNS 로그인 연동 앱 — ④ 상태 변화(상태). 로그인 한 번으로 생긴 리프레시 토큰(로그인 세션)의 상태.
// 구성도 대본과 맞춘다: 새 토큰을 받을 때 리프레시 토큰을 교체하고(쓴 것으로 표시), 카카오 연결 끊기 알림이 오면 폐기한다.
// 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const ACTIVE = '  state "사용 중" as active';
const ROTATED = '  state "교체됨" as rotated';
const EXPIRED = '  state "만료" as expired';
const REVOKED = '  state "폐기" as revoked';

const START = "  [*] --> active";
const ROTATE_MOVES = ["  active --> rotated : 새 토큰 받음", "  rotated --> [*]"];
const EXPIRE_MOVES = ["  active --> expired : 14일 지남", "  expired --> [*]"];
const REVOKE_MOVES = ["  active --> revoked : 로그아웃·연결 끊기", "  revoked --> [*]"];

export const SOCIAL_LOGIN_STATE: TextGuideStage = {
  intro:
    "SNS 로그인 연동 앱에서 로그인 한 번으로 생긴 리프레시 토큰이 어떤 상태를 거치는지 정해요. 언제까지 로그인이 이어지고, 언제 다시 로그인해야 하는지가 이 상태로 정해져요.",
  recap:
    "업무 흐름에서 로그인이 끝나면 우리 토큰을 내주기로 했어요. 시스템 구성에서는 카카오 연결 끊기 알림을 받으면 그 회원의 리프레시 토큰을 폐기하게 했어요. 주고받는 순서에서는 인증 서버가 짧은 액세스 토큰과 긴 리프레시 토큰을 내주고, 리프레시 토큰은 토큰 저장소에 만료 시간과 함께 두었어요.",
  outro:
    "리프레시 토큰이 사용 중에서 새 토큰을 받으면 교체됨으로 바뀌고, 14일이 지나면 만료, 로그아웃·연결 끊기나 옛 토큰 재사용이면 폐기로 가게 정했어요. 다음 단계(저장할 데이터)에서는 회원과 계정 연결을 어디에 남길지 정해요.",
  steps: [
    {
      id: "active",
      goal: "리프레시 토큰의 첫 상태",
      example: "로그인에 성공하면 리프레시 토큰이 사용 중 상태로 시작하게 해 줘",
      keywords: [["사용 중", "사용중", "첫 상태", "처음 상태", "발급"]],
      text: lines(HEAD, ACTIVE, START),
      say: "상태는 '이 로그인이 지금 어떤가'를 한 낱말로 답하는 거예요. 로그인에 성공해 리프레시 토큰을 내준 순간이 첫 상태, 사용 중이에요. 이 동안은 다시 로그인하지 않아도 돼요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "로그인이 막 끝나 리프레시 토큰을 받았을 때를 뭐라고 부를지 정해 보세요.",
    },
    {
      id: "rotate",
      goal: "새 토큰을 받으면 교체됨",
      example: "새 액세스 토큰을 받을 때마다 옛 리프레시 토큰은 교체됨으로 바꿔 줘",
      keywords: [["교체됨", "새 토큰", "새로 받"]],
      text: lines(HEAD, ACTIVE, ROTATED, START, ...ROTATE_MOVES),
      say: "리프레시 토큰으로 새 액세스 토큰을 받을 때 리프레시 토큰도 새것으로 바꿔요. 옛것은 교체됨이 되고, 새것이 사용 중으로 이어져요. 토큰이 새어도 쓸 수 있는 기간이 짧아져요.",
      miss: "액세스 토큰은 15분이면 끝나요. 다시 받을 때 리프레시 토큰은 그대로 둘까요, 바꿀까요?",
    },
    {
      id: "expire",
      goal: "기한이 지나면 만료",
      example: "14일 동안 쓰지 않으면 만료되게 하고 다시 로그인하게 해 줘",
      keywords: [["14일", "기한", "유효 기간", "만료"]],
      text: lines(HEAD, ACTIVE, ROTATED, EXPIRED, START, ...ROTATE_MOVES, ...EXPIRE_MOVES),
      say: "리프레시 토큰도 기한이 있어요. 14일(예시) 동안 새로 받지 않으면 만료되고, 사용자는 카카오로 다시 로그인해요. 토큰 저장소에 만료 시간을 걸어 두면 저절로 지워져요.",
      miss: "사용자가 한참 앱을 열지 않았어요. 리프레시 토큰을 영원히 살려 둘까요?",
    },
    {
      id: "revoke",
      goal: "로그아웃·연결 끊기는 폐기",
      example: "로그아웃하거나 카카오 연결을 끊으면 폐기로 가게 해 줘",
      keywords: [["로그아웃", "연결을 끊", "연결 끊", "폐기", "탈퇴"]],
      text: lines(HEAD, ACTIVE, ROTATED, EXPIRED, REVOKED, START, ...ROTATE_MOVES, ...EXPIRE_MOVES, ...REVOKE_MOVES),
      say: "사용자가 로그아웃하거나 카카오에서 우리 앱과 연결을 끊으면 기한이 남아도 바로 폐기해요. 연결 끊기는 카카오가 알림(웹훅)으로 알려 주고, 인증 서버가 그 회원의 토큰을 지워요.",
      miss: "기한이 남았는데도 더는 쓰면 안 되는 때가 있어요. 사용자나 카카오 쪽에서 일어나는 일을 떠올려 보세요.",
    },
    {
      id: "reuse",
      goal: "옛 토큰이 다시 오면 폐기",
      example: "이미 바뀐 옛 토큰이 다시 쓰이면 도난으로 보고 그 회원의 토큰을 모두 막아 줘",
      keywords: [["옛 토큰", "다시 쓰", "재사용", "도난", "훔친"]],
      text: lines(
        HEAD,
        ACTIVE,
        ROTATED,
        EXPIRED,
        REVOKED,
        START,
        ...ROTATE_MOVES,
        ...EXPIRE_MOVES,
        ...REVOKE_MOVES,
        "  rotated --> revoked : 옛 토큰 재사용",
      ),
      say: "교체됨인 옛 토큰이 다시 들어오면 누군가 훔쳐 쓴다는 신호예요. 진짜 사용자와 도둑 중 누구인지 모르니, 그 회원의 토큰을 모두 폐기하고 다시 로그인하게 해요.",
      notes: [{ kind: "caution", text: "그래서 교체된 토큰도 바로 지우지 않고 기한까지 '교체됨'으로 남겨 둬요. 남아 있어야 재사용을 알아채요." }],
      miss: "교체됨이 된 옛 토큰이 또 왔어요. 실수일 수도, 도둑일 수도 있어요. 어떤 상태로 보낼까요?",
    },
  ],
};
