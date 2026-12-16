import { randomBytes } from "node:crypto";

import { and, asc, desc, eq, gt, isNull, sql } from "drizzle-orm";

import { db, type Tx } from "@/db/client";
import { diagrams, explanations, flows, shareLinks, users } from "@/db/schema";
import { emptyTextState, type DiagramKind, type VersionState } from "@/domain/diagramKinds";
import { countsOf, SHARE_LIMITS, SHARE_MESSAGES, SHARE_TOKEN_RE } from "@/domain/share";
import type { ShareCounts, ShareSnapshot } from "@/domain/share";
import { emptyState } from "@/domain/types";
import { env } from "@/env";
import { assertUuid, getOwnedDiagram, NotFoundError, ValidationError } from "@/server/projects";
import { getLatestState } from "@/server/versions";

export type ShareLinkRow = { id: string; url: string; createdAt: Date; expiresAt: Date; receivedCount: number };

export type SharePreview = { name: string; kind: DiagramKind; senderName: string; counts: ShareCounts; expiresAt: Date };

const DAY_MS = 86_400_000;
const live = () => and(isNull(shareLinks.revokedAt), gt(shareLinks.expiresAt, sql`now()`));
const urlOf = (token: string) => `${env.APP_URL.replace(/\/+$/, "")}/share/${token}`;
const toRow = (r: { id: string; token: string; createdAt: Date; expiresAt: Date; receivedCount: number }): ShareLinkRow => ({
  id: r.id,
  url: urlOf(r.token),
  createdAt: r.createdAt,
  expiresAt: r.expiresAt,
  receivedCount: r.receivedCount,
});

export async function createShareLink(userId: string, diagramId: string): Promise<ShareLinkRow> {
  const d = await getOwnedDiagram(userId, diagramId);
  return db.transaction(async (tx) => {
    // 같은 구성도의 동시 생성을 직렬화한다.
    await tx.select({ id: diagrams.id }).from(diagrams).where(eq(diagrams.id, diagramId)).for("update");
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
      .returning();
    return toRow(row);
  });
}

export async function listShareLinks(userId: string, diagramId: string): Promise<ShareLinkRow[]> {
  await getOwnedDiagram(userId, diagramId);
  const rows = await db
    .select()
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
  return row ? { ...row.link, senderName: row.senderName } : null;
}

export async function previewShareLink(token: string): Promise<SharePreview | null> {
  const found = await findUsableLink(token);
  if (!found) return null;
  const { snapshot } = found;
  return { name: snapshot.name, kind: snapshot.kind, senderName: found.senderName, counts: snapshot.counts, expiresAt: found.expiresAt };
}
