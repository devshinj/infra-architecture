/** cause 사슬(5단까지)을 따라가며 Postgres 오류 중 조건에 맞는 첫 단을 돌려준다. drizzle 은 드라이버 오류를 cause 로 감싼다. */
function findPgError(e: unknown, match: (pg: { code?: unknown; constraint_name?: unknown }) => boolean): { code?: unknown; constraint_name?: unknown } | null {
  for (let cur = e, depth = 0; cur && typeof cur === "object" && depth < 5; cur = (cur as { cause?: unknown }).cause, depth++) {
    const pg = cur as { code?: unknown; constraint_name?: unknown };
    if (match(pg)) return pg;
  }
  return null;
}

/** 이 SQLSTATE 코드의 Postgres 오류가 cause 사슬에 있는가(예: 외래키 위반 23503). */
export const hasPgCode = (e: unknown, code: string): boolean => findPgError(e, (pg) => pg.code === code) !== null;

/**
 * Postgres 유니크 위반(23505)이면 그 제약 이름을, 아니면 null. drizzle 은 드라이버 오류를 cause 로 감싸므로 5단까지 따라간다.
 * 제약 이름을 주면 그 이름의 23505 단만 찾는다.
 */
export function uniqueViolation(e: unknown, constraint?: string): { constraint?: string } | null {
  const pg = findPgError(e, (x) => x.code === "23505" && (constraint === undefined || x.constraint_name === constraint));
  return pg ? { constraint: typeof pg.constraint_name === "string" ? pg.constraint_name : undefined } : null;
}

/** 유니크 위반인가. 제약 이름을 주면 그 제약에서 난 위반만 true. */
export const isUniqueViolation = (e: unknown, constraint?: string): boolean => uniqueViolation(e, constraint) !== null;
