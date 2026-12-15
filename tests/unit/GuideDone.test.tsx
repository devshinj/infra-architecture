import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
vi.mock("@/app/(app)/actions", () => ({ startGuideStageAction: vi.fn() }));

import { startGuideStageAction } from "@/app/(app)/actions";
import type { CourseRow } from "@/domain/guides/course";
import { GuideDone } from "@/ui/guide/GuideDone";

afterEach(cleanup);

const row = (stage: CourseRow["stage"], title: string, kind: CourseRow["kind"]): CourseRow => ({ stage, title, kind, status: "todo", progress: "시작 전", diagramId: null, href: null });
const COURSE: CourseRow[] = [row("flow", "업무 흐름", "flowchart"), row("infra", "시스템 구성", "infra"), row("sequence", "주고받는 순서", "sequence"), row("state", "상태 변화", "state"), row("er", "저장할 데이터", "er")];

test("다음 단계가 있으면 「다음 단계: ④ 상태 변화」 단추를 보인다", () => {
  render(<GuideDone env={null} guideId="shop" stage="sequence" course={COURSE} />);
  expect(screen.getByRole("button", { name: "다음 단계: ④ 상태 변화" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "학습 모드로" })).not.toBeInTheDocument();
});

test("마지막 단계면 「학습 모드로」 링크", () => {
  render(<GuideDone env={null} guideId="shop" stage="er" course={COURSE} />);
  expect(screen.getByRole("link", { name: "학습 모드로" })).toHaveAttribute("href", "/learn");
});

test("course 정보가 전혀 없으면(단계 하나뿐인 주제) 다음 단계 영역을 그리지 않는다", () => {
  render(<GuideDone env={null} />);
  expect(screen.queryByRole("link", { name: "학습 모드로" })).not.toBeInTheDocument();
});

test("다음 단계 단추는 그 단계를 시작하고 이동한다", async () => {
  vi.mocked(startGuideStageAction).mockResolvedValue({ ok: true, projectId: "p2", diagramId: "d2" });
  render(<GuideDone env={null} guideId="shop" stage="sequence" course={COURSE} />);
  await userEvent.click(screen.getByRole("button", { name: "다음 단계: ④ 상태 변화" }));
  expect(startGuideStageAction).toHaveBeenCalledWith("shop", "state");
  await vi.waitFor(() => expect(nav.push).toHaveBeenCalledWith("/p/p2/d/d2"));
});

test("onRestart 가 있으면 「처음부터 다시」를 누르면 부르고 오류를 보인다", async () => {
  const onRestart = vi.fn(async () => "지금은 다시 시작할 수 없어요.");
  render(<GuideDone env={null} guideId="shop" stage="er" course={COURSE} onRestart={onRestart} />);
  await userEvent.click(screen.getByRole("button", { name: "처음부터 다시" }));
  expect(onRestart).toHaveBeenCalledTimes(1);
  expect(await screen.findByRole("alert")).toHaveTextContent("지금은 다시 시작할 수 없어요.");
});

test("onRestart 가 없으면 「처음부터 다시」가 없다", () => {
  render(<GuideDone env={null} guideId="shop" stage="er" course={COURSE} />);
  expect(screen.queryByRole("button", { name: "처음부터 다시" })).not.toBeInTheDocument();
});

test("「처음부터 다시」가 성공하면 다시 누를 수 없다", async () => {
  const onRestart = vi.fn<() => Promise<string | void>>().mockResolvedValueOnce(undefined);
  render(<GuideDone env={null} guideId="shop" stage="er" course={COURSE} onRestart={onRestart} />);
  await userEvent.click(screen.getByRole("button", { name: "처음부터 다시" }));
  expect(onRestart).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "다시 시작하는 중…" })).toBeDisabled();
});

test("「처음부터 다시」가 실패하면 단추가 풀리고 오류 글을 보인다", async () => {
  const onRestart = vi.fn<() => Promise<string | void>>().mockResolvedValueOnce("지금은 다시 시작할 수 없어요.");
  render(<GuideDone env={null} guideId="shop" stage="er" course={COURSE} onRestart={onRestart} />);
  await userEvent.click(screen.getByRole("button", { name: "처음부터 다시" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("지금은 다시 시작할 수 없어요.");
  expect(screen.getByRole("button", { name: "처음부터 다시" })).toBeEnabled();
});

test("「처음부터 다시」가 실패하면 단추가 풀리고 오류 글을 보인다", async () => {
  const onRestart = vi.fn<() => Promise<string | void>>().mockResolvedValueOnce("지금은 다시 시작할 수 없어요.");
  render(<GuideDone env={null} guideId="shop" stage="er" course={COURSE} onRestart={onRestart} />);
  await userEvent.click(screen.getByRole("button", { name: "처음부터 다시" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("지금은 다시 시작할 수 없어요.");
  expect(screen.getByRole("button", { name: "처음부터 다시" })).toBeEnabled();
});
