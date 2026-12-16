// 영상 관리시스템(VMS) — ③ 주고받는 순서(시퀀스). 녹화 영상 내려받기 한 건이 신청부터 파일이 되기까지.
// 참여자 이름은 구성도 VMS 대본과 같게 쓴다(뷰어 PC·VMS 관리 서버·VMS DB·반출 승인자·내보내기 서버·녹화 서버·접속 기록 서버).
// 승인 뒤의 일은 `alt 승인` 안에 더한다. 시퀀스 글에는 큰따옴표를 쓰지 않는다(rules/sequence.ts). 메시지 내용에 `;`·`#` 를 넣지 않는다.
import type { TextGuideStage } from "./types";

const lines = (...ls: string[]): string => ls.join("\n");

const ACTORS = [
  "sequenceDiagram",
  "  participant pc as 뷰어 PC",
  "  participant mgmt as VMS 관리 서버",
  "  participant db as VMS DB",
  "  participant approver as 반출 승인자",
  "  participant exp as 내보내기 서버",
  "  participant rec as 녹화 서버",
];
const REQUEST = ["  pc->>mgmt: 내려받기 신청(카메라·구간·사유)", "  mgmt->>db: 신청 기록(승인 대기)", "  mgmt-->>pc: 접수됨"];
const APPROVE = ["  approver->>mgmt: 대기 신청 보기", "  approver->>mgmt: 승인 또는 반려", "  alt 승인", "    mgmt->>db: 승인 기록"];
const REJECT = ["  else 반려", "    mgmt->>db: 반려 기록", "    mgmt-->>pc: 반려 사유 안내", "  end"];
const JOB = "    mgmt->>exp: 작업 지시(카메라·구간·신청자)";
const BUILD = [
  "    exp->>rec: 구간 요청",
  "    Note over rec: 영상 저장소에서 그 구간 읽기",
  "    rec-->>exp: 구간 영상",
  "    Note over exp: 워터마크·암호·해시 넣어 파일 만들기",
  "    exp->>mgmt: 완료 보고(해시·보관 기한)",
];

