import { randomUUID } from "node:crypto";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, test } from "vitest";

import { DELETE, GET, POST } from "@/app/api/mcp/route";
import { db } from "@/db/client";
import { diagramVersions, users } from "@/db/schema";
import { rulesText } from "@/server/mermaid/rules";
import { startGuideStage } from "@/server/guide/start";
import { createMcpKey } from "@/server/mcpKeys";
import { LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";

const URL_MCP = "http://localhost/api/mcp";

async function makeUserKey(): Promise<{ userId: string; key: string }> {
  const tag = randomUUID().slice(0, 8);
  const [user] = await db
    .insert(users)
    .values({ username: `k-${tag}`, email: `${tag}@example.com`, passwordHash: "x" })
    .returning({ id: users.id });
  const { key } = await createMcpKey(user.id, "테스트");
  return { userId: user.id, key };
}

const routeFetch = async (url: string | URL, init?: RequestInit): Promise<Response> => {
  const req = new Request(url, init);
  if (req.method === "GET") return GET();
  if (req.method === "DELETE") return DELETE();
  return POST(req);
};

const clients: Client[] = [];
afterEach(async () => {
  await Promise.all(clients.splice(0).map((c) => c.close()));
});

async function connect(key: string): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(new URL(URL_MCP), { fetch: routeFetch, requestInit: { headers: { Authorization: `Bearer ${key}` } } });
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(transport);
  clients.push(client);
  return client;
}

const call = async (c: Client, name: string, args: Record<string, unknown> = {}) => (await c.callTool({ name, arguments: args })) as CallToolResult;
const textOf = (r: CallToolResult) => (r.content[0] as { type: "text"; text: string }).text;
const dataOf = <T>(r: CallToolResult): T => JSON.parse(textOf(r).slice(textOf(r).indexOf("\n") + 1)) as T;
const versionCount = async (d: string) => (await db.select().from(diagramVersions).where(eq(diagramVersions.diagramId, d))).length;

const ER = "erDiagram\n  ORDER ||--o{ ITEM : has";

async function setup() {
  const { key } = await makeUserKey();
  const client = await connect(key);
  const { projectId, diagramId: infraId } = dataOf<{ projectId: string; diagramId: string }>(await call(client, "create_project", { name: "P" }));
  const created = await call(client, "create_diagram", { project_id: projectId, name: "주문 ER", kind: "er" });
  const { diagramId: erId } = dataOf<{ diagramId: string }>(created);
  return { client, projectId, infraId, erId };
}

