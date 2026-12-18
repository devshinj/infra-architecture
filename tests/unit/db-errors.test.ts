import { describe, expect, it } from "vitest";

import { isUniqueViolation, uniqueViolation } from "@/server/db-errors";

const pg = (code: string, constraint_name?: string) => ({ code, constraint_name });
const wrap = (inner: unknown, levels: number) => {
  let cur: unknown = inner;
  for (let i = 0; i < levels; i++) cur = { cause: cur };
  return cur;
};

describe("isUniqueViolation", () => {
  it("직접 23505 이면 true", () => {
    expect(isUniqueViolation(pg("23505"))).toBe(true);
  });
  it("cause 2단 아래여도 true", () => {
    expect(isUniqueViolation(wrap(pg("23505"), 2))).toBe(true);
  });
  it("cause 6단 아래는 찾지 않는다", () => {
    expect(isUniqueViolation(wrap(pg("23505"), 6))).toBe(false);
  });
  it("다른 코드는 false", () => {
    expect(isUniqueViolation(pg("23503"))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
    expect(isUniqueViolation("23505")).toBe(false);
  });
  it("constraint 를 주면 이름까지 맞아야 true", () => {
    expect(isUniqueViolation(wrap(pg("23505", "a_uidx"), 1), "a_uidx")).toBe(true);
    expect(isUniqueViolation(wrap(pg("23505", "b_uidx"), 1), "a_uidx")).toBe(false);
  });
});

describe("uniqueViolation", () => {
  it("위반이 아니면 null, 맞으면 제약 이름을 돌려준다", () => {
    expect(uniqueViolation(new Error("x"))).toBeNull();
    expect(uniqueViolation(wrap(pg("23505", "users_email_unique"), 1))).toEqual({ constraint: "users_email_unique" });
  });
});
