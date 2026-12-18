import { describe, expect, test } from "vitest";

import { loginRedirectPath } from "@/middleware-paths";
import { safeNext, withNext } from "@/server/auth/next";

const TOKEN = "A".repeat(20) + "b_-" + "9".repeat(20);

describe("safeNext", () => {
  test("accepts exactly /share/<43 chars>", () => {
    expect(TOKEN).toHaveLength(43);
    expect(safeNext(`/share/${TOKEN}`)).toBe(`/share/${TOKEN}`);
  });
  test.each([
    "https://evil.example", "//evil.example", "/share/짧음", "/admin", "/share/x/../admin",
    `/share/${TOKEN}?a=1`, `/share/${TOKEN}/`, `/share/${TOKEN}#x`, `/share/${TOKEN}x`, `/share/${TOKEN.slice(1)}`,
    `/share/%41${TOKEN.slice(3)}`, `/share/${TOKEN}\n`, "", `//share/${TOKEN}`, `/Share/${TOKEN}`,
  ])("rejects %s", (v) => expect(safeNext(v)).toBeNull());
  test("rejects non-strings", () => {
    expect(safeNext(undefined)).toBeNull();
    expect(safeNext(null)).toBeNull();
    expect(safeNext([`/share/${TOKEN}`])).toBeNull();
    expect(safeNext(42)).toBeNull();
  });
});

describe("withNext", () => {
  test("appends encoded next only when safe", () => {
    expect(withNext("/signup", `/share/${TOKEN}`)).toBe(`/signup?next=%2Fshare%2F${TOKEN}`);
    expect(withNext("/signup", "/admin")).toBe("/signup");
    expect(withNext("/login?notice=signup", `/share/${TOKEN}`)).toBe(`/login?notice=signup&next=%2Fshare%2F${TOKEN}`);
  });
});

describe("loginRedirectPath", () => {
  test("share link keeps next, others go plain", () => {
    expect(loginRedirectPath(`/share/${TOKEN}`)).toBe(`/login?next=%2Fshare%2F${TOKEN}`);
    expect(loginRedirectPath("/p/abc")).toBe("/login");
    expect(loginRedirectPath("/share/short")).toBe("/login");
    expect(loginRedirectPath("/")).toBe("/login");
  });
});

const U1 = "0b1c2d3e-0000-4000-8000-123456789abc";
const U2 = "ABCDEF01-0000-4000-8000-123456789abc";
describe("safeNext diagram", () => {
  test("accepts /p/<uuid>/d/<uuid>", () => {
    expect(safeNext(`/p/${U1}/d/${U2}`)).toBe(`/p/${U1}/d/${U2}`);
  });
  test.each([
    `/p/${U1}/d/${U2}/x`, `/p/${U1}/d/${U2}?a=1`, `/p/${U1}/d/${U2}/`, `/p/${U1}/d/${U2}#x`, "//evil.com",
    "/p/abc/d/def", `/p/${U1}/d/../../x`, `/p/${U1}/d/${U2}\n`, `//p/${U1}/d/${U2}`,
  ])("rejects %s", (v) => expect(safeNext(v)).toBeNull());
});
