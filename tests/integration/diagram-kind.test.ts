import { eq } from "drizzle-orm";
import { describe, expect, test } from "vitest";

import { db } from "@/db/client";
import { diagrams } from "@/db/schema";
import { createDiagram, createProject } from "@/server/projects";
import {
  createVersion,
  getInfraVersion,
  getLatestInfraState,
  getLatestState,
  getLatestText,
  getVersion,
} from "@/server/versions";

import { makeOwnedDiagram } from "./helpers";

async function makeInfraDiagram() {
  const { userId, diagramId } = await makeOwnedDiagram();
  return { userId, diagramId };
}

describe("다이어그램 종류 칸과 버전 상태", () => {
  test("기존 방식으로 만든 다이어그램은 kind 가 infra 이고 인프라 상태로 읽힌다", async () => {
    const { userId } = await makeInfraDiagram();
    const p = await createProject(userId, "kind-p");
    const d = await createDiagram(userId, p.id, "기존");
    const [row] = await db.select({ kind: diagrams.kind }).from(diagrams).where(eq(diagrams.id, d.id));
    expect(row.kind).toBe("infra");
    expect((await getLatestInfraState(d.id))?.number).toBe(1);
    expect(await getInfraVersion(d.id, 1)).not.toBeNull();
    await expect(getLatestText(d.id)).rejects.toThrow();
  });

  test("글 상태 버전을 넣고 읽는다", async () => {
    const { userId } = await makeInfraDiagram();
    const p = await createProject(userId, "kind-p2");
    const d = await createDiagram(userId, p.id, "글");
    await createVersion(d.id, { format: "mermaid", text: "erDiagram" }, { source: "form" });
    expect((await getLatestState(d.id))?.state).toEqual({ format: "mermaid", text: "erDiagram" });
    expect(await getVersion(d.id, 2)).toEqual({ format: "mermaid", text: "erDiagram" });
    expect(await getLatestText(d.id)).toEqual({ number: 2, text: "erDiagram" });
    await expect(getLatestInfraState(d.id)).rejects.toThrow();
    await expect(getInfraVersion(d.id, 2)).rejects.toThrow();
  });

  test("버전이 없으면 null 이다", async () => {
    const { diagramId } = await makeInfraDiagram();
    expect(await getLatestText(diagramId)).toBeNull();
    expect(await getLatestInfraState(diagramId)).toBeNull();
    expect(await getInfraVersion(diagramId, 9)).toBeNull();
  });
});
