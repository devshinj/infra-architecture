import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { BUSY_MESSAGE } from "@/server/chat/busy";
import { NOT_TEXT_MESSAGE, saveDiagramText, TEXT_STALE_MESSAGE } from "@/server/diagramText";
import { NotFoundError, ValidationError } from "@/server/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 정리 전 raw 길이 상한. 정리 뒤 20,000자 초과는 검사가 too_long 으로 거절한다.
const BodySchema = z.object({
  text: z.string().max(40_000),
  expectedVersion: z.number().int().min(0),
});

const BAD_BODY = "저장할 글과 버전 번호를 확인해 주세요.";
const NEED_LOGIN = "로그인이 필요해요.";
const NOT_FOUND = "다이어그램을 찾을 수 없어요.";
const GENERIC = "저장하지 못했어요. 다시 시도해 주세요.";

const json = (body: unknown, status: number) => NextResponse.json(body, { status });

/** 사람이 고친 Mermaid 글을 검사해 새 버전으로 저장한다. */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return json({ error: NEED_LOGIN }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: BAD_BODY }, 400);
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return json({ error: BAD_BODY }, 400);

  const { id } = await ctx.params;
  try {
    const r = await saveDiagramText({ userId, diagramId: id, text: parsed.data.text, expectedVersion: parsed.data.expectedVersion, source: "form" });
    if (r.ok) return json({ version: r.version, text: r.text }, 200);
    switch (r.kind) {
      case "invalid":
        return json(r.fail.reason === "syntax" && r.fail.line ? { error: r.message, line: r.fail.line } : { error: r.message }, 400);
      case "not_text":
        return json({ error: NOT_TEXT_MESSAGE }, 400);
      case "stale":
        return json({ error: TEXT_STALE_MESSAGE, latestVersion: r.latestVersion }, 409);
      case "busy":
        return json({ error: BUSY_MESSAGE }, 409);
      case "learning":
        return json({ error: r.message }, 409);
    }
  } catch (err) {
    if (err instanceof NotFoundError) return json({ error: NOT_FOUND }, 404);
    if (err instanceof ValidationError) return json({ error: err.message }, 400);
    console.error("diagram text save failed", err);
    return json({ error: GENERIC }, 500);
  }
}
