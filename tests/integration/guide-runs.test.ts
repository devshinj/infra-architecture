import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { sql } from "drizzle-orm";

import { diagrams } from "@/db/schema";
import type { Guide } from "@/domain/guides/types";
import {
  assertNotLearning,
  createGuideRun,
  getGuideRun,
  getLiveGuideRun,
  isLearning,
  listGuideRuns,
  saveGuideRun,
} from "@/server/guide/runs";
import { ValidationError } from "@/server/projects";

import { makeOwnedDiagram } from "./helpers";

describe("guide_runs", () => {
  test("create then get round-trips", async () => {
    const { diagramId } = await makeOwnedDiagram();
    expect(await getGuideRun(diagramId)).toBeNull();
    const created = await createGuideRun({ diagramId, guideId: "shop", env: "onprem" });
    expect(created).toEqual({ diagramId, guideId: "shop", env: "onprem", stage: "infra", step: 0, stepVersions: [], envVersion: null, marks: [], status: "active" });
    await saveGuideRun({ ...created, step: 2, stepVersions: [3, 4], envVersion: 4 });
    expect(await getGuideRun(diagramId)).toEqual({ ...created, step: 2, stepVersions: [3, 4], envVersion: 4 });
  });

  test("deleting the diagram deletes the run", async () => {
    const { diagramId } = await makeOwnedDiagram();
    await createGuideRun({ diagramId, guideId: "shop", env: null });
    await db.delete(diagrams).where(eq(diagrams.id, diagramId));
    expect(await getGuideRun(diagramId)).toBeNull();
  });

  test("assertNotLearning throws only while active", async () => {
    const { diagramId } = await makeOwnedDiagram();
    await expect(assertNotLearning(diagramId)).resolves.toBeUndefined();
    const run = await createGuideRun({ diagramId, guideId: "shop", env: "cloud" });
    expect(await isLearning(diagramId)).toBe(true);
    await expect(assertNotLearning(diagramId)).rejects.toBeInstanceOf(ValidationError);
    await saveGuideRun({ ...run, status: "done" });
    expect(await isLearning(diagramId)).toBe(false);
    await expect(assertNotLearning(diagramId)).resolves.toBeUndefined();
    await saveGuideRun({ ...run, status: "quit" });
    await expect(assertNotLearning(diagramId)).resolves.toBeUndefined();
  });

  test("getLiveGuideRun quits a run whose guide is gone", async () => {
    const { diagramId } = await makeOwnedDiagram();
    await createGuideRun({ diagramId, guideId: "nope", env: null });
    const live = await getLiveGuideRun(diagramId);
    expect(live?.status).toBe("quit");
    expect((await getGuideRun(diagramId))?.status).toBe("quit");
  });

  test("getLiveGuideRun quits a run whose step is out of range", async () => {
    const { diagramId } = await makeOwnedDiagram();
    const run = await createGuideRun({ diagramId, guideId: "shop", env: "onprem" });
    expect((await getLiveGuideRun(diagramId))?.status).toBe("active");
    await saveGuideRun({ ...run, step: 99 });
    expect((await getLiveGuideRun(diagramId))?.status).toBe("quit");
    const other = (await makeOwnedDiagram()).diagramId;
    const noEnv = await createGuideRun({ diagramId: other, guideId: "shop", env: null });
    await saveGuideRun({ ...noEnv, step: 1 });
    expect((await getLiveGuideRun(other))?.status).toBe("quit");
    expect(await getLiveGuideRun((await makeOwnedDiagram()).diagramId)).toBeNull();
  });

  test("listGuideRuns returns only the owner's runs", async () => {
    const a = await makeOwnedDiagram();
    const b = await makeOwnedDiagram();
    await createGuideRun({ diagramId: a.diagramId, guideId: "shop", env: "cloud" });
    await createGuideRun({ diagramId: b.diagramId, guideId: "shop", env: "cloud" });
    const list = await listGuideRuns(a.userId);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ diagramId: a.diagramId, diagramName: "d", guideId: "shop", stage: "infra", kind: "infra" });
    expect(list[0].updatedAt).toBeInstanceOf(Date);
    expect(typeof list[0].projectId).toBe("string");
  });

  test("stage 를 주지 않고 만든 진행 상태는 infra 로 읽힌다", async () => {
    const { diagramId } = await makeOwnedDiagram();
    await createGuideRun({ diagramId, guideId: "shop", env: "cloud" });
    expect((await getGuideRun(diagramId))?.stage).toBe("infra");
  });

  test("옛 행: stage 없이 넣은 행도 infra 로 읽히고 quit 로 바뀌지 않는다", async () => {
    const { diagramId } = await makeOwnedDiagram();
    await db.execute(
      sql`insert into guide_runs (diagram_id, guide_id, env, step, step_versions, env_version, marks, status)
          values (${diagramId}, 'shop', 'cloud', 3, '[1,2,3]'::jsonb, 1, '[{"version":2,"env":"cloud","envVersion":1,"stepVersions":[2]}]'::jsonb, 'active')`,
    );
    expect((await getGuideRun(diagramId))?.stage).toBe("infra");
    expect((await getLiveGuideRun(diagramId))?.status).toBe("active");
  });

  test("글 단계: env 가 null 이어도 범위 안이면 active, 걸음 수 이상이면 quit", async () => {
    const step = { id: "a", goal: "g", example: "e", keywords: [["x"]], miss: "m", text: "t", say: "s" };
    const fake: Guide = {
      id: "fake", title: "t", intro: "", learns: [], envIntro: "", variants: {},
      textStages: { sequence: { intro: "i", outro: "o", steps: [step, step, step] } },
    };
    const lookup = (id: string) => (id === "fake" ? fake : undefined);
    const { diagramId } = await makeOwnedDiagram();
    const run = await createGuideRun({ diagramId, guideId: "fake", env: null, stage: "sequence" });
    expect(run.stage).toBe("sequence");
    await saveGuideRun({ ...run, step: 2 });
    expect((await getGuideRun(diagramId))?.stage).toBe("sequence");
    expect((await getLiveGuideRun(diagramId, undefined, lookup))?.status).toBe("active");
    await saveGuideRun({ ...run, step: 3 });
    expect((await getLiveGuideRun(diagramId, undefined, lookup))?.status).toBe("quit");
    // 그 단계 대본이 없어도 quit.
    const other = await makeOwnedDiagram();
    await createGuideRun({ diagramId: other.diagramId, guideId: "fake", env: null, stage: "er" });
    expect((await getLiveGuideRun(other.diagramId, undefined, lookup))?.status).toBe("quit");
  });
});
