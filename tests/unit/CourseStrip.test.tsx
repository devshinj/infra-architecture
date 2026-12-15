import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => nav }));
vi.mock("@/app/(app)/actions", () => ({ startGuideStageAction: vi.fn() }));

import { startGuideStageAction } from "@/app/(app)/actions";
import type { CourseRow } from "@/domain/guides/course";
import { CourseStrip } from "@/ui/guide/CourseStrip";

afterEach(cleanup);
beforeEach(() => {
  nav.push.mockReset();
  vi.mocked(startGuideStageAction).mockReset();
});

const ROWS: CourseRow[] = [
  { stage: "flow", title: "업무 흐름", kind: "flowchart", status: "done", progress: "끝", diagramId: "d1", href: "/p/p1/d/d1" },
  { stage: "infra", title: "시스템 구성", kind: "infra", status: "active", progress: "3 / 12", diagramId: "d2", href: "/p/p1/d/d2" },
  { stage: "sequence", title: "주고받는 순서", kind: "sequence", status: "todo", progress: "시작 전", diagramId: null, href: null },
  { stage: "state", title: "상태 변화", kind: "state", status: "todo", progress: "시작 전", diagramId: null, href: null },
  { stage: "er", title: "저장할 데이터", kind: "er", status: "todo", progress: "시작 전", diagramId: null, href: null },
];
const strip = (o: Partial<Parameters<typeof CourseStrip>[0]> = {}) => <CourseStrip guideId="shop" rows={ROWS} {...o} />;

test("다섯 줄이 순서 번호·제목·종류·진행으로 나온다", () => {
  render(strip());
  const items = within(screen.getByRole("list", { name: "단계 목록" })).getAllByRole("listitem");
  expect(items).toHaveLength(5);
  expect(items[0]).toHaveTextContent("① 업무 흐름");
  expect(items[0]).toHaveTextContent("플로우");
  expect(items[0]).toHaveTextContent("끝");
  expect(items[1]).toHaveTextContent("② 시스템 구성");
  expect(items[1]).toHaveTextContent("구성도");
  expect(items[1]).toHaveTextContent("3 / 12");
  expect(items[4]).toHaveTextContent("⑤ 저장할 데이터");
  expect(items[4]).toHaveTextContent("시작 전");
});

test("상태마다 단추 이름이 다르다", () => {
  render(strip());
  const items = screen.getAllByRole("listitem");
  expect(within(items[0]!).getByRole("button", { name: "다시 보기" })).toBeInTheDocument();
  expect(within(items[1]!).getByRole("button", { name: "이어 하기" })).toBeInTheDocument();
  expect(within(items[2]!).getByRole("button", { name: "시작" })).toBeInTheDocument();
});

test("지금 단계는 aria-current=step", () => {
  render(strip({ current: "infra" }));
  const items = screen.getAllByRole("listitem");
  expect(items[1]).toHaveAttribute("aria-current", "step");
  expect(items[0]).not.toHaveAttribute("aria-current");
});

test("누르면 단계 시작 action 을 부르고 그 구성도로 이동한다", async () => {
  vi.mocked(startGuideStageAction).mockResolvedValue({ ok: true, projectId: "p9", diagramId: "d9" });
  render(strip());
  await userEvent.click(within(screen.getAllByRole("listitem")[2]!).getByRole("button", { name: "시작" }));
  expect(startGuideStageAction).toHaveBeenCalledWith("shop", "sequence");
  await vi.waitFor(() => expect(nav.push).toHaveBeenCalledWith("/p/p9/d/d9"));
});

test("시작하는 동안 모든 단추가 막힌다", async () => {
  vi.mocked(startGuideStageAction).mockImplementation(() => new Promise(() => {}));
  render(strip());
  await userEvent.click(within(screen.getAllByRole("listitem")[2]!).getByRole("button", { name: "시작" }));
  for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled();
  expect(startGuideStageAction).toHaveBeenCalledTimes(1);
});

test("disabled 면 단추가 모두 막힌다", () => {
  render(strip({ disabled: true }));
  for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled();
});

test("오류 문구를 보이고 다시 누를 수 있다", async () => {
  vi.mocked(startGuideStageAction).mockResolvedValue({ ok: false, error: "지금은 시작할 수 없어요." });
  render(strip());
  await userEvent.click(within(screen.getAllByRole("listitem")[2]!).getByRole("button", { name: "시작" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("지금은 시작할 수 없어요.");
  expect(nav.push).not.toHaveBeenCalled();
  expect(within(screen.getAllByRole("listitem")[2]!).getByRole("button", { name: "시작" })).toBeEnabled();
});

test("compact 에서는 단계 이름 자체가 단추다", async () => {
  vi.mocked(startGuideStageAction).mockResolvedValue({ ok: true, projectId: "p1", diagramId: "d4" });
  render(strip({ compact: true, current: "infra" }));
  expect(screen.queryByRole("button", { name: "시작" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /④ 상태 변화/ }));
  expect(startGuideStageAction).toHaveBeenCalledWith("shop", "state");
  expect(screen.getAllByRole("listitem")[1]).toHaveAttribute("aria-current", "step");
});

test("compact 에서 지금 단계는 단추가 아니다(눌러서 줄이 잠기지 않는다)", () => {
  render(strip({ compact: true, current: "infra" }));
  expect(screen.queryByRole("button", { name: /② 시스템 구성/ })).not.toBeInTheDocument();
  expect(screen.getAllByRole("listitem")[1]).toHaveTextContent("② 시스템 구성");
  expect(screen.getByRole("button", { name: /① 업무 흐름/ })).toBeEnabled();
});

test("같은 주소로 가는 이동이 끝나면 막았던 단추가 풀린다", async () => {
  vi.mocked(startGuideStageAction).mockResolvedValue({ ok: true, projectId: "p1", diagramId: "d2" });
  // push 가 화면을 바꾸지 않아도(같은 주소) 전환은 끝난다.
  render(strip());
  const row = () => within(screen.getAllByRole("listitem")[1]!).getByRole("button", { name: "이어 하기" });
  await userEvent.click(row());
  await vi.waitFor(() => expect(nav.push).toHaveBeenCalledWith("/p/p1/d/d2"));
  await vi.waitFor(() => expect(row()).toBeEnabled());
});
