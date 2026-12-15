import http from "node:http";

// samples.ts 는 서버 모듈(env 검증)을 끌어오므로 먼저 자리표시자 값을 둔다(반드시 첫 import).
import "./fake-env";

import spike from "../../docs/superpowers/spike/spike-results.json";
import { DIAGRAM_KINDS, kindDef, type TextKind } from "../../src/domain/diagramKinds";
import { GUIDE_LIST } from "../../src/domain/guides";
import { normalizeUtterance } from "../../src/domain/guides/judge";
import { ASK_PROMPT, EXPLAIN_EDGE_PROMPT, EXPLAIN_GROUP_PROMPT, EXPLAIN_NODE_PROMPT, FLOW_SUGGEST_PROMPT, WARNING_PROMPT } from "../../src/server/chat/prompt";
import { buildTextMessages } from "../../src/server/chat/textPrompt";
import { RULES } from "../../src/server/mermaid/rules";
import { convertSpikeScenario, type SpikeState } from "../../src/server/samples";
import { FAKE_PORT } from "./fake-config";

const MODEL = "qwen3.8-flash-next";
const FAST_MS = 80;
const SLOW_MS = 600;

const s1 = (spike.scenarios as unknown as { id: string; state: SpikeState }[]).find((s) => s.id === "s1")!;

/** s1 을 샘플 가져오기와 같은 변환을 거쳐 명령 줄(부모 먼저 그룹 → 노드 → 연결 → 가정)로 만든다. */
function s1Lines(): string[] {
  const st = convertSpikeScenario(s1.state);
  const lines: unknown[] = [{ op: "say", text: "쇼핑몰 구성을 그리겠습니다." }];
  for (const g of Object.values(st.groups)) {
    lines.push({ op: "add_group", id: g.id, group_kind: g.groupKind, label: g.label, parent: g.parent });
  }
  for (const n of Object.values(st.nodes)) {
    lines.push({ op: "add_node", id: n.id, kind: n.kind, label: n.label, ...(n.sub ? { sub: n.sub } : {}), parent: n.parent, attrs: n.attrs });
  }
  for (const e of Object.values(st.edges)) {
    lines.push({ op: "add_edge", id: e.id, from: e.from, to: e.to, edge_kind: e.edgeKind, ...(e.label ? { label: e.label } : {}) });
  }
  for (const a of Object.values(st.assumptions)) lines.push({ op: "set_assumption", key: a.key, value: a.value });
  return lines.map((l) => JSON.stringify(l));
}

export const S1_NODE_COUNT = Object.keys(s1.state.nodes).length;

/** 흐름 E2E: s1 의 실제 연결 id 로 첫 연결부터 이어지는 길(최대 4단계)을 흐름 하나로 만든다. */
export const S1_FLOW_ID = "order";
const s1Edges = () => Object.values(convertSpikeScenario(s1.state).edges);

/** start 연결부터 이어지는 길(최대 4단계). */
function s1Steps(start: number): { edge: string; from: string; short: string; text: string }[] {
  const edges = s1Edges();
  const steps: { edge: string; from: string; short: string; text: string }[] = [];
  let e: (typeof edges)[number] | undefined = edges[start];
  while (e && steps.length < 4) {
    const cur: (typeof edges)[number] = e;
    steps.push({ edge: cur.id, from: cur.from, short: `${steps.length + 1}번 요청`, text: `${cur.from} 에서 ${cur.to} 로 요청을 보낸다` });
    e = edges.find((x) => x.from === cur.to && !steps.some((s) => s.edge === x.id));
  }
  return steps;
}

/** 주문하기 흐름(s1Steps(0))이 시작하는 노드의 이름. 노드 정보의 "지나는 흐름" E2E 가 이 노드를 고른다. */
export const S1_FLOW_START_LABEL = (() => {
  const st = convertSpikeScenario(s1.state);
  return st.nodes[s1Steps(0)[0]!.from]!.label;
})();

