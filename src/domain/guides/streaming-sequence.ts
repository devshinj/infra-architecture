// 동영상 스트리밍 — ③ 주고받는 순서(시퀀스). 영상 한 편이 올라가 화질별 파일이 되기까지.
// 참여자 이름은 구성도 스트리밍 대본과 같게 쓴다(업로더·API 서버·메타데이터 DB·원본 버킷·변환 대기열·변환 워커·변환본 버킷).
// 시퀀스 글에는 큰따옴표를 쓰지 않는다(rules/sequence.ts). 메시지 내용에 `;`·`#` 를 넣지 않는다.
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const ACTORS = [
  "sequenceDiagram",
  "  participant uploader as 업로더",
  "  participant api as API 서버",
  "  participant db as 메타데이터 DB",
  "  participant raw as 원본 버킷",
  "  participant queue as 변환 대기열",
  "  participant worker as 변환 워커",
  "  participant out as 변환본 버킷",
];
const OPEN = ["  uploader->>api: 업로드 시작(제목·크기)", "  api->>db: 영상 만들기(업로드 중)", "  api-->>uploader: 조각마다 서명 URL"];
const DIRECT = ["  uploader->>raw: 조각 바로 올리기(서명 URL)", "  raw-->>uploader: 올라감"];
const ENQUEUE = ["  raw->>queue: 다 올라옴 이벤트(변환 작업)", "  Note over queue: 변환은 기다리지 않고 대기열에 맡긴다"];
const TAKE = ["  worker->>queue: 작업 꺼내기", "  worker->>raw: 원본 내려받기"];
const MAKE = ["Note over worker: 화질별로 바꾸고 몇 초 조각으로 자르기", "worker->>out: 화질별 조각·재생 목록 저장", "worker->>db: 공개로 바꾸기"];

