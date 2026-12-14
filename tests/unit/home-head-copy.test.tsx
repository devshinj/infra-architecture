import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/server/projects", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/server/projects")>()),
  lastActiveDiagram: vi.fn(),
  listProjects: vi.fn(),
}));
vi.mock("@/server/flows", () => ({ getDiagramHead: vi.fn() }));
vi.mock("@/ui/Shell", () => ({ CreateButton: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button> }));

import Home from "@/app/(app)/page";
import { GET as headGet } from "@/app/api/diagrams/[id]/head/route";
import { auth } from "@/auth";
import { getDiagramHead } from "@/server/flows";
import { lastActiveDiagram, listProjects } from "@/server/projects";

const authMock = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

test("홈: 다이어그램 없는 프로젝트는 「다이어그램」 으로 부르고(종류 고르기를 연다), 프로젝트 만들기 설명은 그대로", async () => {
  authMock.mockResolvedValue({ user: { id: "u" } });
  vi.mocked(lastActiveDiagram).mockResolvedValue(null);
  vi.mocked(listProjects).mockResolvedValue([{ id: "p1", name: "쇼핑몰" }] as Awaited<ReturnType<typeof listProjects>>);
  render(await Home());
  expect(screen.getByRole("heading", { level: 1, name: "다이어그램이 없어요" })).toBeInTheDocument();
  expect(screen.getByText("다이어그램은 프로젝트 안에 그리는 한 장의 그림이에요. 운영·개발처럼 나눠 여러 장 둘 수 있어요.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "‘쇼핑몰’에 다이어그램 만들기" })).toBeInTheDocument();
  cleanup();

  vi.mocked(listProjects).mockResolvedValue([]);
  render(await Home());
  expect(screen.getByText("만들면 빈 구성도가 하나 함께 생기고, 대화로 설명하거나 샘플을 불러와 그릴 수 있어요.")).toBeInTheDocument();
});

test("head 경로의 알 수 없는 오류 문구는 「다이어그램」", async () => {
  authMock.mockResolvedValue({ user: { id: "u" } });
  vi.mocked(getDiagramHead).mockRejectedValue(new Error("db down"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  const res = await headGet(new Request("http://localhost/api/diagrams/x/head"), { params: Promise.resolve({ id: "x" }) });
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "다이어그램 상태를 확인하지 못했어요. 다시 시도해 주세요." });
});