function s1FlowLines(): string[] {
  return [
    JSON.stringify({ op: "say", text: "주문 흐름을 그렸어요." }),
    JSON.stringify({ op: "add_flow", id: S1_FLOW_ID, name: "주문하기", origin: "user", result: "주문 결과를 돌려받는다", steps: s1Steps(0) }),
  ];
}

/** 흐름 제안: s1 의 앞 연결 셋에서 시작하는 흐름 3개(사용자 2 · 시스템 1). */
export const S1_SUGGEST_FLOW_IDS = ["suggest-1", "suggest-2", "suggest-3"];
function s1SuggestLines(): string[] {
  const names = ["상품 보기", "주문하기", "정산 배치"];
  return S1_SUGGEST_FLOW_IDS.map((id, i) =>
    JSON.stringify({ op: "add_flow", id, name: names[i], origin: i === 2 ? "system" : "user", result: "결과를 돌려받는다", steps: s1Steps(i) }),
  );
}

/**
 * 망 경계 E2E("망분리"): 업무망·인터넷망 두 망, 망 밖의 망연계 솔루션, 그것을 거치는 연결 둘(API 양방향)과
 * 경계 노드 없이 망을 바로 넘는 연결 하나(파일 단방향 → network_direct 경고).
 */
export const NET = {
  officePc: "office-pc",
  officeWas: "office-was",
  link: "netlink",
  inetWeb: "inet-web",
  edgePcWas: "e-pc-was",
  edgeWasLink: "e-was-link",
  edgeLinkWeb: "e-link-web",
  edgeDirect: "e-pc-web",
} as const;
export const NET_NODE_COUNT = 4;
function netLines(): string[] {
  return [
    { op: "say", text: "망분리 구성을 그리겠습니다." },
    { op: "add_group", id: "zone-office", group_kind: "network_zone", label: "업무망", parent: null },
    { op: "add_group", id: "zone-internet", group_kind: "network_zone", label: "인터넷망", parent: null },
    { op: "add_node", id: NET.officePc, kind: "client_web", label: "업무 PC", parent: "zone-office" },
    { op: "add_node", id: NET.officeWas, kind: "was", label: "업무 서버", parent: "zone-office" },
    { op: "add_node", id: NET.link, kind: "network_link", label: "망연계", parent: null },
    { op: "add_node", id: NET.inetWeb, kind: "web_server", label: "인터넷 서버", parent: "zone-internet" },
    { op: "add_edge", id: NET.edgePcWas, from: NET.officePc, to: NET.officeWas, edge_kind: "request", label: "HTTPS 443" },
    { op: "add_edge", id: NET.edgeWasLink, from: NET.officeWas, to: NET.link, edge_kind: "request", label: "자료 전송", payload: "api", direction: "two_way" },
    { op: "add_edge", id: NET.edgeLinkWeb, from: NET.link, to: NET.inetWeb, edge_kind: "request", label: "자료 전달", payload: "api", direction: "two_way" },
    { op: "add_edge", id: NET.edgeDirect, from: NET.officePc, to: NET.inetWeb, edge_kind: "request", label: "직접 접속", payload: "file", direction: "one_way" },
  ].map((l) => JSON.stringify(l));
}

/** 망분리 구성의 흐름 제안: 망연계를 거치는 사용자 흐름 하나, 바로 넘는 시스템 흐름 하나. */
function netSuggestLines(): string[] {
  const step = (edge: string, from: string, short: string, text: string) => ({ edge, from, short, text });
  return [
    {
      op: "add_flow",
      id: "net-send",
      name: "자료 보내기",
      origin: "user",
      result: "인터넷 서버가 받은 결과를 돌려준다",
      steps: [
        step(NET.edgePcWas, NET.officePc, "자료 올리기", "업무 PC 에서 업무 서버로 자료를 올린다"),
        step(NET.edgeWasLink, NET.officeWas, "망연계로 전송", "업무 서버가 망연계 솔루션으로 자료를 보낸다"),
        step(NET.edgeLinkWeb, NET.link, "인터넷망 전달", "망연계 솔루션이 검사한 자료를 인터넷 서버로 넘긴다"),
      ],
    },
    {
      op: "add_flow",
      id: "net-direct",
      name: "직접 내려받기",
      origin: "system",
      result: "파일이 인터넷 서버에 남는다",
      steps: [step(NET.edgeDirect, NET.officePc, "바로 접속", "업무 PC 가 인터넷 서버로 바로 파일을 보낸다")],
    },
  ].map((l) => JSON.stringify(l));
}

