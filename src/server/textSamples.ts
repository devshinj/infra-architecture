import { engineOf, type VersionState } from "@/domain/diagramKinds";
import { TEXT_SAMPLES } from "@/domain/samples/text";
import { BUSY_MESSAGE } from "@/server/chat/busy";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "@/server/chat/lock";
import { assertNotLearning } from "@/server/guide/runs";
import { getOwnedDiagram, ValidationError } from "@/server/projects";
import { createVersion } from "@/server/versions";

export const TEXT_ONLY_MESSAGE = "글 다이어그램에서만 쓸 수 있어요.";
export const SAMPLE_KIND_MESSAGE = "이 종류에 없는 샘플이에요.";

/**
 * 글 다이어그램에 샘플 글을 새 버전으로 넣는다(source "import"). 샘플 글은 쓰기 전에 시험이 검사한다.
 * 학습 중이면 거절하고, 대화 차례가 돌고 있으면(잠금) BUSY_MESSAGE 로 넣지 않는다.
 */
export async function importTextSample(userId: string, diagramId: string, sampleId: string): Promise<{ number: number }> {
  const d = await getOwnedDiagram(userId, diagramId);
  if (engineOf(d.kind) !== "mermaid") throw new ValidationError(TEXT_ONLY_MESSAGE);
  const sample = TEXT_SAMPLES.find((s) => s.id === sampleId);
  if (!sample || sample.kind !== d.kind) throw new ValidationError(SAMPLE_KIND_MESSAGE);
  await assertNotLearning(diagramId);
  const state: VersionState = { format: "mermaid", text: sample.text };
  const locked = await withDiagramLock(
    diagramId,
    () => createVersion(diagramId, state, { source: "import", summary: `샘플: ${sample.title}` }),
    { waitMs: USER_TURN_LOCK_WAIT_MS },
  );
  if (!locked.ok) throw new ValidationError(BUSY_MESSAGE);
  return { number: locked.value.number };
}
