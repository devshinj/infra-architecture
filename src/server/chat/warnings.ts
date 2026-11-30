import { createHash } from "node:crypto";

import type { DiagramState, DNode, Warning, WarningLevel } from "@/domain/types";
import type { NetworkKnowledge } from "@/domain/network";
import { DATA_KINDS, evaluateRules, FIXED_TEXT_RULES, RULES } from "@/domain/warnings";
import type { ClefClient } from "@/server/llm/clef";
import { noulProbability } from "@/server/llm/clef";
import { failReason, logGaveUp } from "@/server/llm/failReason";
import { createJsonlParser } from "@/server/llm/jsonl";
import type { QwenClient } from "@/server/llm/qwen";

import { buildWarningMessages } from "./prompt";

const CLEF_LIMIT = 5;
// 한도 가운데 처음 보는 노드 몫. 바뀐 노드가 많아도 처음 보는 노드는 차례마다 이만큼 판정된다.
const EXPOSED_FRESH_SLOTS = 2;
// Clef 단계 전체(대기열 대기 포함)의 상한. 재시도는 하지 않는다. 다음 차례의 의도 분류가 밀리지 않게 한다.
const CLEF_CAP_MS = 3000;
const TEXT_TIMEOUT_MS = 8000;
const TEXT_MAX = 80;
const WARN_AT = 0.8;
const CHECK_AT = 0.5;

const EXPOSED = RULES.find((r) => r.rule === "db_exposed")!;
const FIXED_RULE_SET: ReadonlySet<string> = new Set(FIXED_TEXT_RULES);
const isFixedText = (rule: string) => FIXED_RULE_SET.has(rule);

/**
 * 대상 노드와 이웃(조상 그룹·연결 상대)을 요약한 줄들.
 * 사용자 글(라벨·연결 이름)은 JSON.stringify 로 감싸 줄을 위조하지 못하게 한다. id 는 형식 검사를 거친 값이다.
 */
export function describeTarget(state: DiagramState, node: DNode): string {
  const lines = [`대상 노드 ${node.id} [${node.kind}] ${JSON.stringify(node.label)} sub=${JSON.stringify(node.sub ?? "")}`];
  const ancestors: string[] = [];
  const seen = new Set<string>();
  for (let cur = node.parent; cur && !seen.has(cur); ) {
    seen.add(cur);
    const g = state.groups[cur];
    if (!g) break;
    ancestors.push(`${g.id} [${g.groupKind}] ${JSON.stringify(g.label)}`);
    cur = g.parent;
  }
  lines.push(`상위 영역: ${ancestors.length ? ancestors.join(" < ") : "없음(최상위)"}`);
  const touches = new Set([node.id, ...seen]);
  const describe = (id: string) => {
    const n = state.nodes[id];
    if (n) return `노드 ${n.id} [${n.kind}] ${JSON.stringify(n.label)}`;
    const g = state.groups[id];
    return g ? `영역 ${g.id} [${g.groupKind}] ${JSON.stringify(g.label)}` : id;
  };
  for (const e of Object.values(state.edges)) {
    const how = `[${e.edgeKind}] ${JSON.stringify(e.label ?? "")}`;
    if (touches.has(e.to) && !touches.has(e.from)) lines.push(`들어오는 연결 ${how}: ${describe(e.from)} -> ${e.to}`);
    else if (touches.has(e.from) && !touches.has(e.to)) lines.push(`나가는 연결 ${how}: ${e.from} -> ${describe(e.to)}`);
  }
  return lines.join("\n");
}

function levelOf(p: number | null): WarningLevel | null {
  if (p === null) return null;
  if (p >= WARN_AT) return "warn";
  if (p >= CHECK_AT) return "check";
  return null;
}

/** 판정하지 않는 노드의 이전 db_exposed 경고를 그대로 이어 준다. */
function carryExposed(nodes: DNode[], prev: Map<string, Warning>): Warning[] {
  const out: Warning[] = [];
  for (const n of nodes) {
    const kept = prev.get(`${EXPOSED.rule}:${n.id}`);
    if (kept) out.push(kept);
  }
  return out;
}

/** db_exposed 판정 입력(판정 문구 + 대상 요약)의 지문. sha1 앞 16자다. 판정 문구나 노드 주변이 바뀌면 달라진다. */
export function exposedFingerprint(state: DiagramState, node: DNode): string {
  return createHash("sha1").update(`${EXPOSED.instructions}\n${describeTarget(state, node)}`).digest("hex").slice(0, 16);
}

