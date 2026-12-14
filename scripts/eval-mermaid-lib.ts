/** Mermaid 문법 점검(eval-mermaid.ts)용 순수 도우미: 인자, 요청 목록, 판정, 종류별 집계. */
import type { TextKind } from "@/domain/diagramKinds";
import type { MermaidCheck, MermaidCheckFail } from "@/domain/mermaidCheck";

export const TEXT_KINDS: TextKind[] = ["sequence", "flowchart", "class", "state", "er"];

export interface EvalArgs {
  /** 요청마다 돌리는 횟수(기본 3) */
  runs: number;
  /** 실패한 답을 그대로 찍는다 */
  dump: boolean;
  /** 이 종류만(없으면 전부) */
  only: TextKind[] | null;
}

export function parseArgs(argv: string[]): EvalArgs {
  const valueOf = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const n = Math.floor(Number(valueOf("--runs")));
  const onlyRaw = valueOf("--only");
  let only: TextKind[] | null = null;
  if (onlyRaw) {
    const names = onlyRaw.split(",").map((s) => s.trim()).filter(Boolean);
    const bad = names.filter((s) => !TEXT_KINDS.includes(s as TextKind));
    if (bad.length) throw new Error(`모르는 종류: ${bad.join(", ")} (쓸 수 있는 것: ${TEXT_KINDS.join(", ")})`);
    only = names as TextKind[];
  }
  return { runs: Number.isFinite(n) && n >= 1 ? n : 3, dump: argv.includes("--dump"), only };
}

/** 점검 요청 하나. edit 은 지금 글(그 종류의 규칙 예시)을 고치게 한다. */
export interface EvalCase {
  id: string;
  mode: "new" | "edit";
  text: string;
}

/** 종류마다 새로 그리기 3, 고치기 3. 한글 이름·특수문자(괄호·슬래시·&·:·#·따옴표)가 든 요청을 섞는다. */
export const CASES: Record<TextKind, EvalCase[]> = {
  sequence: [
    { id: "new-login", mode: "new", text: "사용자가 로그인하면 웹 서버가 인증 서버에 토큰을 확인하고 결과를 돌려주는 흐름을 그려 줘" },
    { id: "new-names", mode: "new", text: "고객 → 주문 API → 결제 대행사(PG) → 은행 순서로 결제 승인 요청과 응답을 그려 줘. 승인 실패면 고객에게 \"결제 실패\" 안내" },
    { id: "new-special", mode: "new", text: "모바일 앱/웹이 API 게이트웨이(v2)로 'GET /orders?id=1&page=2' 를 보내고 캐시에 없으면 DB 를 조회하는 흐름. 5회 재시도는 반복으로" },
    { id: "edit-add", mode: "edit", text: "주문 완료 뒤 웹 서버가 알림 서버에 \"주문 완료 메일\" 을 보내는 단계를 더해 줘" },
    { id: "edit-rename", mode: "edit", text: "웹 서버 이름을 \"웹 서버 (A/B)\" 로 바꾸고 재고 조회 메시지를 \"재고 조회 #1: 수량 & 위치\" 로 바꿔 줘" },
    { id: "edit-remove", mode: "edit", text: "재고 없음 분기를 빼고, 데이터베이스 앞에 캐시 참여자를 넣어 먼저 캐시를 보게 해 줘" },
  ],
  flowchart: [
    { id: "new-login", mode: "new", text: "로그인 절차를 그려 줘: 아이디 입력, 비밀번호 확인, 틀리면 다시 입력, 맞으면 홈으로" },
    { id: "new-names", mode: "new", text: "주문 접수 → 결제 확인 → 출고 지시 → 배송 완료 순서도. 결제 실패면 \"주문 취소\" 로 끝나게" },
    { id: "new-special", mode: "new", text: "배치 작업 흐름: 'CSV 파일(일/월)' 읽기 → 검증(#행 > 0 & 형식 OK?) → 적재 또는 오류 보고. 오류 보고는 따로 묶어 줘" },
    { id: "edit-add", mode: "edit", text: "결제 다음에 \"쿠폰 적용\" 단계를 넣어 줘" },
    { id: "edit-rename", mode: "edit", text: "\"주문 저장소\" 를 \"주문 DB (주/보조)\" 로 바꾸고 품절 안내 옆에 \"재입고 알림 신청?\" 분기를 더해 줘" },
    { id: "edit-remove", mode: "edit", text: "배송 묶음을 없애고 포장·발송을 그냥 이어 주고, 방향을 왼쪽에서 오른쪽으로 바꿔 줘" },
  ],
  class: [
    { id: "new-login", mode: "new", text: "회원, 게시글, 댓글 클래스를 그려 줘. 회원은 여러 게시글을 쓰고 게시글에는 댓글이 여러 개 달린다" },
    { id: "new-names", mode: "new", text: "도서관 대출 모델: 도서, 회원, 대출 기록. 대출 기록은 도서와 회원을 하나씩 가리킨다. 한글 이름으로 보여 줘" },
    { id: "new-special", mode: "new", text: "저장소 인터페이스 Repository<T> 와 그것을 구현하는 주문 저장소(OrderRepo)를 그려 줘. find(id: string) 와 save(item: T) 메서드" },
    { id: "edit-add", mode: "edit", text: "결제 클래스를 더해서 주문과 1:1 로 잇고 금액·결제 수단 속성을 넣어 줘" },
    { id: "edit-rename", mode: "edit", text: "주문 상품 이름을 \"주문 상품 (옵션 포함)\" 으로 바꾸고 수량 & 단가 속성을 더해 줘" },
    { id: "edit-remove", mode: "edit", text: "gift_order 상속을 빼고 주문에 cancel() 메서드를 더해 줘" },
  ],
  state: [
    { id: "new-login", mode: "new", text: "문서 결재 상태를 그려 줘: 작성 중, 결재 대기, 승인, 반려. 반려되면 다시 작성 중으로" },
    { id: "new-names", mode: "new", text: "택배 상태 흐름: 접수, 집하, 배송 중, 배송 완료, 반송. 배송 중에 주소 오류면 반송" },
    { id: "new-special", mode: "new", text: "서버 상태: 시작 중(부팅) → 정상 → 점검/패치 → 정상. 오류 시 '장애 (P1)' 로 가고 복구되면 정상. 장애 안에 원인 분석·조치 하위 상태를 넣어 줘" },
    { id: "edit-add", mode: "edit", text: "결제 중에서 \"환불\" 상태로 가는 전이를 더해 줘" },
    { id: "edit-rename", mode: "edit", text: "\"결제 중\" 을 \"결제 중 (PG/카드)\" 로 바꾸고 거절 전이 글을 \"거절 #한도초과\" 로 바꿔 줘" },
    { id: "edit-remove", mode: "edit", text: "거절 전이를 없애고 완료 뒤에 \"보관\" 상태를 거쳐 끝나게 해 줘" },
  ],
  er: [
    { id: "new-login", mode: "new", text: "회원과 게시글, 댓글 테이블 관계도를 그려 줘. 회원 1명은 게시글 여러 개, 게시글 하나에 댓글 여러 개" },
    { id: "new-names", mode: "new", text: "학원 관리: 학생, 강좌, 수강 신청. 학생과 강좌는 수강 신청으로 다대다. 컬럼 설명은 한글로" },
    { id: "new-special", mode: "new", text: "상품(product)과 재고(stock_by_warehouse) 관계. 재고에는 창고 코드(A/B), 수량 & 위치, '최종 입고일' 컬럼" },
    { id: "edit-add", mode: "edit", text: "결제 테이블을 더해 주문과 1:1 로 이어 줘. 결제에는 금액과 결제 수단" },
    { id: "edit-rename", mode: "edit", text: "customer 의 name 설명을 \"이름 (실명/별명)\" 으로 바꾸고 email & phone 컬럼을 더해 줘" },
    { id: "edit-remove", mode: "edit", text: "order_item 과의 관계를 없애고 shop_order 에 total 금액 컬럼을 넣어 줘" },
  ],
};

