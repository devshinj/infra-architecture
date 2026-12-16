import { and, eq, isNull } from "drizzle-orm";

import type { Tx } from "@/db/client";
import { emailChangeTokens, passwordResetTokens } from "@/db/schema";

/**
 * 그 계정에 남아 있는 아직 안 쓴 링크를 모두 쓴 것으로 돌린다.
 * 계정을 되찾거나(비밀번호 재설정·바꾸기) 멈추거나(관리자) 이메일이 바뀌면, 그 전에 나간 링크로 계정을 다시 빼앗지 못하게 한다.
 * "email": 이메일 확인 링크, "password": 재설정·초대 링크.
 */
export async function revokePendingLinks(tx: Tx, userId: string, kinds: ReadonlyArray<"email" | "password">): Promise<void> {
  const now = new Date();
  if (kinds.includes("email")) {
    await tx
      .update(emailChangeTokens)
      .set({ usedAt: now })
      .where(and(eq(emailChangeTokens.userId, userId), isNull(emailChangeTokens.usedAt)));
  }
  if (kinds.includes("password")) {
    await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(and(eq(passwordResetTokens.userId, userId), isNull(passwordResetTokens.usedAt)));
  }
}
