import { describe, expect, test } from "vitest";

import { parseEnv } from "@/env";
import { llmConfig, normalizeQwenBaseUrl } from "@/server/llm/config";

describe("normalizeQwenBaseUrl", () => {
  test.each([
    ["192.168.102.107:8000/v1/chat/completions", "http://192.168.102.107:8000/v1"],
    ["https://open-llm.cudo.co.kr:8877/v1/", "https://open-llm.cudo.co.kr:8877/v1"],
    ["http://192.168.102.105:8000/v1", "http://192.168.102.105:8000/v1"],
  ])("normalizes %s", (raw, out) => expect(normalizeQwenBaseUrl(raw)).toBe(out));
});

describe("llmConfig", () => {
  const base = { DATABASE_URL: "x", AUTH_SECRET: "x" };

  test("missing key → qwen/clef null, parseEnv still passes with defaults", () => {
    const e = parseEnv(base);
    expect(e.QWEN_MODEL).toBe("qwen3.8-flash-next");
    expect(e.CLEF_API_URL).toBe("http://192.168.102.105:30000");
    expect(e.CLEF_MAX_CONCURRENCY).toBe(2);
    expect(llmConfig({})).toEqual({ qwen: null, clef: null });
  });

  test("empty strings count as absent", () => {
    expect(llmConfig({ QWEN_CODER_KEY: "", QWEN_API_URL: "" }).qwen).toBeNull();
  });

  test("GLM_KEY 만 있으면 GLM 기본 주소·모델로 만든다", () => {
    expect(llmConfig({ GLM_KEY: "g" }).qwen).toEqual({
      baseUrl: "https://open-llm.cudo.co.kr:8877",
      key: "g",
      model: "glm-5.3-flash",
    });
  });

  test("GLM_KEY 가 있으면 QWEN_* 보다 먼저 쓴다", () => {
    const c = llmConfig({
      GLM_KEY: "g",
      GLM_API_URL: "https://llm.example/v1/",
      GLM_MODEL: "glm-x",
      QWEN_CODER_KEY: "k",
      QWEN_API_URL: "10.0.0.1:8000/v1",
    });
    expect(c.qwen).toEqual({ baseUrl: "https://llm.example/v1", key: "g", model: "glm-x" });
  });

  test("GLM_KEY 가 비면 예전 QWEN_* 설정을 쓴다", () => {
    const c = llmConfig({ GLM_KEY: "", QWEN_CODER_KEY: "k", QWEN_API_URL: "10.0.0.1:8000/v1" });
    expect(c.qwen).toEqual({ baseUrl: "http://10.0.0.1:8000/v1", key: "k", model: "qwen3.8-flash-next" });
  });

  test("builds normalized config", () => {
    const c = llmConfig({
      QWEN_CODER_KEY: "k",
      QWEN_API_URL: "10.0.0.1:8000/v1/chat/completions",
      CLEF_API_KEY: "c",
      CLEF_MAX_CONCURRENCY: "3",
    });
    expect(c.qwen).toEqual({
      baseUrl: "http://10.0.0.1:8000/v1",
      key: "k",
      model: "qwen3.8-flash-next",
    });
    expect(c.clef).toEqual({
      url: "http://192.168.102.105:30000",
      key: "c",
      maxConcurrency: 3,
    });
  });
});
