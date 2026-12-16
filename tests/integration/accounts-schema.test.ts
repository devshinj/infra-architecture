import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { adminActions, emailChangeTokens, passwordResetTokens, users } from "@/db/schema";

describe("계정 관리 스키마(0017)", () => {
  test("새 계정은 관리자 아님·멈춤 없음·마지막 로그인 없음, 비밀번호 없이도 만들 수 있다", async () => {
    const [u] = await db.insert(users).values({ username: "nopw", email: "nopw@b.co", passwordHash: null }).returning();
    expect(u).toMatchObject({ isAdmin: false, suspendedAt: null, lastLoginAt: null, passwordHash: null });
  });

  test("재설정 링크 purpose 기본값은 reset", async () => {
    const [u] = await db.insert(users).values({ username: "purp", email: "purp@b.co", passwordHash: "x" }).returning();
    const [t] = await db
      .insert(passwordResetTokens)
      .values({ tokenHash: "h-purp", userId: u.id, expiresAt: new Date(Date.now() + 3600_000) })
      .returning();
    expect(t.purpose).toBe("reset");
  });

  test("계정을 지우면 email_change_tokens 는 함께 지워지고 admin_actions 는 이름을 남긴 채 id 만 비운다", async () => {
    const [u] = await db.insert(users).values({ username: "gone", email: "gone@b.co", passwordHash: "x" }).returning();
    await db
      .insert(emailChangeTokens)
      .values({ tokenHash: "h-gone", userId: u.id, newEmail: "new@b.co", expiresAt: new Date(Date.now() + 3600_000) });
    await db.insert(adminActions).values({
      adminId: u.id,
      adminName: "gone",
      targetId: u.id,
      targetName: "gone",
      action: "suspend",
      detail: { why: "test" },
    });

    await db.delete(users).where(eq(users.id, u.id));

    expect(await db.select().from(emailChangeTokens).where(eq(emailChangeTokens.tokenHash, "h-gone"))).toHaveLength(0);
    const rows = await db.select().from(adminActions).where(eq(adminActions.adminName, "gone"));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ adminId: null, targetId: null, adminName: "gone", targetName: "gone", action: "suspend" });
  });
});
