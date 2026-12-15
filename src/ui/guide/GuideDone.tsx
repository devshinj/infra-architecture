"use client";

import Link from "next/link";
import { useState } from "react";

import type { CourseRow } from "@/domain/guides/course";
import { ENV_LABEL, type GuideEnv, type GuideStageId } from "@/domain/guides/types";
import { euro, iGa } from "@/domain/josa";

import { Button, buttonClassName } from "../Button";
import { GENERIC_ERROR } from "../dialogs";
import { ordinal } from "./CourseStrip";
import styles from "./guide.module.css";
import { useStageStart } from "./useStageStart";

export const GUIDE_FREE_LINE = "이제 자유롭게 고쳐 보세요.";

/** "클라우드라면", "다른 환경이라면": 받침에 맞춘다. */
const ramyeon = (w: string) => (iGa(w).endsWith("이") ? `${w}이라면` : `${w}라면`);

export const rebuildLabel = (env: GuideEnv) => `${euro(ENV_LABEL[env])} 다시 만들기`;

export interface GuideDoneProps {
  /** 이 구성도의 환경(표의 왼쪽 열 이름). 모르면 null. */
  env: GuideEnv | null;
  outro?: string;
  otherEnv?: readonly { from: string; to: string }[];
  /** 다시 만들 수 있는 다른 환경. */
  rebuild?: readonly GuideEnv[];
  /** 그 환경으로 새 구성도를 만들고 연다. 실패하면 오류 글. 없으면 버튼을 그리지 않는다. */
  onRebuild?(env: GuideEnv): Promise<string | void>;
  /** 주제 id. 「다음 단계」를 시작할 때 쓴다. */
  guideId?: string;
  /** 이 학습의 단계. course 에서 다음 단계를 찾는다. */
  stage?: GuideStageId;
  /** 이 주제의 학습 과정 줄. 단계가 하나뿐이거나 모르면 없다(다음 단계 영역을 그리지 않는다). */
  course?: CourseRow[] | null;
  /** 글 단계의 「처음부터 다시」. 실패하면 오류 글. 없으면 버튼을 그리지 않는다. */
  onRestart?(): Promise<string | void>;
}

/** 「다음 단계: ④ 상태 변화」. 다음 단계가 없으면(마지막이거나 줄이 없으면) 「학습 모드로」 링크. 줄이 없는 주제는 그리지 않는다. */
function NextStage({ guideId, stage, course }: { guideId: string; stage: GuideStageId; course: CourseRow[] }) {
  const { start, starting, error } = useStageStart(guideId);
  const i = course.findIndex((r) => r.stage === stage);
  const next = i >= 0 ? course[i + 1] : undefined;
  return (
    <>
      {next ? (
        <Button size="sm" disabled={starting !== null} aria-busy={starting !== null || undefined} onClick={() => void start(next.stage)}>
          {starting !== null ? "여는 중…" : `다음 단계: ${ordinal(i + 1)} ${next.title}`}
        </Button>
      ) : (
        <Link href="/learn" {...buttonClassName({ size: "sm" })}>
          학습 모드로
        </Link>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** 학습 완료 판: 만든 것 요약, 다른 환경이라면 무엇이 무엇으로 바뀌는지 표, 다른 환경으로 다시 만들기. */
export function GuideDone({ env, outro, otherEnv = [], rebuild = [], onRebuild, guideId, stage, course, onRestart }: GuideDoneProps) {
  const [pending, setPending] = useState<GuideEnv | null>(null);
  const [restarting, setRestarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fromLabel = env ? ENV_LABEL[env] : "지금";
  const toLabel = rebuild.length === 1 ? ENV_LABEL[rebuild[0]!] : "다른 환경";
  const go = async (e: GuideEnv) => {
    if (pending || !onRebuild) return;
    setPending(e);
    setError(null);
    try {
      const err = await onRebuild(e);
      // 성공하면 새 구성도로 옮겨 가는 동안 버튼을 막아 둔다(두 번 만들지 않게).
      if (err) {
        setError(err);
        setPending(null);
      }
    } catch {
      setError(GENERIC_ERROR);
      setPending(null);
    }
  };
  const restart = async () => {
    if (restarting || !onRestart) return;
    setRestarting(true);
    setError(null);
    try {
      const err = await onRestart();
      // 성공하면 학습이 다시 진행 중이 되어 이 판의 동작 버튼은 그려지지 않는다(ChatPanel). 실패했을 때만 다시 누를 수 있게 푼다.
      if (err) {
        setError(err);
        setRestarting(false);
      }
    } catch {
      setError(GENERIC_ERROR);
      setRestarting(false);
    }
  };
  return (
    <div className={styles.done}>
      {outro && <p className={styles.outro}>{outro}</p>}
      {otherEnv.length > 0 && (
        <table className={styles.table}>
          <caption>{`${ramyeon(toLabel)} 이렇게 바뀌어요`}</caption>
          <thead>
            <tr>
              <th scope="col">{fromLabel}</th>
              <th scope="col">{toLabel}</th>
            </tr>
          </thead>
          <tbody>
            {otherEnv.map((r, i) => (
              <tr key={i}>
                <td>{r.from}</td>
                <td>{r.to}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className={styles.free}>{GUIDE_FREE_LINE}</p>
      {onRebuild && rebuild.length > 0 && (
        <div className={styles.rebuild}>
          {rebuild.map((e) => (
            <Button key={e} size="sm" disabled={pending !== null} aria-busy={pending === e || undefined} onClick={() => void go(e)}>
              {pending === e ? "만드는 중…" : rebuildLabel(e)}
            </Button>
          ))}
        </div>
      )}
      {(onRestart || (guideId && stage && course)) && (
        <div className={styles.rebuild}>
          {guideId && stage && course && <NextStage guideId={guideId} stage={stage} course={course} />}
          {onRestart && (
            <Button size="sm" variant="quiet" disabled={restarting} aria-busy={restarting || undefined} onClick={() => void restart()}>
              {restarting ? "다시 시작하는 중…" : "처음부터 다시"}
            </Button>
          )}
        </div>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