export const STREAMING_SEQUENCE: TextGuideStage = {
  intro:
    "동영상 스트리밍에서 영상 한 편이 올라가 화질별 파일이 되기까지 시스템 안에서 무엇이 오가는지 정해요. 큰 파일과 작은 요청이 어느 길로 다니고, 누구를 기다리지 않는지가 이 단계의 핵심이에요.",
  recap:
    "업무 흐름에서 영상은 조각으로 나눠 올리기 → 화질별 변환(실패하면 다시) → 공개 → 권한 확인 뒤 재생 순서로 정했어요. 시스템 구성에서는 API 서버와 메타데이터 DB, 원본 버킷·변환본 버킷, 변환 대기열과 변환 워커를 두고, 재생은 CDN 이 맡게 했어요.",
  outro:
    "API 서버는 영상을 메타데이터 DB 에 만들고 서명 URL 만 내주고, 업로더가 원본 버킷에 바로 올리면 변환 대기열에 작업이 들어가, 변환 워커가 화질별로 바꿔 변환본 버킷에 두고 공개로 바꾸는 순서를 정했어요. 실패한 작업은 지우지 않아 다시 꺼내져요. 다음 단계(상태 변화)에서는 영상 한 편이 거치는 상태를 정해요.",
  steps: [
    {
      id: "actors",
      goal: "영상 올리기에 참여하는 쪽",
      example: "참여자로 업로더, API 서버, 메타데이터 DB, 원본 버킷, 변환 대기열, 변환 워커, 변환본 버킷을 세워 줘",
      keywords: [["참여", "등장", "participant", "세워", "출연"]],
      text: lines(...ACTORS),
      say: "주고받는 순서는 누가 나오는지부터 정해요. 작은 요청을 받는 API 서버와 메타데이터 DB, 큰 파일을 담는 원본 버킷·변환본 버킷, 그 사이에서 일을 넘기는 변환 대기열과 변환 워커가 나와요.",
      miss: "영상 한 편이 올라가 화질별 파일이 되기까지 누가 필요할까요? 업로더부터 차례로 말해 보세요.",
    },
    {
      id: "open",
      goal: "업로드를 열고 서명 URL 받기",
      example: "업로더가 업로드를 시작하면 API 서버가 영상을 DB 에 만들고 조각마다 서명 URL 을 주게 해 줘",
      keywords: [["서명 url", "서명url", "서명된", "업로드 주소", "올릴 주소"]],
      text: lines(...ACTORS, ...OPEN),
      say: "API 서버는 영상 파일을 받지 않아요. 메타데이터 DB 에 영상을 업로드 중으로 만들고, 원본 버킷에 몇 분만 쓸 수 있는 서명 URL 을 조각마다 내줘요. 작은 요청만 서버를 지나요.",
      miss: "몇 GB 짜리 파일을 API 서버가 직접 받으면 서버가 버티기 어려워요. API 서버는 업로더에게 무엇만 내줄까요?",
    },
    {
      id: "direct",
      goal: "원본 버킷에 바로 올리기",
      example: "업로더가 받은 주소로 원본 버킷에 조각을 바로 올리게 해 줘",
      keywords: [["바로 올", "직접 올", "곧장 올"]],
      text: lines(...ACTORS, ...OPEN, ...DIRECT),
      say: "업로더는 받은 서명 URL 로 원본 버킷에 조각을 바로 올려요. 큰 파일이 API 서버를 거치지 않으니 서버 수를 업로드 양에 맞출 필요가 없어요. 끊긴 조각만 다시 올리면 돼요.",
      miss: "서명 URL 을 받았어요. 업로더는 그 주소로 무엇을 어디에 올릴까요? API 서버를 거쳐야 할까요?",
    },
    {
      id: "enqueue",
      goal: "다 올라오면 변환 대기열로",
      example: "원본이 다 올라오면 버킷이 변환 대기열에 작업을 넣게 해 줘",
      keywords: [["대기열", "큐"], ["넣", "쌓", "이벤트"]],
      text: lines(...ACTORS, ...OPEN, ...DIRECT, ...ENQUEUE),
      say: "원본이 다 올라오면 원본 버킷이 변환 대기열에 작업을 넣어요. 변환은 몇십 분 걸릴 수 있어 업로드 요청 안에서 기다리지 않아요. 쌓인 작업이 늘면 변환 워커를 늘려요.",
      miss: "파일이 다 올라왔어요. 오래 걸리는 변환을 업로더가 기다리게 할까요, 어딘가에 맡길까요?",
    },
    {
      id: "transcode",
      goal: "워커가 꺼내 화질별 변환",
      example: "변환 워커가 대기열에서 작업을 꺼내 화질별로 바꿔 결과 버킷에 저장하게 해 줘",
      keywords: [["꺼내", "화질별", "인코딩"]],
      text: lines(...ACTORS, ...OPEN, ...DIRECT, ...ENQUEUE, ...TAKE, ...MAKE.map((l) => `  ${l}`)),
      say: "변환 워커가 대기열에서 작업을 꺼내 원본을 내려받아요. 화질별로 바꾸고 몇 초짜리 조각과 재생 목록을 변환본 버킷에 저장한 뒤, 메타데이터 DB 의 영상을 공개로 바꿔요.",
      miss: "대기열에 변환 작업이 쌓였어요. 누가 꺼내서 무엇을 만들고, 다 되면 어디에 무엇을 알릴까요?",
    },
    {
      id: "failure",
      goal: "실패한 작업은 대기열로 돌아간다",
      example: "작업이 실패하면 대기열에서 지우지 않아 다시 보이게 하고, 여러 번 실패하면 변환 실패로 표시해 줘",
      keywords: [
        ["실패", "오류"],
        ["다시", "지우지", "재시도", "표시"],
      ],
      text: lines(
        ...ACTORS,
        ...OPEN,
        ...DIRECT,
        ...ENQUEUE,
        ...TAKE,
        "  alt 변환 성공",
        ...MAKE.map((l) => `    ${l}`),
        "    worker->>queue: 작업 지우기",
        "  else 변환 실패",
        "    Note over queue: 지우지 않은 작업은 잠시 뒤 다시 보인다",
        "    worker->>db: 여러 번 실패면 변환 실패로 바꾸기",
        "  end",
      ),
      say: "워커는 변환이 끝나야 대기열에서 작업을 지워요. 도중에 실패하거나 워커가 멈추면 지우지 않은 작업이 잠시 뒤 다시 보여 다른 워커가 이어 해요. 여러 번 실패한 작업은 변환 실패로 남겨요.",
      miss: "변환 워커가 작업 도중에 멈췄어요. 그 작업이 사라지지 않게 하려면 대기열에서 언제 지워야 할까요?",
    },
  ],
};
