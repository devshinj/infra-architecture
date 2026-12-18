"use server";

import { notFound } from "next/navigation";

import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import { createShareLink, listShareLinks, revokeShareLink, type ShareLinkRow } from "@/server/share";
import { NotFoundError, ValidationError } from "@/server/projects";

/** 화면으로 넘기는 링크 한 줄. 날짜는 ISO 문자열이다. */
export type ShareLinkItem = { id: string; url: string; createdAt: string; expiresAt: string; receivedCount: number };

export type ShareActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

const toItem = (r: ShareLinkRow): ShareLinkItem => ({
  id: r.id,
  url: r.url,
  createdAt: r.createdAt.toISOString(),
  expiresAt: r.expiresAt.toISOString(),
  receivedCount: r.receivedCount,
});

/** 각 입구가 자기 로그인 확인을 한다. 없거나 남의 것이면 404, 검증 실패는 데이터로 돌려준다. */
async function run<T extends object>(fn: (uid: string) => Promise<T>): Promise<ShareActionResult<T>> {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return redirectToLogin();
  try {
    return { ok: true as const, ...(await fn(uid)) };
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    if (e instanceof ValidationError) return { ok: false as const, error: e.message };
    throw e;
  }
}

export async function createShareLinkAction(diagramId: string): Promise<ShareActionResult<{ link: ShareLinkItem }>> {
  return run(async (uid) => ({ link: toItem(await createShareLink(uid, String(diagramId ?? ""))) }));
}

export async function listShareLinksAction(diagramId: string): Promise<ShareActionResult<{ links: ShareLinkItem[] }>> {
  return run(async (uid) => ({ links: (await listShareLinks(uid, String(diagramId ?? ""))).map(toItem) }));
}

export async function revokeShareLinkAction(linkId: string): Promise<ShareActionResult> {
  return run(async (uid) => {
    await revokeShareLink(uid, String(linkId ?? ""));
    return {};
  });
}
