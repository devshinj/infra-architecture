import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: vi.fn() }));

import { auth } from "@/auth";
import { createAccountAction, setSuspendedAction } from "@/app/(app)/admin/actions";
import { db } from "@/db/client";
import { adminActions, users } from "@/db/schema";
import { signup } from "@/server/auth/signup";

const authMock = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;
const as = (userId: string) => authMock.mockResolvedValue({ user: { id: userId } });

beforeEach(() => authMock.mockReset());

async function makeUser(username: string, opts: { admin?: boolean; suspended?: boolean } = {}) {
  const r = await signup({ username, password: "password1", email: `${username}@b.co` });
  if (!r.ok) throw new Error("signup failed");
  await db
    .update(users)
    .set({ isAdmin: opts.admin ?? false, suspendedAt: opts.suspended ? new Date() : null })
    .where(eq(users.id, r.userId));
  return r.userId;
}

const countUsers = async () => (await db.select({ id: users.id }).from(users)).length;
const suspendedOf = async (id: string) => (await db.select({ s: users.suspendedAt }).from(users).where(eq(users.id, id)))[0].s;

/** Next 의 notFound() 는 digest 가 NEXT_HTTP_ERROR_FALLBACK;404 인 오류를 던진다. */
const expectNotFound = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ digest: expect.stringContaining("404") });

describe("관리 서버 액션의 서버 쪽 문", () => {
  test("일반 사용자와 멈춘 관리자는 404 를 받고 DB 는 그대로, 활성 관리자는 ok", async () => {
    const target = await makeUser("target");
    const plain = await makeUser("plain");
    const frozenAdmin = await makeUser("frozen", { admin: true, suspended: true });
    const boss = await makeUser("boss", { admin: true });
    const before = await countUsers();

    for (const actor of [plain, frozenAdmin]) {
      as(actor);
      await expectNotFound(setSuspendedAction(target, true));
      await expectNotFound(createAccountAction("newbie", "newbie@b.co"));
    }
    expect(await suspendedOf(target)).toBeNull();
    expect(await countUsers()).toBe(before);
    expect(await db.select().from(adminActions)).toHaveLength(0);

    as(boss);
    expect(await setSuspendedAction(target, true)).toEqual({ ok: true });
    expect(await suspendedOf(target)).not.toBeNull();
    vi.spyOn(console, "info").mockImplementation(() => {});
    expect(await createAccountAction("newbie", "newbie@b.co")).toMatchObject({ ok: true });
    expect(await countUsers()).toBe(before + 1);
  });
});
