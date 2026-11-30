import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const checkProductionEnv = vi.fn();
const startBackgroundJobs = vi.fn(async () => {});

vi.mock("@/instrumentation-node", () => ({ checkProductionEnv, startBackgroundJobs }));

import { register } from "@/instrumentation";

beforeEach(() => {
  checkProductionEnv.mockClear();
  startBackgroundJobs.mockClear();
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("NEXT_PHASE", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("register", () => {
  const cases: Array<[string, Record<string, string>, boolean, boolean]> = [
    ["production", { NODE_ENV: "production" }, true, true],
    ["development", { NODE_ENV: "development" }, false, true],
    ["test", { NODE_ENV: "test" }, false, false],
    ["edge runtime", { NODE_ENV: "production", NEXT_RUNTIME: "edge" }, false, false],
    ["build phase", { NODE_ENV: "production", NEXT_PHASE: "phase-production-build" }, false, false],
  ];

  test.each(cases)("%s", async (_name, env, check, jobs) => {
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    await register();
    expect(checkProductionEnv).toHaveBeenCalledTimes(check ? 1 : 0);
    expect(startBackgroundJobs).toHaveBeenCalledTimes(jobs ? 1 : 0);
  });

  test("뒷일이 실패해도 register 는 끝나고 오류 한 줄만 남긴다", async () => {
    vi.stubEnv("NODE_ENV", "development");
    startBackgroundJobs.mockRejectedValueOnce(new Error("boom"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      await expect(register()).resolves.toBeUndefined();
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });
});
