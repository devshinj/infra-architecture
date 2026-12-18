"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import { NotFoundError, ValidationError } from "@/server/projects";
import { SHARE_MESSAGES } from "@/domain/share";
import { receiveShareLink, type ReceiveTarget } from "@/server/share";

/** 받기. 실패는 데이터로, 성공은 새 구성도로 이동한다(redirect 는 try 밖). */
export async function receiveShareAction(token: string, target: ReceiveTarget): Promise<{ ok: false; error: string; refresh?: true }> {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return redirectToLogin();
  const t: ReceiveTarget =
    target && target.kind === "project" ? { kind: "project", projectId: String(target.projectId ?? "") } : { kind: "received" };
  let done: { projectId: string; diagramId: string };
  try {
    done = await receiveShareLink(uid, String(token ?? ""), t);
  } catch (e) {
    if (e instanceof NotFoundError) return { ok: false, error: SHARE_MESSAGES.projectGone, refresh: true };
    if (e instanceof ValidationError) return { ok: false, error: e.message };
    throw e;
  }
  // 사이드바가 새 구성도를 바로 보이게 한다.
  revalidatePath("/", "layout");
  redirect(`/p/${done.projectId}/d/${done.diagramId}`);
}
