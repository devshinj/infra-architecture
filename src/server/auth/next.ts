import { SHARE_TOKEN_RE } from "@/domain/share";

const PREFIX = "/share/";

/** 로그인·가입 뒤 돌아갈 곳. 공유 링크 경로(`/share/<토큰>`)만 그대로 받고 나머지는 null. */
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith(PREFIX)) return null;
  return SHARE_TOKEN_RE.test(value.slice(PREFIX.length)) ? value : null;
}

/** 경로에 `next` 를 붙인다(안전한 값일 때만). 이미 `?` 가 있으면 `&` 로 잇는다. */
export function withNext(path: string, next: unknown): string {
  const safe = safeNext(next);
  if (!safe) return path;
  return `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(safe)}`;
}
