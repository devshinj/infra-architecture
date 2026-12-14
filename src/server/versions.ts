import { and, desc, eq, sql } from "drizzle-orm";

import { db, type Tx } from "@/db/client";
import { diagramVersions, type VersionSource, type VersionStatus } from "@/db/schema";
import { infoChangeText, infoCounts } from "@/domain/infoCounts";
import { euro } from "@/domain/josa";
import type { NetworkKnowledge } from "@/domain/network";
import { isTextState, type VersionState } from "@/domain/diagramKinds";
import { emptyState, type DiagramState } from "@/domain/types";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "@/server/chat/lock";
import { createMessage } from "@/server/chat/messages";

export interface CreateVersionOpts {
  source: VersionSource;
  status?: VersionStatus;
  restoredFrom?: number;
  messageId?: string;
  via?: "mcp";
  summary?: string;
  /** 주어지면 이 트랜잭션 안에서 만든다(새 트랜잭션을 열지 않는다). */
  tx?: Tx;
  /** 주어지면, 번호를 잠근 뒤 최신 번호가 이것과 다를 때 StaleVersionError 를 던진다(덮어쓰기 막기). */
  expectedLatest?: number;
}

/** 저장하려는 순간 최신 버전이 기대와 달랐다. latest 는 지금 최신 번호(없으면 0). */
export class StaleVersionError extends Error {
  constructor(readonly latest: number) {
    super(`latest version is ${latest}`);
    this.name = "StaleVersionError";
  }
}

/**
 * 트랜잭션 안에서 이 구성도의 버전 번호를 잠그고(createVersion 과 같은 잠금) 최신 번호를 돌려준다.
 * expected 를 주면 다를 때 StaleVersionError 를 던진다. 잠금은 트랜잭션이 끝날 때 풀린다.
 */
export async function lockLatestNumber(tx: Tx, diagramId: string, expected?: number): Promise<number> {
  // 같은 구성도의 동시 생성을 직렬화해 번호가 겹치지 않게 한다.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${diagramId}))`);
  const [{ max }] = await tx
    .select({ max: sql<number | null>`max(${diagramVersions.number})` })
    .from(diagramVersions)
    .where(eq(diagramVersions.diagramId, diagramId));
  const latest = max ?? 0;
  if (expected !== undefined && latest !== expected) throw new StaleVersionError(latest);
  return latest;
}

export async function createVersion(
  diagramId: string,
  state: VersionState,
  opts: CreateVersionOpts,
): Promise<{ id: string; number: number }> {
  const run = async (tx: Tx) => {
    const latest = await lockLatestNumber(tx, diagramId, opts.expectedLatest);
    const [row] = await tx
      .insert(diagramVersions)
      .values({
        diagramId,
        number: latest + 1,
        state,
        source: opts.source,
        status: opts.status ?? "complete",
        restoredFrom: opts.restoredFrom ?? null,
        messageId: opts.messageId ?? null,
        via: opts.via ?? null,
        summary: opts.summary ?? null,
      })
      .returning({ id: diagramVersions.id, number: diagramVersions.number });
    return row;
  };
  return opts.tx ? run(opts.tx) : db.transaction(run);
}

export async function listVersions(diagramId: string) {
  return db
    .select({
      number: diagramVersions.number,
      source: diagramVersions.source,
      status: diagramVersions.status,
      restoredFrom: diagramVersions.restoredFrom,
      via: diagramVersions.via,
      summary: diagramVersions.summary,
      createdAt: diagramVersions.createdAt,
    })
    .from(diagramVersions)
    .where(eq(diagramVersions.diagramId, diagramId))
    .orderBy(desc(diagramVersions.number));
}

export async function getVersion(diagramId: string, number: number, tx?: Tx): Promise<VersionState | null> {
  const [row] = await (tx ?? db)
    .select({ state: diagramVersions.state })
    .from(diagramVersions)
    .where(and(eq(diagramVersions.diagramId, diagramId), eq(diagramVersions.number, number)));
  return row?.state ?? null;
}

export async function getLatestState(
  diagramId: string,
  tx?: Tx,
): Promise<{ number: number; state: VersionState } | null> {
  const [row] = await (tx ?? db)
    .select({ number: diagramVersions.number, state: diagramVersions.state })
    .from(diagramVersions)
    .where(eq(diagramVersions.diagramId, diagramId))
    .orderBy(desc(diagramVersions.number))
    .limit(1);
  return row ?? null;
}