/**
 * 망 지식 E2E. "GCloud 인터넷망": 행정망 PC → 방화벽 → (AI 가 추정으로 넣은 망연계) → GCloud WAS.
 * 새로 그리는 차례라 대신한 연결이 없으므로, 되돌리면 방화벽 → WAS 가 바로 이어진다(방화벽은 행정망 안이라 망 짝이 남는다).
 * "업무존": 행정망 PC → 방화벽 → G-클라우드 업무존 WAS(망연계 없음). 기본 규칙(내부 ↔ 내부)으로는 방화벽이면 되지만
 * 기관 규칙을 넣으면 망연계 필요 예상이 뜬다.
 */
export const ADMIN = {
  zoneAdmin: "zone-admin",
  zoneGcloud: "zone-gcloud",
  zoneWork: "zone-work",
  pc: "admin-pc",
  fw: "admin-fw",
  link: "admin-link",
  was: "gcloud-was",
  workWas: "work-was",
} as const;
export const ADMIN_NODE_COUNT = 4;
export const WORK_NODE_COUNT = 3;
function adminLines(): string[] {
  return [
    { op: "say", text: "행정망과 GCloud 인터넷망 사이에 망연계를 넣어 그렸어요." },
    { op: "add_group", id: ADMIN.zoneAdmin, group_kind: "network_zone", label: "행정망", parent: null },
    { op: "add_group", id: ADMIN.zoneGcloud, group_kind: "network_zone", label: "GCloud 인터넷망", parent: null },
    { op: "set_zone_type", id: ADMIN.zoneAdmin, type: "admin-net" },
    { op: "set_zone_type", id: ADMIN.zoneGcloud, type: "gcloud-internet" },
    { op: "add_node", id: ADMIN.pc, kind: "client_web", label: "행정망 PC", parent: ADMIN.zoneAdmin },
    { op: "add_node", id: ADMIN.fw, kind: "firewall", label: "행정망 방화벽", parent: ADMIN.zoneAdmin },
    { op: "add_node", id: ADMIN.link, kind: "network_link", label: "망연계 솔루션", parent: null, guess: true },
    { op: "add_node", id: ADMIN.was, kind: "was", label: "GCloud WAS", parent: ADMIN.zoneGcloud },
    { op: "add_edge", id: "e-pc-fw", from: ADMIN.pc, to: ADMIN.fw, edge_kind: "request", label: "HTTPS 443" },
    { op: "add_edge", id: "e-fw-link", from: ADMIN.fw, to: ADMIN.link, edge_kind: "request", label: "자료 전달", payload: "api", direction: "two_way" },
    { op: "add_edge", id: "e-link-was", from: ADMIN.link, to: ADMIN.was, edge_kind: "request", label: "자료 전달", payload: "api", direction: "two_way" },
  ].map((l) => JSON.stringify(l));
}
function workLines(): string[] {
  return [
    { op: "say", text: "행정망과 G-클라우드 업무존을 방화벽으로 이어 그렸어요." },
    { op: "add_group", id: ADMIN.zoneAdmin, group_kind: "network_zone", label: "행정망", parent: null },
    { op: "add_group", id: ADMIN.zoneWork, group_kind: "network_zone", label: "G-클라우드 업무존", parent: null },
    { op: "set_zone_type", id: ADMIN.zoneAdmin, type: "admin-net" },
    { op: "set_zone_type", id: ADMIN.zoneWork, type: "gcloud-internal" },
    { op: "add_node", id: ADMIN.pc, kind: "client_web", label: "행정망 PC", parent: ADMIN.zoneAdmin },
    { op: "add_node", id: ADMIN.fw, kind: "firewall", label: "행정망 방화벽", parent: ADMIN.zoneAdmin },
    { op: "add_node", id: ADMIN.workWas, kind: "was", label: "업무존 WAS", parent: ADMIN.zoneWork },
    { op: "add_edge", id: "e-pc-fw", from: ADMIN.pc, to: ADMIN.fw, edge_kind: "request", label: "HTTPS 443" },
    { op: "add_edge", id: "e-fw-was", from: ADMIN.fw, to: ADMIN.workWas, edge_kind: "request", label: "자료 전달", payload: "api", direction: "two_way" },
  ].map((l) => JSON.stringify(l));
}