/**
 * 이번 차례에 판정할 노드를 고른다. 지문이 달라진 노드(바뀐 것)와 지문이 없던 노드(처음 보는 것)만 후보이고, 둘 다 eligible 순서를 따른다.
 * 한도 가운데 EXPOSED_FRESH_SLOTS 개는 처음 보는 노드 몫, 나머지는 바뀐 노드 몫이다. 한쪽이 모자라면 남는 몫은 다른 쪽에 쓴다.
 * carried 는 판정하지 않는 노드(지문이 같거나 한도에 밀린 것), pending 은 한도에 밀린 후보 수다.
 */
export function pickExposedTargets(
  eligible: DNode[],
  fingerprints: Map<string, string>,
  checks: Record<string, string> | undefined,
  limit: number,
): { targets: DNode[]; carried: DNode[]; pending: number } {
  const seen = new Map(Object.entries(checks ?? {}));
  const changed: DNode[] = [];
  const fresh: DNode[] = [];
  for (const n of eligible) {
    const before = seen.get(n.id);
    if (before === undefined) fresh.push(n);
    else if (before !== fingerprints.get(n.id)) changed.push(n);
  }
  const freshQuota = Math.min(EXPOSED_FRESH_SLOTS, limit);
  const takeFresh = Math.min(fresh.length, freshQuota + Math.max(0, limit - freshQuota - changed.length));
  const takeChanged = Math.min(changed.length, limit - takeFresh);
  const targets = [...changed.slice(0, takeChanged), ...fresh.slice(0, takeFresh)];
  const picked = new Set(targets.map((n) => n.id));
  return { targets, carried: eligible.filter((n) => !picked.has(n.id)), pending: changed.length + fresh.length - targets.length };
}

/** 이번 차례 db_exposed 판정 수. judged 는 성공(문턱 아래 포함), failed 는 시간 초과·오류·읽을 수 없는 답, pending 은 다음으로 넘긴 후보다. */
export interface ExposedCounts {
  judged: number;
  failed: number;
  pending: number;
}

/**
 * Clef db_exposed 판정. 단계 전체가 capMs 안에 끝나고, 그때까지 끝난 판정만 쓴다.
 * 판정이 실패·시간 초과·읽을 수 없는 답이면 prev 의 같은 경고를 그대로 이어 가고 지문도 적지 않는다(다음 차례에 다시 본다).
 * checks 는 state.exposedChecks 에서 아직 판정 대상인 노드 것만 남기고, 판정에 성공한 노드의 지문을 덮어 쓴 것이다.
 */
async function judgeExposed(
  state: DiagramState,
  eligible: DNode[],
  picked: ReturnType<typeof pickExposedTargets>,
  fingerprints: Map<string, string>,
  prev: Map<string, Warning>,
  clef: ClefClient,
  signal: AbortSignal,
  capMs: number,
): Promise<{ warnings: Warning[]; checks: Record<string, string> } & ExposedCounts> {
  // 상태에서 지운 노드와 더는 판정 대상이 아닌 노드(db_public 등)의 지문은 버린다.
  const keep = new Set(eligible.map((n) => n.id));
  const checks = Object.fromEntries(Object.entries(state.exposedChecks ?? {}).filter(([id]) => keep.has(id)));
  const { targets, pending } = picked;
  // 이번 차례에 판정하지 않는 노드는 이전 판정을 그대로 이어 간다.
  const carried = carryExposed(picked.carried, prev);
  if (!targets.length) return { warnings: carried, checks, judged: 0, failed: 0, pending };
  const question = { q: { type: "noul", instructions: EXPOSED.instructions } };
  // 바깥 signal 은 건드리지 않고 이 단계만 끝낸다(Qwen 단계는 이어서 돈다).
  const stage = new AbortController();
  const handle = setTimeout(() => stage.abort(), capMs);
  const combined = AbortSignal.any([signal, stage.signal]);
  const ended = new Promise<never>((_resolve, reject) => {
    const onAbort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
    if (combined.aborted) onAbort();
    else combined.addEventListener("abort", onAbort, { once: true });
  });
  ended.catch(() => {});
  const started = Date.now();
  let results: PromiseSettledResult<Awaited<ReturnType<ClefClient["decide"]>>>[];
  try {
    // 동시성 제한은 clef 클라이언트가 맡는다. 클라이언트가 signal 을 늦게 따르더라도 상한에서 끝낸다.
    results = await Promise.allSettled(
      targets.map((n) =>
        Promise.race([
          clef.decide(describeTarget(state, n), question, combined, { capMs: Math.max(1, capMs - (Date.now() - started)), maxRetries: 0 }),
          ended,
        ]),
      ),
    );
  } finally {
    clearTimeout(handle);
    stage.abort(); // 남은 리스너·요청 정리
  }
  const out: Warning[] = [...carried];
  let judged = 0;
  const reasons: Record<string, number> = {};
  results.forEach((r, i) => {
    const node = targets[i]!;
    const p = r.status === "fulfilled" ? noulProbability(r.value?.q) : null;
    if (p === null) {
      const reason = r.status === "rejected" ? failReason(r.reason, signal) : "unreadable";
      reasons[reason] = (reasons[reason] ?? 0) + 1;
      const kept = prev.get(`${EXPOSED.rule}:${node.id}`);
      if (kept) out.push(kept);
      return;
    }
    // 확률이 문턱 아래라 경고가 없어도 판정은 성공했으니 지문을 적는다.
    judged++;
    checks[node.id] = fingerprints.get(node.id)!;
    const level = levelOf(p);
    if (!level) return;
    out.push({
      id: `${EXPOSED.rule}:${node.id}`,
      rule: EXPOSED.rule,
      nodeId: node.id,
      level,
      text: EXPOSED.template(state, { node }),
      guide: EXPOSED.guide,
    });
  });
  const failed = targets.length - judged;
  if (failed > 0) {
    // 노드마다 찍지 않고 단계마다 한 줄로 모은다. reason 은 가장 많은 원인이다.
    const reason = Object.entries(reasons).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    logGaveUp("exposed", { stage: "judge", reason, failed, reasons });
  }
  return { warnings: out, checks, judged, failed, pending };
}

