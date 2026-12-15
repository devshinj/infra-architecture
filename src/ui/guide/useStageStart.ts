"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

import { startGuideStageAction } from "@/app/(app)/actions";
import type { GuideStageId } from "@/domain/guides/types";

import { GENERIC_ERROR } from "../dialogs";
import { useShell } from "../Shell";

/**
 * 학습 단계를 시작하고(있던 학습이면 그 구성도로) 그 구성도 화면으로 옮겨 가는 동작. 단계 줄·완료 판의 「다음 단계」가 쓴다.
 * 옮겨 가는 동안은 본문을 작업 화면 뼈대로 덮고(사이드바에서 구성도를 고를 때와 같다), starting 이 켜져 있어 두 번 시작하지 못한다.
 */
export function useStageStart(guideId: string) {
  const router = useRouter();
  const [starting, setStarting] = useState<GuideStageId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [navPending, startNav] = useTransition();
  const { setNavigating } = useShell();
  useEffect(() => setNavigating(navPending), [navPending, setNavigating]);
  // 전환이 끝나는 커밋에서 이 화면은 이미 사라져 위 effect 가 false 로 다시 돌지 않는다: 사라질 때 직접 푼다.
  useEffect(() => () => setNavigating(false), [setNavigating]);

  const start = useCallback(
    async (stage: GuideStageId) => {
      if (starting) return;
      setStarting(stage);
      setError(null);
      try {
        const r = await startGuideStageAction(guideId, stage);
        if (!r.ok) {
          setError(r.error);
          setStarting(null);
          return;
        }
        startNav(() => router.push(`/p/${r.projectId}/d/${r.diagramId}`));
      } catch {
        setError(GENERIC_ERROR);
        setStarting(null);
      }
    },
    [guideId, router, starting],
  );

  return { start, starting, error };
}
