import { SHARE_TOKEN_RE } from "@/domain/share";

const PREFIX = "/share/";

/** 미들웨어가 요청마다 덮어쓰는, 현재 경로를 담는 요청 헤더. */
export const PATHNAME_HEADER = "x-pathname";

const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const DIAGRAM_RE = new RegExp(`^/p/${UUID}/d/${UUID}$`);

/** 로그인·가입 뒤 돌아갈 곳. `/share/<토큰>` 과 `/p/<uuid>/d/<uuid>` 만 그대로 받고 나머지는 null. */
export function safeNext(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (DIAGRAM_RE.test(value)) return value;
  if (!value.startsWith(PREFIX)) return null;
  return SHARE_TOKEN_RE.test(value.slice(PREFIX.length)) ? value : null;
}

/** 경로에 `next` 를 붙인다(안전한 값일 때만). 이미 `?` 가 있으면 `&` 로 잇는다. */
export function withNext(path: string, next: unknown): string {
  const safe = safeNext(next);
  if (!safe) return path;
  return `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(safe)}`;
}