/** 판정 사유. 검사 실패 사유 넷에 블록 문제 셋을 더한다. */
export type FailReason = MermaidCheckFail["reason"] | "no_block" | "unclosed" | "empty";

export interface Answer {
  block: string | null;
  closed: boolean;
}

/** 블록 모양만으로 갈리는 실패(검사 전). 검사할 블록이면 null. 순서는 대화 차례(textTurn)와 같다. */
export function blockProblem(ans: Answer): "no_block" | "unclosed" | "empty" | null {
  if (ans.block === null) return "no_block";
  if (!ans.closed) return "unclosed";
  if (ans.block.trim() === "") return "empty";
  return null;
}

/** 검사 결과까지 본 한 번의 판정: 통과면 null. */
export function judgeAnswer(ans: Answer, check?: MermaidCheck): FailReason | null {
  const p = blockProblem(ans);
  if (p) return p;
  if (!check) throw new Error("검사할 블록인데 검사 결과가 없음");
  return check.ok ? null : check.reason;
}

/** 다시 쓰게 할 때 모델에 줄 실패(대화 차례와 같은 문구). 블록이 없으면 다시 쓰게 하지 않는다(null). */
export function retryFail(reason: FailReason, check?: MermaidCheck): MermaidCheckFail | null {
  if (reason === "no_block") return null;
  if (reason === "unclosed") return { ok: false, reason: "syntax", message: "```mermaid 블록이 ``` 로 닫히지 않았어요(글이 끊겼어요)" };
  if (reason === "empty") return { ok: false, reason: "syntax", message: "```mermaid 블록이 비어 있어요" };
  return check && !check.ok ? check : null;
}

/** 요청 한 번 돌린 결과: 시도마다 사유(통과면 null). 마지막이 null 이면 다시 쓰기 포함 통과. */
export interface RunResult {
  kind: TextKind;
  caseId: string;
  attempts: (FailReason | null)[];
}

export interface KindSummary {
  kind: TextKind;
  runs: number;
  firstPass: number;
  finalPass: number;
  /** 모든 시도의 실패 사유 수 */
  reasons: Partial<Record<FailReason, number>>;
}

export function summarize(results: RunResult[]): KindSummary[] {
  const out = new Map<TextKind, KindSummary>();
  for (const r of results) {
    const s = out.get(r.kind) ?? { kind: r.kind, runs: 0, firstPass: 0, finalPass: 0, reasons: {} };
    s.runs++;
    if (r.attempts[0] === null) s.firstPass++;
    if (r.attempts.at(-1) === null) s.finalPass++;
    for (const a of r.attempts) if (a !== null) s.reasons[a] = (s.reasons[a] ?? 0) + 1;
    out.set(r.kind, s);
  }
  return TEXT_KINDS.flatMap((k) => (out.has(k) ? [out.get(k)!] : []));
}

const rate = (n: number, of: number) => `${n}/${of} (${of ? Math.round((n / of) * 100) : 0}%)`;

/** 표 줄: 종류 · 첫 답 통과율 · 다시 쓰기 포함 통과율 · 실패 사유 수. */
export function summaryRows(sums: KindSummary[]): string[][] {
  return sums.map((s) => [
    s.kind,
    rate(s.firstPass, s.runs),
    rate(s.finalPass, s.runs),
    Object.entries(s.reasons)
      .map(([k, n]) => `${k} ${n}`)
      .join(" · ") || "-",
  ]);
}
