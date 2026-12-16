// 지자체 연계 중계시스템 학습 대본. 실제 기관의 구성이 아니라 이런 시스템을 만들 때 흔히 쓰는 구성이다. 값은 모두 예시다.
import { RELAY_ER } from "./relay-er";
import { RELAY_FLOW } from "./relay-flow";
import { RELAY_ONPREM } from "./relay-onprem";
import { RELAY_SEQUENCE } from "./relay-sequence";
import { RELAY_STATE } from "./relay-state";
import type { Guide } from "./types";

export const RELAY: Guide = {
  id: "relay",
  title: "지자체 연계 중계시스템",
  intro: "지자체 안에 이미 있는 여러 시스템(VMS 포함)을 중계 서버 하나로 모으고, 망연계를 거쳐 다른 망의 중앙 중계시스템과 이어 한곳에서 관리하는 구성을 한 단계씩 만들어 봐요.",
  learns: ["기존 시스템을 고치지 않고 방식별로 붙이는 중계 서버", "망연계가 두 망 사이에서 하는 일과 정책", "보관 후 전달·중복 방지·장애 격리, 요청할 때만 올리는 영상"],
  envIntro:
    "이 주제는 온프레미스(기관 전산실)로 만들어요. 지자체 내부망과 통합관리망을 따로 그리고, 그 사이의 망연계·방화벽·전용 회선을 직접 다뤄요. 클라우드 대본은 아직 없어요.",
  variants: { onprem: RELAY_ONPREM },
  // 글 단계 대본(업무 흐름·주고받는 순서·상태 변화·저장할 데이터). 시스템 구성은 variants 다.
  textStages: { flow: RELAY_FLOW, sequence: RELAY_SEQUENCE, state: RELAY_STATE, er: RELAY_ER },
};
