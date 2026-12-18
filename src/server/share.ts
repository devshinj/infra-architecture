import { randomBytes } from "node:crypto";

import { and, asc, desc, eq, gt, isNull, sql } from "drizzle-orm";

import { db, type Tx } from "@/db/client";
import { diagrams, explanations, flows, projects, shareLinks, users } from "@/db/schema";
import { emptyTextState, type DiagramKind, type VersionState } from "@/domain/diagramKinds";
import { countsOf, RECEIVED_PROJECT_NAME, SHARE_LIMITS, SHARE_MESSAGES, SHARE_TOKEN_RE } from "@/domain/share";
import type { ShareCounts, ShareSnapshot } from "@/domain/share";
import { emptyState } from "@/domain/types";
import { env } from "@/env";
import { attemptKey, claimAttempt, LIMITS } from "@/server/auth/rateLimit";
import { MESSAGES } from "@/server/auth/rules";
import { assertOwnedProject, assertUuid, getOwnedDiagram, insertCopy, NotFoundError, ValidationError } from "@/server/projects";
import { createVersion, getLatestState } from "@/server/versions";

export type ShareLinkRow = { id: string; url: string; createdAt: Date; expiresAt: Date; receivedCount: number };

export type SharePreview = { name: string; kind: DiagramKind; senderName: string; counts: ShareCounts; expiresAt: Date };

const DAY_MS = 86_400_000;
const live = () => and(isNull(shareLinks.revokedAt), gt(shareLinks.expiresAt, sql`now()`));
const urlOf = (token: string) => `${env.APP_URL.replace(/\/+$/, "")}/share/${token}`;
const LINK_COLS = {
  id: shareLinks.id,
  token: shareLinks.token,
  createdAt: shareLinks.createdAt,
  expiresAt: shareLinks.expiresAt,
  receivedCount: shareLinks.receivedCount,
};
const toRow = (r: { id: string; token: string; createdAt: Date; expiresAt: Date; receivedCount: number }): ShareLinkRow => ({
  id: r.id,
  url: urlOf(r.token),
  createdAt: r.createdAt,
  expiresAt: r.expiresAt,
  receivedCount: r.receivedCount,
});

export async function createShareLink(userId: string, diagramId: string): Promise<ShareLinkRow> {
  await getOwnedDiagram(userId, diagramId);
  return db.transaction(async (tx) => {
    // 같은 구성도의 동시 생성을 직렬화하고, 잠근 행에서 이름·종류·배치·고정 위치를 읽는다.
    const [d] = await tx
      .select({ name: diagrams.name, kind: diagrams.kind, layoutDirection: diagrams.layoutDirection, pinnedPositions: diagrams.pinnedPositions })
      .from(diagrams)
      .where(eq(diagrams.id, diagramId))
      .for("no key update");
    if (!d) throw new NotFoundError();
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(shareLinks)
      .where(and(eq(shareLinks.diagramId, diagramId), live()));
    if (n >= SHARE_LIMITS.perDiagram) throw new ValidationError(SHARE_MESSAGES.tooManyLinks);

    const latest = await getLatestState(diagramId, tx);
    const state: VersionState = latest?.state ?? (d.kind === "infra" ? emptyState() : emptyTextState());
    const isInfra = d.kind === "infra";
    const flowRows = isInfra
      ? await tx.select().from(flows).where(eq(flows.diagramId, diagramId)).orderBy(asc(flows.createdAt), asc(flows.id))
      : [];
    const explRows = isInfra ? await tx.select().from(explanations).where(eq(explanations.diagramId, diagramId)) : [];
    const snapshot: ShareSnapshot = {
      v: 1,
      name: d.name,
      kind: d.kind,
      layoutDirection: d.layoutDirection,
      state,
      flows: flowRows.map((f) => ({ key: f.key, data: f.data, source: f.source, reviewed: f.reviewed })),
      pinnedPositions: isInfra ? d.pinnedPositions : {},
      explanations: explRows.map((e) => ({ targetKind: e.targetKind, targetId: e.targetId, signature: e.signature, data: e.data })),
      counts: countsOf(d.kind, state, flowRows.length),
    };
    if (Buffer.byteLength(JSON.stringify(snapshot), "utf8") > SHARE_LIMITS.maxBytes) throw new ValidationError(SHARE_MESSAGES.tooBig);

    const [row] = await tx
      .insert(shareLinks)
      .values({
        token: randomBytes(32).toString("base64url"),
        diagramId,
        createdBy: userId,
        expiresAt: new Date(Date.now() + SHARE_LIMITS.ttlDays * DAY_MS),
        snapshot,
      })
      .returning(LINK_COLS);
    return toRow(row);
  });
}

export async function listShareLinks(userId: string, diagramId: string): Promise<ShareLinkRow[]> {
  await getOwnedDiagram(userId, diagramId);
  const rows = await db
    .select(LINK_COLS)
    .from(shareLinks)
    .where(and(eq(shareLinks.diagramId, diagramId), live()))
    .orderBy(desc(shareLinks.createdAt), desc(shareLinks.id));
  return rows.map(toRow);
}

export async function revokeShareLink(userId: string, linkId: string): Promise<void> {
  assertUuid(linkId);
  const [link] = await db.select({ diagramId: shareLinks.diagramId }).from(shareLinks).where(eq(shareLinks.id, linkId));
  if (!link) throw new NotFoundError();
  await getOwnedDiagram(userId, link.diagramId);
  await db
    .update(shareLinks)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(shareLinks.id, linkId), isNull(shareLinks.revokedAt)));
}