function asInfra(state: VersionState): DiagramState {
  if (isTextState(state)) throw new Error("구성도 상태가 아니라 글 상태입니다");
  return state;
}

/** 모양이 인프라가 아니면 던진다(Error). */
export async function getLatestInfraState(
  diagramId: string,
  tx?: Tx,
): Promise<{ number: number; state: DiagramState } | null> {
  const latest = await getLatestState(diagramId, tx);
  return latest ? { number: latest.number, state: asInfra(latest.state) } : null;
}

export async function getInfraVersion(diagramId: string, number: number, tx?: Tx): Promise<DiagramState | null> {
  const state = await getVersion(diagramId, number, tx);
  return state ? asInfra(state) : null;
}

/** 모양이 글이 아니면 던진다(Error). */
export async function getLatestText(
  diagramId: string,
  tx?: Tx,
): Promise<{ number: number; text: string } | null> {
  const latest = await getLatestState(diagramId, tx);
  if (!latest) return null;
  if (!isTextState(latest.state)) throw new Error("글 상태가 아니라 구성도 상태입니다");
  return { number: latest.number, text: latest.state.text };
}

export async function restoreVersion(diagramId: string, number: number, tx?: Tx): Promise<{ number: number }> {
  const state = await getVersion(diagramId, number, tx);
  if (!state) throw new Error(`버전 ${number} 을(를) 찾을 수 없습니다`);
  const { number: created } = await createVersion(diagramId, state, {
    source: "restore",
    restoredFrom: number,
    ...(tx ? { tx } : {}),
  });
  return { number: created };
}

export interface RestoreMessageOpts {
  /** 주어지면 안내 둘째 줄에 구성 정보 카드 숫자의 변화를 붙인다(이력의 되돌리기). knowledge 는 카드와 같은 망 지식. */
  describeChange?: { knowledge?: NetworkKnowledge };
  /** 주어지면 되돌리기와 안내 메시지를 이 트랜잭션 안에서 남긴다(학습 단계 맞추기와 함께 저장·취소되게). */
  tx?: Tx;
}

/** 되돌리기 + 대화에 시스템 메시지를 남긴다. 소유권은 호출자가 확인한다. text 는 남긴 메시지(화면이 바로 띄운다). */
export async function restoreVersionWithMessage(
  diagramId: string,
  number: number,
  opts: RestoreMessageOpts = {},
): Promise<{ number: number; text: string }> {
  const { tx } = opts;
  // 정보 카드 비교는 되돌릴 버전·지금 최신이 모두 구성도일 때만. 글(또는 모양이 섞인 경우)이면 첫 줄만 남긴다.
  let before: { number: number; state: DiagramState } | null = null;
  let describe = Boolean(opts.describeChange);
  if (describe) {
    const target = await getVersion(diagramId, number, tx);
    const latest = await getLatestState(diagramId, tx);
    if ((target && isTextState(target)) || (latest && isTextState(latest.state))) describe = false;
    else before = latest as { number: number; state: DiagramState } | null;
  }
  const r = await restoreVersion(diagramId, number, tx);
  let text = `${euro(`v${number}`)} 되돌림 (새 버전 v${r.number})`;
  if (describe && opts.describeChange) {
    const k = opts.describeChange.knowledge;
    const after = await getInfraVersion(diagramId, r.number, tx);
    if (after) text += `\n${infoChangeText(infoCounts(before?.state ?? emptyState(), k), infoCounts(after, k))}`;
  }
  await createMessage(diagramId, "system", text, {}, null, tx);
  return { number: r.number, text };
}

/**
 * 구성도 잠금 안에서 되돌린다(학습 중이 아닌 구성도의 되돌리기). 잠금을 못 잡으면(대화 차례가 도는 중) 되돌리지 않고 { ok: false }:
 * 차례는 시작 때 읽은 상태로 저장하므로, 그 사이에 되돌리면 되돌린 구성이 차례 끝에 덮인다.
 */
export async function restoreVersionLocked(
  diagramId: string,
  number: number,
  opts: RestoreMessageOpts = {},
): Promise<{ ok: true; number: number; text: string } | { ok: false }> {
  const locked = await withDiagramLock(diagramId, () => restoreVersionWithMessage(diagramId, number, opts), { waitMs: USER_TURN_LOCK_WAIT_MS });
  return locked.ok ? { ok: true, ...locked.value } : { ok: false };
}