describe("MCP 다이어그램 종류", () => {
  test("목록에 kind 가 실리고 create_diagram 은 kind 를 받는다(비우면 infra)", async () => {
    const { client, projectId, infraId, erId } = await setup();
    const listed = dataOf<{ id: string; diagrams: { id: string; kind: string }[] }[]>(await call(client, "list_projects"));
    const diagrams = listed.find((p) => p.id === projectId)!.diagrams;
    expect(diagrams.find((d) => d.id === infraId)?.kind).toBe("infra");
    expect(diagrams.find((d) => d.id === erId)?.kind).toBe("er");
    const byProject = dataOf<{ id: string; kind: string }[]>(await call(client, "list_diagrams", { project_id: projectId }));
    expect(byProject.map((d) => d.kind).sort()).toEqual(["er", "infra"]);
    const bad = await call(client, "create_diagram", { project_id: projectId, name: "x", kind: "nope" });
    expect(bad.isError).toBe(true);
  });

  test("get_diagram: 글 다이어그램은 { kind, name, version, text, url }", async () => {
    const { client, projectId, erId } = await setup();
    const r = dataOf<Record<string, unknown>>(await call(client, "get_diagram", { diagram_id: erId }));
    expect(r).toEqual({ kind: "er", name: "주문 ER", version: 1, text: "", url: expect.stringContaining(`/p/${projectId}/d/${erId}`) });
  });

  test("set_diagram_text: 통과하면 새 버전(출처 mcp)이고 get_diagram 에 반영된다", async () => {
    const { client, erId } = await setup();
    const r = await call(client, "set_diagram_text", { diagram_id: erId, text: ER, expected_version: 1 });
    expect(r.isError).toBeFalsy();
    expect(dataOf<{ version: number }>(r).version).toBe(2);
    expect(dataOf<{ version: number; text: string }>(await call(client, "get_diagram", { diagram_id: erId }))).toMatchObject({ version: 2, text: ER });
    expect(dataOf<{ number: number; source: string; via: string | null }[]>(await call(client, "list_versions", { diagram_id: erId }))[0]).toMatchObject({
      number: 2,
      source: "mcp",
      via: "mcp",
    });
    // 같은 글이면 새 버전을 만들지 않는다
    const same = await call(client, "set_diagram_text", { diagram_id: erId, text: ER });
    expect(same.isError).toBeFalsy();
    expect(await versionCount(erId)).toBe(2);
  });

  test("set_diagram_text: 학습 중인 글 다이어그램은 학습 잠금 문구로 거절한다", async () => {
    const { userId, key } = await makeUserKey();
    const client = await connect(key);
    const { diagramId } = await startGuideStage(userId, "shop", "sequence");
    const r = await call(client, "set_diagram_text", { diagram_id: diagramId, text: "sequenceDiagram\n  A->>B: hi" });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain(LEARNING_LOCKED_MESSAGE);
    expect(await versionCount(diagramId)).toBe(1);
  });

  test("set_diagram_text: 문법 오류는 줄 번호와 함께 거절하고 버전을 만들지 않는다", async () => {
    const { client, erId } = await setup();
    const r = await call(client, "set_diagram_text", { diagram_id: erId, text: "erDiagram\n  ORDER ||--o{ ITEM : has\n  @@@" });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/\d+번째 줄에서 문법이 맞지 않아요\./);
    expect(await versionCount(erId)).toBe(1);
  });

  test("set_diagram_text: 옛 번호는 stale 문구, 인프라 대상은 구성도 안내", async () => {
    const { client, erId, infraId } = await setup();
    await call(client, "set_diagram_text", { diagram_id: erId, text: ER });
    const stale = await call(client, "set_diagram_text", { diagram_id: erId, text: "erDiagram\n  A ||--o{ B : x", expected_version: 1 });
    expect(stale.isError).toBe(true);
    expect(textOf(stale)).toBe("다이어그램이 바뀌었어요(지금 버전 2). get_diagram 으로 다시 읽어 주세요.");
    expect(await versionCount(erId)).toBe(2);
    const infra = await call(client, "set_diagram_text", { diagram_id: infraId, text: ER });
    expect(infra.isError).toBe(true);
    expect(textOf(infra)).toBe("이 다이어그램은 구성도예요. apply_commands 로 고치세요.");
    expect(await versionCount(infraId)).toBe(1);
  });

  test("set_diagram_text: 길이는 스키마에서 막고, 줄바꿈이 CRLF 인 글은 정리 뒤 길이로 판단한다", async () => {
    const { client, erId } = await setup();
    const over = await call(client, "set_diagram_text", { diagram_id: erId, text: "a".repeat(40_001) }).catch((e: unknown) => e);
    expect(over instanceof Error || (over as CallToolResult).isError).toBeTruthy();
    // 정리하면 20,000자를 넘는 글은 서버 검사가 거절한다
    const long = await call(client, "set_diagram_text", { diagram_id: erId, text: `erDiagram\n${"a".repeat(20_000)}` });
    expect(long.isError).toBe(true);
    expect(textOf(long)).toContain("20,000");
    // CRLF 로 20,000자를 넘어도 정리 뒤에 넘지 않으면 스키마를 지난다
    const rows = Array.from({ length: 1150 }, () => "  A ||--o{ B : r");
    const crlf = ["erDiagram", ...rows].join("\r\n");
    expect(crlf.length).toBeGreaterThan(20_000);
    const r = await call(client, "set_diagram_text", { diagram_id: erId, text: crlf });
    expect(r.isError).toBeFalsy();
  });

  test("apply_commands: 글 다이어그램에는 아무것도 저장하지 않고 안내한다", async () => {
    const { client, erId } = await setup();
    const r = await call(client, "apply_commands", {
      diagram_id: erId,
      base_version: 1,
      commands: [{ op: "add_node", id: "web-1", kind: "web_server", label: "WEB", parent: null }],
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toBe("이 다이어그램은 set_diagram_text 로 고치세요.");
    expect(await versionCount(erId)).toBe(1);
  });

  test("restore_version: 글 다이어그램도 되돌린다", async () => {
    const { client, erId } = await setup();
    await call(client, "set_diagram_text", { diagram_id: erId, text: ER });
    const r = await call(client, "restore_version", { diagram_id: erId, base_version: 2, number: 1 });
    expect(r.isError, textOf(r)).toBeFalsy();
    expect(dataOf<{ version: number; text: string }>(await call(client, "get_diagram", { diagram_id: erId }))).toMatchObject({ version: 3, text: "" });
    const stale = await call(client, "restore_version", { diagram_id: erId, base_version: 2, number: 1 });
    expect(stale.isError).toBe(true);
    expect(textOf(stale)).toBe("다이어그램이 바뀌었어요(지금 버전 3). get_diagram 으로 다시 읽어 주세요.");
  });

  test("get_guide: kind 를 주면 그 종류 규칙만, 망 지식 절은 없다. 안 주면 끝에 안내 한 줄", async () => {
    const { client } = await setup();
    const seq = textOf(await call(client, "get_guide", { kind: "sequence" }));
    expect(seq).toContain(rulesText("sequence"));
    expect(seq).toContain("set_diagram_text");
    expect(seq).not.toContain("## 망 지식");
    const full = textOf(await call(client, "get_guide"));
    expect(full.length).toBeLessThanOrEqual(24000);
    expect(full.endsWith("시퀀스·플로우·클래스·상태·ER 은 get_guide 에 kind 를 넣어 다시 부르세요.")).toBe(true);
  });

  test("호출 횟수 제한은 새 도구도 같은 계정 표로 센다", async () => {
    const { MCP_RATE, takeMcpRequest } = await import("@/server/mcp/rate");
    const { userId, key } = await makeUserKey();
    const client = await connect(key);
    const t = Date.now();
    for (let i = 0; i < MCP_RATE.max - 1; i++) takeMcpRequest(userId, t);
    // connect 가 이미 몇 번 셌으니 한도를 넘을 때까지 새 도구를 부른다
    let blocked = false;
    for (let i = 0; i < 5 && !blocked; i++) {
      try {
        await call(client, "set_diagram_text", { diagram_id: randomUUID(), text: "" });
      } catch {
        blocked = true;
      }
    }
    expect(blocked).toBe(true);
  });
});
