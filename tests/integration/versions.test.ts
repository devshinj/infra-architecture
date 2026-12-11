import { describe, expect, test } from "vitest";

import {
  createVersion,
  getLatestState,
  getLatestText,
  getVersion,
  listVersions,
  restoreVersion,
  restoreVersionLocked,
  restoreVersionWithMessage,
} from "@/server/versions";

import { fx } from "../fixtures/spike";
import { makeDiagram } from "./helpers";

const s1 = fx("s1");
const s2 = fx("s2");

describe("diagram versions", () => {
  test("versions number sequentially and restore is non-destructive", async () => {
    const d = await makeDiagram();
    await createVersion(d, s1, { source: "import" });
    await createVersion(d, s2, { source: "ai" });
    const r = await restoreVersion(d, 1);
    expect(r.number).toBe(3);
    const list = await listVersions(d);
    expect(list.map((v) => v.number)).toEqual([3, 2, 1]);
    expect(list[0]).toMatchObject({ source: "restore", restoredFrom: 1 });
    expect(await getVersion(d, 3)).toEqual(s1);
    expect(await getVersion(d, 2)).toEqual(s2);
    expect(await getVersion(d, 9)).toBeNull();
    expect(await getLatestState(d)).toEqual({ number: 3, state: s1 });
  });

  test("concurrent createVersion gets distinct numbers", async () => {
    const d = await makeDiagram();
    const rs = await Promise.all(
      Array.from({ length: 5 }, () => createVersion(d, s1, { source: "ai" })),
    );
    expect(rs.map((r) => r.number).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  test("aborted status is stored", async () => {
    const d = await makeDiagram();
    await createVersion(d, s1, { source: "ai", status: "aborted" });
    expect((await listVersions(d))[0].status).toBe("aborted");
  });

  test("latest state is null for an empty diagram", async () => {
    expect(await getLatestState(await makeDiagram())).toBeNull();
  });
  describe("글 버전 되돌리기", () => {
    const v2Text = "erDiagram\n  A ||--o{ B : has";
    const v3Text = "erDiagram\n  C ||--o{ D : has";
    const text = (t: string) => ({ format: "mermaid" as const, text: t });

    test("describeChange 를 켜도 던지지 않고 글로 되돌린다", async () => {
      const d = await makeDiagram();
      await createVersion(d, text("erDiagram"), { source: "form" });
      await createVersion(d, text(v2Text), { source: "form" });
      await createVersion(d, text(v3Text), { source: "form" });
      const r = await restoreVersionLocked(d, 2, { describeChange: {} });
      expect(r.ok && r.number).toBe(4);
      expect((await getLatestText(d))?.text).toBe(v2Text);
      if (r.ok) expect(r.text).toBe("v2로 되돌림 (새 버전 v4)");
    });

    test("되돌릴 버전과 최신 버전의 모양이 달라도 던지지 않는다", async () => {
      const d = await makeDiagram();
      await createVersion(d, s1, { source: "import" });
      await createVersion(d, text(v2Text), { source: "form" });
      const r = await restoreVersionWithMessage(d, 1, { describeChange: {} });
      expect(r.number).toBe(3);
      expect(r.text.split("\n")).toHaveLength(1);
      const r2 = await restoreVersionWithMessage(d, 2, { describeChange: {} });
      expect(r2.text.split("\n")).toHaveLength(1);
    });
  });
});