/** 새 경고 문구를 한 번의 Qwen 호출로 받는다. 시간 초과·실패면 그때까지 받은 올바른 줄만 쓴다. */
async function writeTexts(
  qwen: QwenClient,
  items: { id: string; rule: string; facts: string }[],
  signal: AbortSignal,
  timeoutMs: number,
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const wanted = new Set(items.map((i) => i.id));
  const timer = new AbortController();
  const handle = setTimeout(() => timer.abort(), timeoutMs);
  const combined = AbortSignal.any([signal, timer.signal]);
  const parser = createJsonlParser(
    (v) => {
      if (combined.aborted || !v || typeof v !== "object") return;
      const { id, text } = v as { id?: unknown; text?: unknown };
      if (typeof id !== "string" || !wanted.has(id) || out.has(id) || typeof text !== "string") return;
      const t = text.trim();
      if (t === "" || /[\p{Cc}\u2028\u2029]/u.test(t) || Array.from(t).length > TEXT_MAX) return;
      out.set(id, t);
    },
    () => {},
  );
  // 클라이언트가 abort 를 늦게 따르더라도 시간 제한에서 끝낸다.
  let detach = () => {};
  const stopped = new Promise<never>((_resolve, reject) => {
    const onAbort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
    if (combined.aborted) return onAbort();
    combined.addEventListener("abort", onAbort, { once: true });
    detach = () => combined.removeEventListener("abort", onAbort);
  });
  try {
    await Promise.race([
      qwen.streamCompletion(buildWarningMessages(items), {
        signal: combined,
        onDelta(delta) {
          if (!combined.aborted) parser.push(delta);
        },
      }),
      stopped,
    ]);
    if (!combined.aborted) parser.end();
  } catch (err) {
    // 실패·시간 초과: 받지 못한 경고는 정해진 문구(template)를 쓴다.
    logGaveUp("warning-text", { stage: "write", reason: failReason(err, signal) });
  } finally {
    clearTimeout(handle);
    detach();
  }
  return out;
}

/**
 * 대화 차례 끝의 경고 점검: 코드 규칙 + Clef db_exposed 판정, 새 경고만 Qwen 문구.
 * prev 에 있던 id 는 그 문구를 다시 쓴다. Clef 단계는 clefCapMs(3초) 안에 끝나고 재시도하지 않는다.
 * db_exposed 는 지문(state.exposedChecks)이 바뀌었거나 없는 노드만 판정하고, 새 지문과 판정 수를 함께 돌려준다.
 * AI 단계가 실패해도 throw 하지 않는다.
 */
