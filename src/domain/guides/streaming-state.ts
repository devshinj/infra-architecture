// 동영상 스트리밍 — ④ 상태 변화(상태). 영상 한 편이 올라와서 공개되고 내려가기까지.
// 주고받는 순서와 맞춘다: API 서버가 영상을 업로드 중으로 만들고, 다 올라오면 변환 대기열, 워커가 꺼내면 변환 중,
// 끝나면 공개, 실패하면 대기열로 돌아가 다시. 상태 이름은 `state "이름" as id` 로만 붙인다(rules/state.ts).
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const HEAD = "stateDiagram-v2";
const UPLOADING = '  state "업로드 중" as uploading';
const QUEUED = ['  state "변환 대기" as queued', '  state "변환 중" as transcoding'];
const PUBLISHED = '  state "공개" as published';
const FAILED = '  state "변환 실패" as failed';
const HIDDEN = '  state "비공개" as hidden';

const START = "  [*] --> uploading";
const QUEUE_MOVES = ["  uploading --> queued : 다 올라옴", "  queued --> transcoding : 워커가 꺼냄"];
const PUBLISH_MOVE = "  transcoding --> published : 변환 완료";
const FAIL_MOVES = ["  transcoding --> queued : 실패해 다시 시도", "  transcoding --> failed : 세 번 실패", "  failed --> [*]"];

export const STREAMING_STATE: TextGuideStage = {
  intro:
    "동영상 스트리밍에서 영상 한 편이 올라와서 공개되고 내려가기까지 어떤 상태를 거치는지 정해요. 업로더 화면의 '처리 중'·'공개' 표시와 시청자 목록에 보일지가 모두 이 상태로 정해져요.",
  recap:
    "업무 흐름에서 영상은 조각으로 올리기 → 화질별 변환(실패하면 다시) → 공개 → 재생 순서로 정했어요. 주고받는 순서에서는 API 서버가 영상을 업로드 중으로 만들고, 다 올라오면 변환 대기열에 작업이 들어가, 변환 워커가 끝내면 공개로 바꾸고 실패한 작업은 다시 꺼내지게 했어요.",
  outro:
    "영상이 업로드 중 → 변환 대기 → 변환 중 → 공개로 가고, 실패하면 변환 대기로 돌아가 다시, 여러 번 실패하면 변환 실패, 공개한 뒤 내리면 비공개로 가게 정했어요. 다음 단계(저장할 데이터)에서는 영상과 화질별 파일을 어디에 남길지 정해요.",
  steps: [
    {
      id: "uploading",
      goal: "영상의 첫 상태",
      example: "업로드를 시작하면 업로드 중 상태로 시작하게 해 줘",
      keywords: [["업로드 중", "업로드중", "첫 상태", "처음 상태"]],
      text: lines(HEAD, UPLOADING, START),
      say: "상태는 '이 영상이 지금 어디까지 왔나'를 한 낱말로 답하는 거예요. API 서버가 메타데이터 DB 에 영상을 만들고 서명 URL 을 내준 순간이 첫 상태, 업로드 중이에요.",
      notes: [{ kind: "flow", text: "검은 점([*])이 시작과 끝이에요. 화살표 옆 글은 상태를 바꾸는 사건이에요." }],
      miss: "업로더가 막 올리기 시작했을 때를 뭐라고 부를지 정해 보세요. 파일은 아직 다 오지 않았어요.",
    },
    {
      id: "queued",
      goal: "변환 대기와 변환 중",
      example: "다 올라오면 변환 대기, 워커가 꺼내 가면 변환 중으로 넘어가게 해 줘",
      keywords: [["변환 대기", "변환대기", "변환 중", "변환중", "꺼내"]],
      text: lines(HEAD, UPLOADING, ...QUEUED, START, ...QUEUE_MOVES),
      say: "다 올라와 대기열에서 차례를 기다리는 동안이 변환 대기, 워커가 꺼내 바꾸는 동안이 변환 중이에요. 둘을 나눠야 '쌓여서 늦은지, 바꾸다 늦은지'를 가려요.",
      miss: "원본이 다 올라왔어요. 대기열에서 기다릴 때와 워커가 바꾸고 있을 때를 나눠 보세요.",
    },
    {
      id: "published",
      goal: "변환이 끝나면 공개 상태",
      example: "변환이 끝나면 공개 상태로 가게 해 줘",
      keywords: [["변환이 끝", "변환 끝", "변환 완료", "다 만들어"]],
      text: lines(HEAD, UPLOADING, ...QUEUED, PUBLISHED, START, ...QUEUE_MOVES, PUBLISH_MOVE),
      say: "화질별 파일이 다 만들어지면 공개예요. 변환 워커가 메타데이터 DB 의 상태를 바꾸는 순간 목록과 검색에 나타나요. 공개 전에는 시청자에게 보이지 않아요.",
      miss: "변환 워커가 화질별 파일을 다 만들었어요. 이제 시청자에게 보여도 되는 상태를 뭐라고 부를까요?",
    },
    {
      id: "failed",
      goal: "변환 실패와 다시 시도",
      example: "작업이 실패하면 다시 기다리게 하고, 세 번 넘게 실패하면 변환 실패로 가게 해 줘",
      keywords: [["실패", "오류"]],
      text: lines(HEAD, UPLOADING, ...QUEUED, PUBLISHED, FAILED, START, ...QUEUE_MOVES, PUBLISH_MOVE, ...FAIL_MOVES),
      say: "변환 중 실패하면 작업이 대기열로 돌아가 변환 대기가 돼요. 같은 작업이 세 번(예시) 넘게 실패하면 변환 실패로 두고 업로더에게 알려요. 끝없이 되풀이하면 워커만 바빠요.",
      miss: "변환 중에 실패했어요. 다시 시도할 때와 포기할 때를 상태로 어떻게 나눌까요?",
    },
    {
      id: "hidden",
      goal: "공개한 영상 내리기",
      example: "업로더가 영상을 내리면 비공개로 두고, 다시 열면 돌아오게 해 줘",
      keywords: [["비공개", "내리", "숨기", "삭제"]],
      text: lines(
        HEAD,
        UPLOADING,
        ...QUEUED,
        PUBLISHED,
        FAILED,
        HIDDEN,
        START,
        ...QUEUE_MOVES,
        PUBLISH_MOVE,
        ...FAIL_MOVES,
        "  published --> hidden : 업로더가 내림",
        "  hidden --> published : 다시 공개",
        "  hidden --> [*]",
      ),
      say: "업로더가 영상을 내리면 비공개로 둬요. 파일은 지우지 않아 다시 공개하면 바로 돌아와요. 정말 지우면 끝으로 가고, 그때 버킷의 파일도 함께 지워요.",
      notes: [{ kind: "caution", text: "비공개로 바꿔도 CDN 엣지에 남은 조각은 캐시 기한까지 보일 수 있어요. 서명 쿠키로 권한을 확인하면 새로 받으려는 사람은 막아요." }],
      miss: "공개한 영상을 업로더가 잠시 숨기고 싶어해요. 지우지 않고 보이지만 않게 하려면 어디로 갈까요?",
    },
  ],
};
