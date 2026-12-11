import { describe, expect, test } from "vitest";

import type { NetRule, NetType, NetworkKnowledge } from "@/domain/network";
import { NETWORK_TYPE_SEED } from "@/domain/network-seed";
import { buildGuide } from "@/server/mcp/read";

import { KNOWLEDGE } from "../fixtures/network";

describe("buildGuide", () => {
  const guide = buildGuide(KNOWLEDGE);

  test("seed 지식으로 24000자 이하", () => {
    expect(guide.length).toBeLessThanOrEqual(24000);
  });

  test("요청 범위를 넘지 않게 하는 문구가 들어 있다", () => {
    expect(guide).toContain("소프트웨어(sw)·버전·포트·OS");
    expect(guide).toContain("요청한 것만 바꿔요");
    expect(guide).toContain("attrs.sw 에 써요");
    expect(guide).toContain("추가해 달라는 요청이에요");
    expect(guide).toContain("경고를 없애려고 구성을 바꾸지 않아요");
  });

  test("사용법 문구가 들어 있다", () => {
    expect(guide).toContain("get_diagram 으로 다시 읽");
    expect(guide).toContain("모르는 값은 비워");
    expect(guide).toContain("흐름은 버전과 따로");
    expect(guide).toContain("흐름만 바꿀 때는 base_version 검사를 받지 않아요");
    expect(guide).toContain("흐름을 고치기 전에 get_diagram 으로 최신 흐름");
    expect(guide).toContain("base_version");
    expect(guide).toContain("diagram_name");
    expect(guide).toContain("lookup_terms");
    expect(guide).toContain("dry_run");
    expect(guide).toContain("배열의 원소");
  });

  test("그리기 전에 물을 것·첫 그리기 흐름·가정 key 안내가 있다", () => {
    expect(guide).toContain("## 그리기 전에 물을 것");
    expect(guide).toContain("가정 key=video_site");
    expect(guide).toContain("흐름 3~5개");
    expect(guide).toContain("no_link:");
    expect(guide).toContain("key(call_mode·llm_serving·video_site·iot_link·net_separation)");
  });

  test("Qwen 전용 문구는 없다", () => {
    expect(guide).not.toContain('"op":"say"');
    expect(guide).not.toContain("JSON Lines");
    expect(guide).not.toContain("warn 과 report_missing");
    expect(guide).not.toContain("이어 쓰기");
    expect(guide).not.toContain("이어서 쓴");
  });

  test("Qwen 이름으로 된 규칙 용어를 MCP 말로 풀이한다", () => {
    for (const term of ["(확정)", "채워야 할 정보", '"흐름:"', "망 짝 규칙", "<KIND>", "영문-소문자-id", "typeSource", "missing", "flows"]) {
      expect(guide).toContain(term);
    }
  });

  test("명령 예와 규칙, 망 지식을 담는다", () => {
    expect(guide).toContain('"op":"add_node"');
    expect(guide).toContain("KIND 허용값");
    expect(guide).toContain("망 종류:");
    expect(guide).toContain("admin-net");
  });

  test("seed 지식은 줄이지 않는다(다른 이름이 있고 줄임 안내가 없다)", () => {
    expect(guide).toContain("정부 업무망");
    expect(guide).not.toContain("길어서 줄였어요");
  });

  test("아주 큰 지식도 2만4천 자 이하, 기본 등급 규칙과 줄임 안내는 남는다", () => {
    const types: Record<string, NetType> = {};
    for (let i = 0; i < 500; i++) {
      const key = `big-net-${String(i).padStart(3, "0")}`;
      types[key] = { key, name: `아주 긴 이름의 망 ${i} `.repeat(3), aliases: Array.from({ length: 5 }, (_, j) => `긴 다른 이름 ${i}-${j}`), description: "d", grade: "boundary", separated: false };
    }
    const keys = Object.keys(types);
    const rules: NetRule[] = keys.slice(1).map((b, i) => ({ a: keys[0]!, b, method: "firewall", note: `긴 근거 ${i} `.repeat(10) }));
    for (let i = 0; i < 500 - rules.length; i++) rules.push({ a: keys[1]!, b: keys[2 + (i % 100)]!, method: "none" });
    const text = buildGuide({ types, rules });
    expect(text.length).toBeLessThanOrEqual(24000);
    expect(text).toContain("등급 규칙(기관 규칙·기본 짝 규칙이 없을 때):");
    expect(text).toContain("길어서 줄였어요");
    expect(text).toContain("get_diagram 의 zones");
    expect(text).toContain("망 종류 500개");
  });

  test("종류 30개·기관 규칙 30개를 더해도 24000자 이하", () => {
    const types: Record<string, NetType> = { ...KNOWLEDGE.types };
    for (let i = 0; i < 30; i++) {
      const key = `extra-net-${i}`;
      types[key] = { key, name: `추가 망 ${i}`, aliases: [`별칭 ${i}`, `다른 이름 ${i}`], description: "x".repeat(200), grade: "internal", separated: false };
    }
    const rules: NetRule[] = [];
    for (let i = 0; i < 30; i++) {
      const [a, b] = [`extra-net-${i}`, NETWORK_TYPE_SEED[i % NETWORK_TYPE_SEED.length]!.key].sort() as [string, string];
      rules.push({ a, b, method: "network_link", note: `기관 근거 ${i} `.repeat(3) });
    }
    const big: NetworkKnowledge = { types, rules };
    const text = buildGuide(big);
    expect(text).toContain("extra-net-29");
    expect(text.length).toBeLessThanOrEqual(24000);
  });
});

describe("buildGuide 종류 안내 줄", () => {
  const KIND_LINE = "시퀀스·플로우·클래스·상태·ER 은 get_guide 에 kind 를 넣어 다시 부르세요.";

  test("끝에 종류 안내 한 줄이 붙고 24000자 이하", () => {
    const guide = buildGuide(KNOWLEDGE);
    expect(guide.endsWith(KIND_LINE)).toBe(true);
    expect(guide.length).toBeLessThanOrEqual(24000);
  });

  test("망 지식이 아주 커도 안내 줄은 남고 24000자 이하", () => {
    const types: Record<string, NetType> = {};
    for (let i = 0; i < 400; i++) types[`t${i}`] = { key: `t${i}`, name: `망 ${"가".repeat(30)} ${i}`, grade: "external", separated: false, aliases: [], description: "" } as NetType;
    const guide = buildGuide({ ...KNOWLEDGE, types });
    expect(guide.endsWith(KIND_LINE)).toBe(true);
    expect(guide.length).toBeLessThanOrEqual(24000);
  });
});
