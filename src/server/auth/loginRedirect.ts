import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PATHNAME_HEADER, withNext } from "./next";

/** 세션이 끊겼을 때 현재 화면(받기·구성도)으로 돌아올 수 있게 next 를 붙여 로그인으로 보낸다. */
export async function redirectToLogin(): Promise<never> {
  const h = await headers();
  return redirect(withNext("/login", h.get(PATHNAME_HEADER)));
}