/** 쓸 수 있는 링크(모양 맞고, 있고, 멈추지 않고, 만료 전이고, 만든 사람이 멈추지 않음)와 보낸 사람 이름. 아니면 null. */
export async function findUsableLink(token: string, tx?: Tx) {
  if (!SHARE_TOKEN_RE.test(token)) return null;
  const [row] = await (tx ?? db)
    .select({ link: shareLinks, senderName: users.username })
    .from(shareLinks)
    .innerJoin(users, eq(users.id, shareLinks.createdBy))
    .where(and(eq(shareLinks.token, token), live(), isNull(users.suspendedAt)));
  // 읽을 줄 아는 스냅숏 형식만 쓸 수 있다.
  return row && row.link.snapshot.v === 1 ? { ...row.link, senderName: row.senderName } : null;
}

export async function previewShareLink(token: string): Promise<SharePreview | null> {
  const found = await findUsableLink(token);
  if (!found) return null;
  const { snapshot } = found;
  return { name: snapshot.name, kind: snapshot.kind, senderName: found.senderName, counts: snapshot.counts, expiresAt: found.expiresAt };
}

export type ReceiveTarget = { kind: "received" } | { kind: "project"; projectId: string };

/** 받는 사람의 「받은 구성도」 프로젝트 id. 없으면 null. 이름 비교는 유니크 인덱스와 같은 SQL lower() 로 한다. */
export async function findReceivedProjectId(userId: string, tx?: Tx): Promise<string | null> {
  const [row] = await (tx ?? db)
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.ownerId, userId), sql`lower(${projects.name}) = lower(${RECEIVED_PROJECT_NAME})`))
    .limit(1);
  return row?.id ?? null;
}

/** 받는 사람의 「받은 구성도」 프로젝트. 없으면 만든다. 동시에 만들어 겹치면 먼저 생긴 것을 다시 찾는다. */
async function ensureReceivedProject(tx: Tx, userId: string): Promise<string> {
  const find = () => findReceivedProjectId(userId, tx);
  const found = await find();
  if (found) return found;
  // 유니크 인덱스에 걸리면 아무것도 넣지 않고 넘어간다(세이브포인트가 필요 없다).
  await tx.insert(projects).values({ ownerId: userId, name: RECEIVED_PROJECT_NAME }).onConflictDoNothing();
  const again = await find();
  if (!again) throw new NotFoundError();
  return again;
}

/**
 * 공유 링크의 스냅숏을 내 구성도로 받는다. 스냅숏만 읽고 보낸 사람의 원본은 읽지 않는다.
 * 모든 쓰기는 한 트랜잭션이라 중간에 실패해도 만들다 만 구성도가 남지 않는다.
 */
export async function receiveShareLink(userId: string, token: string, target: ReceiveTarget): Promise<{ projectId: string; diagramId: string }> {
  if (target.kind === "project") await assertOwnedProject(userId, target.projectId);
  const claim = await claimAttempt({ key: attemptKey.shareReceive(userId), limit: LIMITS.shareReceive });
  if (claim.limited) throw new ValidationError(MESSAGES.tooManyAttempts);
  try {
    return await db.transaction(async (tx) => {
      const found = await findUsableLink(token, tx);
      if (!found) throw new ValidationError(SHARE_MESSAGES.unusable);
      const bumped = await tx
        .update(shareLinks)
        .set({ receivedCount: sql`${shareLinks.receivedCount} + 1` })
        .where(and(eq(shareLinks.id, found.id), live()))
        .returning({ id: shareLinks.id });
      if (bumped.length === 0) throw new ValidationError(SHARE_MESSAGES.unusable);

      const snap = found.snapshot;
      const projectId = target.kind === "project" ? target.projectId : await ensureReceivedProject(tx, userId);
      const row = await insertCopy(projectId, snap.name, true, snap.layoutDirection, snap.kind, tx);
      const isInfra = snap.kind === "infra";
      await tx
        .update(diagrams)
        .set({ pinnedPositions: isInfra ? snap.pinnedPositions : {}, flowsSuggestedAt: sql`now()` })
        .where(eq(diagrams.id, row.id));
      await createVersion(row.id, snap.state, { source: "import", summary: `공유 링크로 받음(${found.senderName})`, tx });
      if (isInfra && snap.flows.length > 0) {
        // 한 문장으로 넣으면 createdAt 이 모두 같아져 순서가 흩어진다. 스냅숏 순서대로 1ms 씩 늘려 만든 순서를 지킨다.
        const base = Date.now();
        await tx
          .insert(flows)
          .values(snap.flows.map((f, i) => ({ diagramId: row.id, key: f.key, data: f.data, source: f.source, reviewed: f.reviewed, createdAt: new Date(base + i) })));
      }
      if (isInfra && snap.explanations.length > 0) {
        await tx
          .insert(explanations)
          .values(snap.explanations.map((e) => ({ diagramId: row.id, targetKind: e.targetKind, targetId: e.targetId, signature: e.signature, data: e.data })));
      }
      return { projectId, diagramId: row.id };
    });
  } catch (e) {
    await claim.release().catch(() => {});
    // 고른 프로젝트가 확인 뒤 받는 사이에 지워졌다(FK 위반)면 처음부터 없던 것과 같게 본다.
    if (target.kind === "project" && isForeignKeyViolation(e)) throw new NotFoundError();
    throw e;
  }
}

/** Postgres 외래키 위반(23503). drizzle 은 드라이버 오류를 cause 로 감싼다. */
function isForeignKeyViolation(e: unknown): boolean {
  for (let cur = e, depth = 0; cur && typeof cur === "object" && depth < 5; cur = (cur as { cause?: unknown }).cause, depth++) {
    if ((cur as { code?: unknown }).code === "23503") return true;
  }
  return false;
}