export const VMS_SEQUENCE: TextGuideStage = {
  intro:
    "영상 관리시스템(VMS)에서 녹화 영상 내려받기 한 건이 신청부터 파일이 되기까지 무엇이 오가는지 정해요. 누가 결정하고, 무거운 일은 누가 맡고, 무엇을 기다리지 않는지가 이 단계의 핵심이에요.",
  recap:
    "업무 흐름에서 내려받기는 재생해 장면 확인 → 사유 적어 신청 → 승인(반려면 고쳐서 다시) → 워터마크·암호 넣은 파일 → 7일 안에 받기 순서로 정했어요. 시스템 구성에서는 VMS 관리 서버·VMS DB 가 신청과 승인을, 내보내기 서버가 파일 만들기를, 접속 기록 서버가 기록을 맡게 했어요.",
  outro:
    "뷰어 PC 의 신청을 VMS 관리 서버가 VMS DB 에 남기고, 반출 승인자가 승인하면 내보내기 서버에 작업을 넘겨, 내보내기 서버가 녹화 서버에서 구간을 받아 보호한 파일을 만들고, 뷰어 PC 가 받아 가며 모든 일이 접속 기록 서버에 남는 순서를 정했어요. 다음 단계(상태 변화)에서는 신청 한 건이 거치는 상태를 정해요.",
  steps: [
    {
      id: "actors",
      goal: "내려받기에 참여하는 쪽",
      example: "참여자로 뷰어 PC, VMS 관리 서버, VMS DB, 반출 승인자, 내보내기 서버, 녹화 서버를 세워 줘",
      keywords: [["참여", "등장", "participant", "세워", "출연"]],
      text: lines(...ACTORS),
      say: "주고받는 순서는 누가 나오는지부터 정해요. 신청과 승인은 VMS 관리 서버와 VMS DB 가, 파일 만들기는 따로 둔 내보내기 서버가 맡고, 영상은 녹화 서버에서 꺼내요. 승인자는 사람이에요.",
      miss: "녹화 영상 한 구간을 신청해 파일로 받기까지 누가 필요할까요? 사람과 서버를 함께 말해 보세요.",
    },
    {
      id: "request",
      goal: "신청을 관리 서버에 남기기",
      example: "뷰어 PC 에서 내려받기를 신청하면 VMS 관리 서버가 VMS DB 에 신청을 기록하게 해 줘",
      keywords: [["신청"], ["기록", "저장", "남기", "적"]],
      text: lines(...ACTORS, ...REQUEST),
      say: "운영자가 뷰어 PC 에서 카메라·시작·끝 시각·사유를 적어 신청하면 VMS 관리 서버가 VMS DB 에 승인 대기로 기록하고 접수됐다고 답해요. 파일은 아직 만들지 않아요.",
      miss: "운영자가 뷰어 PC 에서 신청을 눌렀어요. 그 신청은 누가 받아 어디에 남길까요?",
    },
    {
      id: "approve",
      goal: "승인자가 승인하거나 반려",
      example: "반출 승인자가 관리 서버에서 대기 목록을 보고 승인하거나 반려하게 해 줘",
      keywords: [["승인하", "승인되", "승인해", "반려"]],
      text: lines(...ACTORS, ...REQUEST, ...APPROVE, ...REJECT),
      say: "반출 승인자가 VMS 관리 서버에 로그인하면 기다리는 신청이 보여요. 사유와 구간을 살펴 승인하거나 반려하고, 결과는 VMS DB 에 남아요. 반려되면 운영자에게 사유가 가요.",
      miss: "신청이 승인 대기로 들어갔어요. 누가 어디서 그 신청을 보고, 결정한 결과는 어디에 남을까요?",
    },
    {
      id: "job",
      goal: "내보내기 서버에 작업 넘기기",
      example: "관리 서버가 내보내기 서버에 작업을 넘기고 기다리지 않게 해 줘",
      keywords: [
        ["내보내기 서버", "내보내기서버", "작업"],
        ["넘기", "넘겨", "기다리지", "지시"],
      ],
      text: lines(...ACTORS, ...REQUEST, ...APPROVE, JOB, ...REJECT),
      say: "파일 만들기는 몇 분 걸릴 수 있어서 관리 서버는 내보내기 서버에 작업만 넘기고 기다리지 않아요. 무거운 일을 따로 둔 서버가 맡으니 관리 서버의 로그인·권한 일이 느려지지 않아요.",
      miss: "승인이 났어요. 파일 만들기는 시간이 걸려요. 관리 서버가 직접 할까요, 누구에게 넘길까요?",
    },
    {
      id: "build",
      goal: "녹화 서버에서 구간을 받아 파일로",
      example: "내보내기 서버가 녹화 서버에서 그 구간을 받아 워터마크와 암호를 넣은 파일로 만들게 해 줘",
      keywords: [["워터마크", "암호", "해시", "구간을 받"]],
      text: lines(...ACTORS, ...REQUEST, ...APPROVE, JOB, ...BUILD, ...REJECT),
      say: "내보내기 서버는 그 카메라를 맡은 녹화 서버에 구간을 요청해 받아요. 받은 영상을 파일로 묶어 워터마크를 넣고 암호를 걸고 해시값을 계산한 뒤, 해시와 보관 기한을 관리 서버에 알려요.",
      miss: "내보내기 서버가 작업을 받았어요. 영상은 어디서 가져오고, 파일에는 무엇을 넣은 뒤 누구에게 알릴까요?",
    },
    {
      id: "download",
      goal: "받아 가고 기록 남기기",
      example: "준비됐다고 알리면 뷰어 PC 가 내보내기 서버에서 파일을 받고, 접속 기록 서버에 남기게 해 줘",
      keywords: [["접속 기록", "기록 서버", "받아 가", "파일을 받"]],
      text: lines(
        ...ACTORS,
        "  participant audit as 접속 기록 서버",
        ...REQUEST,
        ...APPROVE,
        JOB,
        ...BUILD,
        "    mgmt-->>pc: 파일 준비됨",
        "    pc->>exp: 파일 받기",
        "    mgmt->>audit: 신청·승인·내려받기 기록",
        ...REJECT,
      ),
      say: "관리 서버가 준비됐다고 알리면 뷰어 PC 가 내보내기 서버에서 파일을 받아요. 비밀번호는 다른 길로 받아요. 신청·승인·내려받기는 접속 기록 서버에 따로 남겨, VMS 안 기록을 지워도 원본이 남아요.",
      miss: "파일이 준비됐어요. 운영자에게 어떻게 알리고, 파일은 어디서 받으며, 이 일은 어디에 남길까요?",
    },
  ],
};
