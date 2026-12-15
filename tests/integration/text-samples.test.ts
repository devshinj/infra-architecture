import { describe, expect, test } from "vitest";

import { TEXT_SAMPLES } from "@/domain/samples/text";
import { BUSY_MESSAGE } from "@/server/chat/busy";
import { LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { startGuideStage } from "@/server/guide/start";
import { createDiagram, createProject } from "@/server/projects";
import { importTextSample, SAMPLE_KIND_MESSAGE, TEXT_ONLY_MESSAGE } from "@/server/textSamples";
import { getLatestState, listVersions } from "@/server/versions";

import { holdDiagramLock, makeOwnedDiagram } from "./helpers";

async function makeText(kind: "er" | "class" | "flowchart" = "er") {
  const { userId } = await makeOwnedDiagram();
  const p = await createProject(userId, "text-p");
  const d = await createDiagram(userId, p.id, "글", kind);
  return { userId, diagramId: d.id };
}
const sample = (id: string) => TEXT_SAMPLES.find((s) => s.id === id)!;

describe("importTextSample", () => {
  test("성공하면 최신 글이 샘플이고 이력에 import 로 남는다", async () => {
    const { userId, diagramId } = await makeText("er");
    const r = await importTextSample(userId, diagramId, "shop-er");
    expect(r).toEqual({ number: 2 });
    expect(await getLatestState(diagramId)).toEqual({ number: 2, state: { format: "mermaid", text: sample("shop-er").text } });
    expect((await listVersions(diagramId))[0]).toMatchObject({ number: 2, source: "import", summary: `샘플: ${sample("shop-er").title}` });
  });

  test("다른 종류 샘플·모르는 샘플은 거절한다", async () => {
    const { userId, diagramId } = await makeText("er");
    await expect(importTextSample(userId, diagramId, "shop-class")).rejects.toThrow(SAMPLE_KIND_MESSAGE);
    await expect(importTextSample(userId, diagramId, "nope")).rejects.toThrow(SAMPLE_KIND_MESSAGE);
    expect((await listVersions(diagramId)).length).toBe(1);
  });

  test("구성도 다이어그램은 거절한다", async () => {
    const { userId, diagramId } = await makeOwnedDiagram();
    await expect(importTextSample(userId, diagramId, "shop-er")).rejects.toThrow(TEXT_ONLY_MESSAGE);
  });

  test("학습 중이면 거절한다", async () => {
    const { userId } = await makeOwnedDiagram();
    const { diagramId } = await startGuideStage(userId, "shop", "er");
    await expect(importTextSample(userId, diagramId, "shop-er")).rejects.toThrow(LEARNING_LOCKED_MESSAGE);
    expect((await listVersions(diagramId)).length).toBe(1);
  });

  test("대화 차례가 잠금을 쥐고 있으면 BUSY_MESSAGE 로 넣지 않는다", async () => {
    const { userId, diagramId } = await makeText("class");
    const hold = await holdDiagramLock(diagramId);
    try {
      await expect(importTextSample(userId, diagramId, "shop-class")).rejects.toThrow(BUSY_MESSAGE);
    } finally {
      await hold.release();
    }
    expect((await listVersions(diagramId)).length).toBe(1);
  }, 30_000);
});
