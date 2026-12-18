import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { PATHNAME_HEADER } from "@/server/auth/next";

import { authConfig } from "./auth.config";
import { authDecision, loginRedirectPath } from "./middleware-paths";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const decision = authDecision(req.nextUrl.pathname, !!req.auth);
  if (decision === "next") {
    // 브라우저가 보낸 같은 이름 헤더는 여기서 덮는다(위조 방지).
    const headers = new Headers(req.headers);
    headers.set(PATHNAME_HEADER, req.nextUrl.pathname);
    return NextResponse.next({ request: { headers } });
  }
  if (decision === "unauthorized") {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }
  return NextResponse.redirect(new URL(loginRedirectPath(req.nextUrl.pathname), req.nextUrl.origin));
});

export const config = {
  // _next 와 정적 파일(확장자가 있는 경로)은 검사하지 않는다.
  matcher: ["/((?!_next/|favicon\\.ico$|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|woff2?)$).*)"],
};
