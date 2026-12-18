import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { redirectToLogin } from "@/server/auth/loginRedirect";
import { NotFoundError, ValidationError } from "@/server/projects";

/** 서버 액션의 결과: 예상한 실패는 데이터로 돌려준다(운영에서는 던진 오류의 문구가 가려진다). */
export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };

/**
 * 입구마다 자기 세션으로 사용자 id 를 얻는다. 없으면 로그인 화면으로.
 * redirectToLogin 의 NEXT_REDIRECT 가 삼켜지지 않게 호출하는 쪽은 try 밖에서 부른다.
 */
export async function requireUserId(): Promise<string> {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return redirectToLogin();
  return id;
}

/** 없거나 남의 것이면(NotFoundError) 404. 그 밖의 오류는 그대로 던진다. */
export async function notFoundTo404<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
}

type ErrorCtor = abstract new (...args: never[]) => Error;

/**
 * fn 의 결과를 `{ ok: true, ...값 }` 으로, ValidationError(와 alsoData 로 넘긴 오류)는 `{ ok: false, error }` 데이터로,
 * NotFoundError 는 404 로 바꾼다. 그 밖의 오류는 던진다.
 */
export async function resultOf<T extends object>(
  fn: () => Promise<T>,
  opts: { alsoData?: ErrorCtor[] } = {},
): Promise<ActionResult<T>> {
  return notFoundTo404(async () => {
    try {
      return { ok: true as const, ...(await fn()) };
    } catch (e) {
      if (e instanceof ValidationError || opts.alsoData?.some((C) => e instanceof C)) {
        return { ok: false as const, error: (e as Error).message };
      }
      throw e;
    }
  });
}