export async function checkWarnings(
  state: DiagramState,
  prev: Warning[] | undefined,
  deps: { clef: ClefClient; qwen: QwenClient | null },
  signal: AbortSignal,
  opts: { clefLimit?: number; textTimeoutMs?: number; clefCapMs?: number; knowledge?: NetworkKnowledge } = {},
): Promise<{ warnings: Warning[]; fresh: Warning[]; exposedChecks: Record<string, string>; exposed: ExposedCounts }> {
  const prevById = new Map((prev ?? []).map((w) => [w.id, w]));
  const code = evaluateRules(state, opts.knowledge);
  const eligible = unjudged(state, flaggedPublic(code));
  const fingerprints = new Map(eligible.map((n) => [n.id, exposedFingerprint(state, n)]));
  const picked = pickExposedTargets(eligible, fingerprints, state.exposedChecks, opts.clefLimit ?? CLEF_LIMIT);
  // 판정하지 못한 길(중단·판정 단계 오류): 지문은 비우지 않고 그대로 두며, 후보는 모두 다음 차례로 넘긴다.
  const untouched = () => ({
    exposedChecks: { ...(state.exposedChecks ?? {}) },
    exposed: { judged: 0, failed: 0, pending: picked.targets.length + picked.pending },
  });
  let exposed: Warning[];
  let checked: { exposedChecks: Record<string, string>; exposed: ExposedCounts };
  if (signal.aborted) {
    // 중단된 차례는 판정·문구 다듬기를 건너뛰고 코드 규칙과 이전 db_exposed 만 쓴다(checkCodeWarnings 와 같은 경고).
    exposed = carryExposed(eligible, prevById);
    checked = untouched();
  } else {
    try {
      const j = await judgeExposed(state, eligible, picked, fingerprints, prevById, deps.clef, signal, opts.clefCapMs ?? CLEF_CAP_MS);
      exposed = j.warnings;
      checked = { exposedChecks: j.checks, exposed: { judged: j.judged, failed: j.failed, pending: j.pending } };
    } catch {
      exposed = carryExposed(eligible, prevById);
      checked = untouched();
    }
  }
  let warnings = mergeWarnings(code, exposed, prevById);

  const isNew = (w: Warning) => !prevById.has(w.id);
  const needText = warnings.filter((w) => isNew(w) && !isFixedText(w.rule));
  if (deps.qwen && needText.length && !signal.aborted) {
    const items = needText.map((w) => ({ id: w.id, rule: w.rule, facts: `정해진 문구 ${JSON.stringify(w.text)} | ${describeTarget(state, state.nodes[w.nodeId]!)}` }));
    const texts = await writeTexts(deps.qwen, items, signal, opts.textTimeoutMs ?? TEXT_TIMEOUT_MS);
    warnings = warnings.map((w) => {
      const t = texts.get(w.id);
      return t ? { ...w, text: t } : w;
    });
  }

  return { ...withFresh(state, prevById, warnings), ...checked };
}

/**
 * Clef·Qwen 없이 하는 경고 점검: 코드 규칙(망 지식 포함) + prev 의 db_exposed 이어 받기.
 * checkWarnings 의 Clef 실패·중단 경로(Qwen 없음)와 결과가 같다. MCP 쓰기도 이것을 쓴다.
 */
export function checkCodeWarnings(
  state: DiagramState,
  prev: Warning[] | undefined,
  knowledge?: NetworkKnowledge,
): { warnings: Warning[]; fresh: Warning[] } {
  const prevById = new Map((prev ?? []).map((w) => [w.id, w]));
  const code = evaluateRules(state, knowledge);
  const exposed = carryExposed(unjudged(state, flaggedPublic(code)), prevById);
  return withFresh(state, prevById, mergeWarnings(code, exposed, prevById));
}

/** db_public 이 이미 걸린 노드(db_exposed 를 따로 보지 않는다). */
const flaggedPublic = (code: Warning[]) => new Set(code.filter((w) => w.rule === "db_public").map((w) => w.nodeId));

/** db_exposed 를 볼 데이터 노드. */
const unjudged = (state: DiagramState, flagged: Set<string>) =>
  Object.values(state.nodes).filter((n) => DATA_KINDS.includes(n.kind) && !flagged.has(n.id));

/** 코드 규칙 뒤에 db_exposed 를 붙이고, 이미 알린 경고는 지난 문구를 다시 쓴다. */
function mergeWarnings(code: Warning[], exposed: Warning[], prevById: Map<string, Warning>): Warning[] {
  const merged = [...code, ...exposed.filter((w) => !code.some((c) => c.id === w.id))];
  // 연결 방식 예상(link_*)·AZ 경고 문구는 정해진 문구다. 지난 문구를 이어 쓰지도, Qwen 으로 다듬지도 않는다(늘 새로 계산한 그대로).
  return merged.map((w) => {
    if (isFixedText(w.rule)) return w;
    const t = prevById.get(w.id)?.text;
    return typeof t === "string" ? { ...w, text: t } : w;
  });
}

/** 새 경고(prev 에 없고 무시하지 않은 것)를 골라 함께 돌려준다. */
function withFresh(state: DiagramState, prevById: Map<string, Warning>, warnings: Warning[]): { warnings: Warning[]; fresh: Warning[] } {
  const ignored = new Set(state.ignoredWarnings ?? []);
  return { warnings, fresh: warnings.filter((w) => !prevById.has(w.id) && !ignored.has(w.id)) };
}
