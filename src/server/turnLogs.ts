import { lt } from "drizzle-orm";

import { db } from "@/db/client";
import { turnLogs } from "@/db/schema";
import { errorText, type TurnRecorder } from "@/server/chat/turnLog";

/** 이보다 오래된 차례 기록은 지운다. */
export const TURN_LOG_KEEP_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 한 줄을 DB 와 로그에 남긴다. 실패해도 차례를 막지 않는다(throw 하지 않고 한 줄만 남긴다). */
export async function writeTurnLog(rec: TurnRecorder): Promise<void> {
  try {
    const row = rec.row();
    // 기록 insert 가 실패해도 이 차례의 흔적이 로그에는 남도록 insert 보다 먼저 찍는다.
    console.info("[turn]", row);
    await db.insert(turnLogs).values(row);
  } catch (err) {
    console.error("turn log insert failed", errorText(err));
  }
}

/** 보관 기간이 지난 기록을 지우고 지운 행 수를 돌려준다. */
export async function purgeTurnLogs(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - TURN_LOG_KEEP_DAYS * DAY_MS);
  const gone = await db.delete(turnLogs).where(lt(turnLogs.createdAt, cutoff)).returning({ id: turnLogs.id });
  return gone.length;
}

/** 바로 한 번, 그 뒤 24시간마다 오래된 기록을 지운다. */
export function startTurnLogPurge(): void {
  const run = () => {
    purgeTurnLogs().catch((err) => console.error("turn log purge failed", errorText(err)));
  };
  run();
  setInterval(run, DAY_MS).unref();
}
