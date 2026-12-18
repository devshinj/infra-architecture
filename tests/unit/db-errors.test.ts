import { describe, expect, it } from "vitest";

import { hasPgCode, isUniqueViolation, uniqueViolation } from "@/server/db-errors";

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

describe("제약 이름 지정", () => {
  it("바깥 23505 가 다른 제약이어도 안쪽의 이름 맞는 단을 찾는다", () => {
    const e = { ...pg("23505", "other_uidx"), cause: pg("23505", "a_uidx") };
    expect(isUniqueViolation(e, "a_uidx")).toBe(true);
    expect(uniqueViolation(e, "a_uidx")).toEqual({ constraint: "a_uidx" });
    expect(isUniqueViolation(e, "c_uidx")).toBe(false);
  });
});

describe("uniqueViolation", () => {
  it("위반이 아니면 null, 맞으면 제약 이름을 돌려준다", () => {
    expect(uniqueViolation(new Error("x"))).toBeNull();
    expect(uniqueViolation(wrap(pg("23505", "users_email_unique"), 1))).toEqual({ constraint: "users_email_unique" });
  });
});

describe("hasPgCode", () => {
  it("외래키 위반(23503)을 cause 5단까지 찾는다", () => {
    expect(hasPgCode(pg("23503"), "23503")).toBe(true);
    expect(hasPgCode(wrap(pg("23503"), 4), "23503")).toBe(true);
    expect(hasPgCode(wrap(pg("23503"), 6), "23503")).toBe(false);
    expect(hasPgCode(pg("23505"), "23503")).toBe(false);
    expect(hasPgCode(null, "23503")).toBe(false);
  });
});
