/** Postgres 유니크 위반(23505)이면 그 제약 이름을, 아니면 null. drizzle 은 드라이버 오류를 cause 로 감싸므로 5단까지 따라간다. */
export function uniqueViolation(e: unknown): { constraint?: string } | null {
  for (let cur = e, depth = 0; cur && typeof cur === "object" && depth < 5; cur = (cur as { cause?: unknown }).cause, depth++) {
    const pg = cur as { code?: unknown; constraint_name?: unknown };
    if (pg.code === "23505") return { constraint: typeof pg.constraint_name === "string" ? pg.constraint_name : undefined };
  }
  return null;
}

/** 유니크 위반인가. 제약 이름을 주면 그 제약에서 난 위반만 true. */
export function isUniqueViolation(e: unknown, constraint?: string): boolean {
  for (let cur = e, depth = 0; cur && typeof cur === "object" && depth < 5; cur = (cur as { cause?: unknown }).cause, depth++) {
    const pg = cur as { code?: unknown; constraint_name?: unknown };
    if (pg.code === "23505" && (constraint === undefined || pg.constraint_name === constraint)) return true;
  }
  return false;
}