type Msg = { role: string; content: string };

/** 흐름 제안 요청의 사용자 글(현재 구성 요약). */
const suggestText = (messages: Msg[]) => [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

/**
 * 출력 한도 E2E("끊김"): 첫 요청은 노드 둘과 끊긴 줄로 finish_reason "length", 이어 쓰기 요청(현재 구성에 cut-2 가 있음)은
 * 남은 노드와 연결로 끝낸다. 한 차례에 노드 3 · 연결 2 가 되고 버전은 하나다.
 */
export const CUT_NODE_COUNT = 3;
function cutLines(last: string): { lines: string[]; delay: number; finish: "stop" | "length"; tail?: string } {
  const n = (id: string) => JSON.stringify({ op: "add_node", id, kind: "was", label: `끊김 서버 ${id.slice(-1)}`, parent: null });
  const e = (a: string, b: string) => JSON.stringify({ op: "add_edge", id: `e-${a}-${b}`, from: a, to: b, edge_kind: "request" });
  if (!last.includes("노드 cut-2 ")) {
    return { delay: SLOW_MS, finish: "length", lines: [JSON.stringify({ op: "say", text: "큰 구성을 그립니다." }), n("cut-1"), n("cut-2")], tail: '{"op":"add_node","id":"cut-3","la' };
  }
  return { delay: SLOW_MS, finish: "stop", lines: [n("cut-3"), e("cut-1", "cut-2"), e("cut-2", "cut-3")] };
}

async function linesFor(messages: Msg[]): Promise<{ lines: string[]; delay: number; finish?: "stop" | "length"; tail?: string }> {
  const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const reqAt = last.lastIndexOf("요청: ");
  const request = reqAt >= 0 ? last.slice(reqAt + 4) : last;
  const delay = request.includes("천천히") ? SLOW_MS : FAST_MS;
  if (request.includes("끊김")) return cutLines(last);
  const refs = /참조 노드:\n([\s\S]*?)\n\n요청: /.exec(last)?.[1] ?? "없음";
  if (refs !== "없음") {
    const id = refs.split("\n")[0]!.split(" ")[0]!;
    return {
      delay,
      lines: [JSON.stringify({ op: "update_node", id, attrs: { ram: "32GB" } }), JSON.stringify({ op: "say", text: "RAM 을 32GB 로 바꿨어요." })],
    };
  }
  // 구조 가정 변경: 새 영역(IDC)을 만들고, 유지할 노드를 옮긴 뒤, 남은 AWS 영역을 지우고, 남은 노드를 다시 잇는다.
  if (request.includes("가정 변경: 환경")) {
    return {
      delay,
      lines: [
        JSON.stringify({ op: "add_group", id: "idc-main", group_kind: "idc", label: "사내 IDC", parent: null }),
        JSON.stringify({ op: "update_node", id: "was-1", parent: "idc-main" }),
        JSON.stringify({ op: "update_node", id: "db-rdb", parent: "idc-main" }),
        JSON.stringify({ op: "remove_group", id: "aws-region" }),
        JSON.stringify({ op: "add_edge", id: "e-idc-was-db", from: "was-1", to: "db-rdb", edge_kind: "request", label: "TCP 3306" }),
        JSON.stringify({ op: "say", text: "사내 IDC 구성으로 바꿨어요." }),
      ],
    };
  }
  // 경고 E2E: "공개DB 다시" 는 같은 DB 를 고쳐(명령 1개 이상 적용) 경고 점검이 다시 돌게 한다. "공개DB" 보다 먼저 맞춘다.
  if (request.includes("공개DB 다시")) {
    return { lines: [JSON.stringify({ op: "update_node", id: "pubdb", attrs: { version: "8.0" } }), JSON.stringify({ op: "say", text: "DB 를 고쳤어요." })], delay };
  }
  // 긴이름: 노드 폭에서 잘리는 긴 이름의 노드 하나(말풍선 E2E).
  if (request.includes("긴이름")) {
    return {
      delay,
      lines: [
        JSON.stringify({ op: "add_node", id: "longn", kind: "db_rdb", label: "결제승인처리배치서버클러스터", parent: null }),
        JSON.stringify({ op: "say", text: "긴 이름 노드를 그렸어요." }),
      ],
    };
  }
  // 공개DB: 공개 서브넷 안의 DB → db_public 코드 규칙이 걸린다.
  if (request.includes("공개DB")) {
    return {
      delay,
      lines: [
        JSON.stringify({ op: "add_group", id: "pubnet", group_kind: "subnet_public", label: "공개 구역", parent: null }),
        JSON.stringify({ op: "add_node", id: "pubdb", kind: "db_rdb", label: "공개 DB", parent: "pubnet" }),
        JSON.stringify({ op: "say", text: "공개 DB 를 그렸어요." }),
      ],
    };
  }
  // 흐름: s1(쇼핑몰) 구성 위에 흐름 하나. 다른 키워드 분기 뒤, 쇼핑몰 앞에 둬 다른 분기를 가리지 않는다.
  // 망분리: 망 경계 예시. "흐름" 보다 먼저 맞춘다(망분리 요청 글에 흐름이 없게 쓰지만 순서로도 막는다).
  if (request.includes("망분리")) return { lines: netLines(), delay };
  if (request.includes("GCloud 인터넷망")) return { lines: adminLines(), delay };
  if (request.includes("업무존")) return { lines: workLines(), delay };
  if (request.includes("흐름")) return { lines: s1FlowLines(), delay };
  if (request.includes("쇼핑몰")) return { lines: s1Lines(), delay };
  return { lines: [JSON.stringify({ op: "say", text: "네, 알겠습니다." })], delay };
}

/** 경고 문구 요청: 받은 id 마다 고정 문구 한 줄. */
function warningLines(messages: Msg[]): { lines: string[]; delay: number } {
  const user = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const ids = [...user.matchAll(/id=("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]!) as string);
  return { lines: ids.map((id) => JSON.stringify({ id, text: "가짜 경고 문구" })), delay: FAST_MS };
}

/** 설명 요청: 노드는 역할·ADR(사전 정의가 없을 때만 definition), 영역은 거기에 경계, 연결선은 네 항목. 다시 쓰기 요청이면 역할을 바꾼다. */
function explainJson(messages: Msg[], kind: "node" | "edge" | "group"): string {
  const user = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  if (kind === "edge") {
    return JSON.stringify({ flow: "가짜 요청과 응답", method: "가짜 방식(동기)", why: "가짜 연결 이유", firewall: "가짜 방화벽 규칙" });
  }
  const out: Record<string, unknown> = {
    role: user.includes("더 쉽게") ? "다시 쓴 역할" : "가짜 역할",
    adr: { decision: "가짜 결정", reason: "가짜 이유", alternative: "가짜 대안", cost: "가짜 대가" },
  };
  if (kind === "group") out.boundary = "가짜 경계 설명";
  if (!user.includes("사전 정의:")) out.definition = "가짜 정의입니다.";
  return JSON.stringify(out);
}

function chunk(content: string | null, finish: string | null): string {
  const body = {
    id: "x",
    object: "chat.completion.chunk",
    created: 0,
    model: MODEL,
    choices: [{ index: 0, delta: content === null ? {} : { content }, finish_reason: finish }],
  };
  return `data: ${JSON.stringify(body)}\n\n`;
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let b = "";
    req.on("data", (d) => (b += d));
    req.on("end", () => resolve(b));
  });
}

/** 노드 질문 E2E: 글에 "이중화해 줘" 가 있으면 구조 변경, "왜" 가 있으면 질문, 그 밖은 늘 구조 변경. */
function intentFor(state: unknown): string {
  const t = String(state ?? "");
  if (t.includes("이중화해 줘")) return "structure_change";
  return t.includes("왜") ? "question" : "structure_change";
}

/**
 * 학습 단계 판정(askClef: state 가 { 사용자_말, 이번_단계_목표 }): 그 목표의 단계 예시 문장이 글에 들어 있으면 match 0.95,
 * 글이 "?" 로 끝나면 question 0.95, 나머지는 0.1. 학습 판정이 아니면 null.
 */
function guideAnswers(state: unknown): Record<string, unknown> | null {
  if (!state || typeof state !== "object" || !("사용자_말" in state) || !("이번_단계_목표" in state)) return null;
  const { 사용자_말: text, 이번_단계_목표: goal } = state as { 사용자_말: string; 이번_단계_목표: string };
  // 구성도 걸음을 먼저, 글 단계 걸음을 뒤에 찾는다(goal 이 겹치면 앞의 것이 이긴다).
  const steps = GUIDE_LIST.flatMap((g) => [
    ...Object.values(g.variants).flatMap((v) => v?.steps ?? []),
    ...Object.values(g.textStages ?? {}).flatMap((s) => s?.steps ?? []),
  ]);
  const example = steps.find((s) => s.goal === goal)?.example;
  const match = example !== undefined && normalizeUtterance(text).includes(normalizeUtterance(example));
  const question = /[?？]\s*$/.test(text.trim());
  return {
    match: { type: "noul", noul: match ? 0.95 : 0.1 },
    question: { type: "noul", noul: question ? 0.95 : 0.1 },
  };
}

/** 글 차례 프롬프트의 첫 줄(종류마다 다르다). 시스템 글이 이것으로 시작하면 그 종류의 글 차례다. */
const TEXT_HEADS = DIAGRAM_KINDS.flatMap((k) =>
  k.engine === "mermaid" ? [{ kind: k.kind as TextKind, head: buildTextMessages({ kind: k.kind, current: "", history: [], text: "" })[0]!.content.split("\n")[0]! }] : [],
);
const textKindOf = (sys: string | undefined): TextKind | null => (sys === undefined ? null : (TEXT_HEADS.find((t) => sys.startsWith(t.head))?.kind ?? null));

/** 다시 쓰기 요청(retryMessage)의 첫 말. 사용자가 실제로 한 요청을 찾을 때 건너뛴다. */
const RETRY_HEAD = "방금 쓴 글은 검사를 통과하지 못했어요.";

/**
 * 글 차례 답: 사용자 요청(다시 쓰기 요청이 아닌 마지막 사용자 글)에 "틀리게" 가 들면 다시 써도 늘 문법이 틀린 블록,
 * 아니면 그 종류의 규칙 예시(RULES[kind].example)를 블록으로 돌려준다.
 */
export const TEXT_BROKEN_LINE = "  ((( 틀린 줄 )))) -->> ::";
function textLines(kind: TextKind, messages: Msg[]): string[] {
  const request = [...messages].reverse().find((m) => m.role === "user" && !m.content.startsWith(RETRY_HEAD))?.content ?? "";
  const def = kindDef(kind);
  const block = request.includes("틀리게") ? [`${def.header}${kind === "flowchart" ? " TD" : ""}`, TEXT_BROKEN_LINE] : RULES[kind].example.split("\n");
  return [`${def.labelKo} 다이어그램을 그렸어요.`, "```mermaid", ...block, "```"];
}

/** 받은 대화 요청의 마지막 사용자 글(넘치면 오래된 것부터 버린다). E2E 가 "다음 프롬프트에 무엇이 들어갔나"를 본다. */
const received: string[] = [];
const RECEIVED_LIMIT = 200;

export function startFakeLlm(): Promise<http.Server> {
  const server = http.createServer(async (req, res) => {
    const url = req.url ?? "";
    const json = (code: number, body: unknown) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.method === "GET" && url === "/v1/models") return json(200, { data: [{ id: MODEL }] });
    if (req.method === "GET" && url === "/health") return json(200, { ok: true });
    if (req.method === "GET" && url === "/e2e/received") return json(200, { messages: received });
    if (req.method === "POST" && url === "/v1/systemone") {
      const body = JSON.parse(await readBody(req)) as { state?: unknown; questions?: Record<string, { type?: string }> };
      const guide = guideAnswers(body.state);
      if (guide) return json(200, { answers: guide });
      // noul 질문은 기본 0.1, 상태에 "외부DB" 가 있으면 0.95. 의도 분류는 항상 structure_change 0.95.
      const exposed = String(body.state ?? "").includes("외부DB");
      const answers: Record<string, unknown> = {};
      for (const [key, q] of Object.entries(body.questions ?? {})) {
        answers[key] =
          q?.type === "noul"
            ? { type: "noul", noul: exposed ? 0.95 : 0.1 }
            : q?.type === "score"
              ? { type: "score", score: 0.5 }
              : { type: "choice", choice: intentFor(body.state), confidence: 0.95, probabilities: {} };
      }
      if (!("intent" in answers)) answers.intent = { type: "choice", choice: intentFor(body.state), confidence: 0.95, probabilities: {} };
      return json(200, { answers });
    }
    if (req.method === "POST" && url === "/v1/chat/completions") {
      const body = JSON.parse(await readBody(req)) as { messages: Msg[] };
      received.push([...body.messages].reverse().find((m) => m.role === "user")?.content ?? "");
      if (received.length > RECEIVED_LIMIT) received.shift();
      const isWarning = body.messages.some((m) => m.role === "system" && m.content === WARNING_PROMPT);
      const sys = body.messages.find((m) => m.role === "system")?.content;
      const askQuestion = sys === ASK_PROMPT ? ([...body.messages].reverse().find((m) => m.role === "user")?.content.split("질문: ").pop() ?? "") : null;
      const explainKind = sys === EXPLAIN_NODE_PROMPT ? "node" : sys === EXPLAIN_EDGE_PROMPT ? "edge" : sys === EXPLAIN_GROUP_PROMPT ? "group" : null;
      const textKind = textKindOf(sys);
      const { lines, delay, finish, tail }: { lines: string[]; delay: number; finish?: "stop" | "length"; tail?: string } = textKind
        ? { lines: textLines(textKind, body.messages), delay: FAST_MS }
        : sys === FLOW_SUGGEST_PROMPT
        ?{ lines: suggestText(body.messages).includes(`노드 ${NET.link} `) ? netSuggestLines() : s1SuggestLines(), delay: FAST_MS }
        : askQuestion !== null
        ? { lines: [`가짜 답이에요. ${askQuestion}`], delay: FAST_MS }
        : explainKind
        ? { lines: [explainJson(body.messages, explainKind)], delay: FAST_MS }
        : isWarning
          ? warningLines(body.messages)
          : await linesFor(body.messages);
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
      let closed = false;
      res.on("close", () => (closed = true));
      for (const line of lines) {
        if (closed) return;
        res.write(chunk(line + "\n", null));
        await new Promise((r) => setTimeout(r, delay));
      }
      if (closed) return;
      if (tail) res.write(chunk(tail, null));
      res.write(chunk(null, finish ?? "stop"));
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }
    json(404, { error: "not found" });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(FAKE_PORT, "127.0.0.1", () => resolve(server));
  });
}
