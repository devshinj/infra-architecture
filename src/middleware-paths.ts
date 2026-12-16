import { safeNext, withNext } from "@/server/auth/next";

// /api/mcp 는 로그인 세션 대신 라우트가 직접 키(Authorization: Bearer)를 확인한다.
// /api/health 는 컨테이너·프록시 헬스체크용이라 로그인 없이 연다(DB 가 닿는지만 알려 준다).
const PUBLIC = [/^\/login$/, /^\/signup$/, /^\/reset(\/.*)?$/, /^\/verify-email\/[^/]+$/, /^\/api\/auth(\/.*)?$/, /^\/api\/mcp$/, /^\/api\/health$/];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC.some((re) => re.test(pathname));
}

export type AuthDecision = "next" | "unauthorized" | "redirect-login";

/** 미로그인 요청 처리: API 는 401 JSON, 화면은 /login 으로 보낸다. */
export function authDecision(pathname: string, authed: boolean): AuthDecision {
  if (authed || isPublicPath(pathname)) return "next";
  return pathname.startsWith("/api/") ? "unauthorized" : "redirect-login";
}

/** 미로그인 화면 요청이 갈 로그인 주소. 공유 링크면 돌아올 곳(next)을 붙인다. */
export function loginRedirectPath(pathname: string): string {
  return withNext("/login", safeNext(pathname));
}
