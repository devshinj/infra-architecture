"use client";

import { useId } from "react";

import { kindDef } from "@/domain/diagramKinds";
import type { CourseRow, CourseStatus } from "@/domain/guides/course";
import type { GuideStageId } from "@/domain/guides/types";

import { Button } from "../Button";
import styles from "./guide.module.css";
import { useStageStart } from "./useStageStart";

const ORDINALS = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨"];
export const ordinal = (i: number) => ORDINALS[i] ?? `${i + 1}.`;

const ACTION: Record<CourseStatus, string> = { todo: "시작", active: "이어 하기", done: "다시 보기" };

export interface CourseStripProps {
  /** 시작할 주제(startGuideStageAction 에 넘긴다). */
  guideId: string;
  rows: CourseRow[];
  /** 지금 보고 있는 단계: aria-current="step". */
  current?: GuideStageId;
  /** 바깥 사정으로 막을 때(차례가 도는 중 등). */
  disabled?: boolean;
  /** 대화 카드 머리용 작은 모양: 단계 이름 자체가 단추다. */
  compact?: boolean;
}

/**
 * 한 주제의 학습 과정 줄(① 업무 흐름 → ② 시스템 구성 → …). 줄마다 종류·진행과 단추(시작·이어 하기·다시 보기)를 둔다.
 * 단추를 누르면 그 단계의 구성도로 간다(없으면 새로 만든다). 여는 동안은 모든 단추를 막는다.
 */
export function CourseStrip({ guideId, rows, current, disabled = false, compact = false }: CourseStripProps) {
  const { start, starting, error } = useStageStart(guideId);
  const id = useId();
  const blocked = disabled || starting !== null;
  return (
    <div className={compact ? styles.courseCompact : styles.course}>
      <ol className={styles.courseList} aria-label="단계 목록">
        {rows.map((r, i) => {
          const titleId = `${id}-${r.stage}`;
          const label = `${ordinal(i)} ${r.title}`;
          const here = r.stage === current;
          return (
            <li key={r.stage} className={styles.courseRow} data-status={r.status} data-stage={r.stage} {...(here ? { "aria-current": "step" as const } : {})}>
              {compact && !here ? (
                <button
                  type="button"
                  className={styles.courseStage}
                  disabled={blocked}
                  aria-busy={starting === r.stage || undefined}
                  onClick={() => void start(r.stage)}
                >
                  {label}
                </button>
              ) : (
                <span id={titleId} className={styles.courseTitle} title={label}>
                  {label}
                </span>
              )}
              <span className={styles.courseMeta}>
                {/* 종류 칩은 단계 색(li 의 data-stage), 진행 배지는 상태 색. 사이 빈칸은 보조기기가 두 낱말로 읽게 한다. */}
                <span className={styles.stageKind}>{kindDef(r.kind).labelKo}</span>{" "}
                <span className={styles.statusPill} data-status={r.status}>
                  {r.progress}
                </span>
              </span>
              {!compact && (
                <Button
                  size="sm"
                  disabled={blocked}
                  aria-describedby={titleId}
                  aria-busy={starting === r.stage || undefined}
                  onClick={() => void start(r.stage)}
                >
                  {starting === r.stage ? "여는 중…" : ACTION[r.status]}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
