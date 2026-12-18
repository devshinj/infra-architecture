import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";

let path = "/";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useParams: () => ({}),
  usePathname: () => path,
}));
vi.mock("@/app/(app)/share-actions", () => ({ createShareLinkAction: vi.fn(), listShareLinksAction: vi.fn(async () => ({ ok: true, links: [] })), revokeShareLinkAction: vi.fn() }));
vi.mock("@/app/(app)/actions", () => ({
  createDiagramAction: vi.fn(),
  createProjectAction: vi.fn(),
  deleteDiagramAction: vi.fn(),
  deleteProjectAction: vi.fn(),
  duplicateDiagramAction: vi.fn(),
  logoutAction: vi.fn(),
  renameDiagramAction: vi.fn(),
  renameProjectAction: vi.fn(),
}));

import { ShellProvider } from "@/ui/Shell";
import { Sidebar } from "@/ui/Sidebar";

afterEach(cleanup);

test("용어 사전·망 지식은 「고급 설정」 아래에 접혀 있고, 누르면 펼쳐진다", () => {
  path = "/";
  render(<Sidebar projects={[]} userName="a" />);
  const toggle = screen.getByRole("button", { name: "고급 설정" });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("link", { name: "용어 사전" })).toBeNull();
  expect(screen.queryByRole("link", { name: "망 지식" })).toBeNull();
  // 학습 모드·MCP 연결은 그대로 바로 보인다.
  expect(screen.getByRole("link", { name: "학습 모드" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "MCP 연결" })).toBeInTheDocument();
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const group = document.getElementById(toggle.getAttribute("aria-controls")!)!;
  expect(within(group).getByRole("link", { name: "용어 사전" })).toHaveAttribute("href", "/glossary");
  expect(within(group).getByRole("link", { name: "망 지식" })).toHaveAttribute("href", "/network");
  expect(screen.getByRole("link", { name: "용어 사전" })).not.toHaveAttribute("aria-current");
  fireEvent.click(toggle);
  expect(screen.queryByRole("link", { name: "용어 사전" })).toBeNull();
});

test("용어 사전·망 지식 화면에서는 「고급 설정」이 펼쳐져 있고 그 링크가 현재 화면이다", () => {
  path = "/glossary";
  render(<Sidebar projects={[]} userName="a" />);
  expect(screen.getByRole("button", { name: "고급 설정" })).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("link", { name: "용어 사전" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "망 지식" })).not.toHaveAttribute("aria-current");
  cleanup();
  path = "/network";
  render(<Sidebar projects={[]} userName="a" />);
  expect(screen.getByRole("link", { name: "망 지식" })).toHaveAttribute("aria-current", "page");
  path = "/";
});

test("접힌 레일: 용어 사전·망 지식 아이콘은 없고 계정 창의 「고급 설정」 아래에 있다", () => {
  window.localStorage.setItem("infrasketch.sidebarCollapsed", "1");
  path = "/network";
  render(<ShellProvider><Sidebar projects={[]} userName="a" /></ShellProvider>);
  expect(screen.queryByRole("link", { name: "용어 사전" })).toBeNull();
  expect(screen.queryByRole("link", { name: "망 지식" })).toBeNull();
  const btn = screen.getByRole("button", { name: "계정" });
  fireEvent.click(btn);
  const pop = document.getElementById(btn.getAttribute("aria-controls")!)!;
  expect(within(pop).getByText("고급 설정")).toBeInTheDocument();
  expect(within(pop).getByRole("link", { name: "용어 사전" })).toHaveAttribute("href", "/glossary");
  expect(within(pop).getByRole("link", { name: "망 지식" })).toHaveAttribute("aria-current", "page");
  window.localStorage.removeItem("infrasketch.sidebarCollapsed");
  path = "/";
});

test("MCP 연결 link is current only on /mcp", () => {
  path = "/mcp";
  render(<Sidebar projects={[]} userName="a" />);
  const link = screen.getByRole("link", { name: "MCP 연결" });
  expect(link).toHaveAttribute("href", "/mcp");
  expect(link).toHaveAttribute("aria-current", "page");
  cleanup();
  path = "/";
  render(<Sidebar projects={[]} userName="a" />);
  expect(screen.getByRole("link", { name: "MCP 연결" })).not.toHaveAttribute("aria-current");
});

// ---- 접는 사이드바 (P3D Task 6) ----
const COLLAPSE_KEY = "infrasketch.sidebarCollapsed";
const shell = () => (
  <ShellProvider>
    <Sidebar projects={[{ id: "p", name: "프로젝트A", diagrams: [] }]} userName="재석" />
  </ShellProvider>
);

test("sidebar collapses to rail and is remembered", () => {
  window.localStorage.clear();
  path = "/";
  render(shell());
  expect(screen.getByText(/프로젝트A/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "프로젝트 영역 접기" }));
  expect(window.localStorage.getItem(COLLAPSE_KEY)).toBe("1");
  expect(screen.queryByText(/프로젝트A/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "프로젝트 영역 펼치기" }));
  expect(window.localStorage.getItem(COLLAPSE_KEY)).toBe("0");
  expect(screen.getByText(/프로젝트A/)).toBeInTheDocument();
  window.localStorage.clear();
});

test("collapsed state restored after mount", () => {
  window.localStorage.setItem(COLLAPSE_KEY, "1");
  // SSR 첫 렌더는 저장값을 모른다: 펼친 채로 그린다(하이드레이션 일치).
  const html = renderToString(shell());
  expect(html).toContain("프로젝트 영역 접기");
  expect(html).not.toContain("프로젝트 영역 펼치기");
  render(shell());
  expect(screen.getByRole("button", { name: "프로젝트 영역 펼치기" })).toBeInTheDocument();
  expect(screen.queryByText(/프로젝트A/)).not.toBeInTheDocument();
  window.localStorage.clear();
});

test("rail buttons have labels", () => {
  window.localStorage.setItem(COLLAPSE_KEY, "1");
  path = "/glossary";
  render(shell());
  const nav = screen.getByRole("navigation", { name: "프로젝트" });
  for (const name of ["프로젝트 영역 펼치기", "새 프로젝트", "계정"]) {
    const b = within(nav).getByRole("button", { name });
    expect(b).toHaveAttribute("aria-label", name);
    expect(b).toHaveAttribute("title", name);
  }
  // 레일의 새 프로젝트는 펼친 때와 같은 대화상자를 연다.
  fireEvent.click(within(nav).getByRole("button", { name: "새 프로젝트" }));
  expect(screen.getByRole("dialog", { name: "새 프로젝트" })).toBeInTheDocument();
  cleanup();
  // 계정 버튼은 이름과 로그아웃을 연다.
  render(shell());
  fireEvent.click(screen.getByRole("button", { name: "계정" }));
  expect(screen.getByText("재석")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "로그아웃" })).toBeInTheDocument();
  window.localStorage.clear();
  path = "/";
});

test("접힌 레일: 관리자이면 계정 창에 「관리자」 링크(/admin)가 있고, 아니면 없다", () => {
  window.localStorage.setItem(COLLAPSE_KEY, "1");
  const rail = (isAdmin: boolean) => (
    <ShellProvider>
      <Sidebar projects={[]} userName="재석" isAdmin={isAdmin} />
    </ShellProvider>
  );
  render(rail(true));
  const btn = screen.getByRole("button", { name: "계정" });
  fireEvent.click(btn);
  const pop = document.getElementById(btn.getAttribute("aria-controls")!)!;
  expect(within(pop).getByRole("link", { name: "관리자" })).toHaveAttribute("href", "/admin");
  cleanup();
  render(rail(false));
  const btn2 = screen.getByRole("button", { name: "계정" });
  fireEvent.click(btn2);
  expect(screen.queryByRole("link", { name: "관리자" })).toBeNull();
  window.localStorage.clear();
});

test("toggling keeps keyboard focus on the counterpart button, but not on restore", () => {
  window.localStorage.setItem(COLLAPSE_KEY, "1");
  render(shell());
  // 마운트 뒤 복원은 포커스를 옮기지 않는다.
  expect(document.activeElement).toBe(document.body);
  const expand = screen.getByRole("button", { name: "프로젝트 영역 펼치기" });
  expect(expand).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(expand);
  const collapse = screen.getByRole("button", { name: "프로젝트 영역 접기" });
  expect(collapse).toHaveAttribute("aria-expanded", "true");
  expect(document.activeElement).toBe(collapse);
  fireEvent.click(collapse);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "프로젝트 영역 펼치기" }));
  window.localStorage.clear();
});

test("account popover closes on Esc (focus back) and on outside click", () => {
  window.localStorage.setItem(COLLAPSE_KEY, "1");
  render(shell());
  const btn = screen.getByRole("button", { name: "계정" });
  expect(btn).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(btn);
  expect(btn).toHaveAttribute("aria-expanded", "true");
  const pop = document.getElementById(btn.getAttribute("aria-controls")!)!;
  expect(pop).toHaveTextContent("재석");
  // 계정 버튼에 포커스가 있어도 Esc 로 닫힌다.
  btn.focus();
  fireEvent.keyDown(btn, { key: "Escape" });
  expect(screen.queryByRole("button", { name: "로그아웃" })).not.toBeInTheDocument();
  expect(document.activeElement).toBe(btn);
  fireEvent.click(btn);
  fireEvent.pointerDown(screen.getByRole("button", { name: "로그아웃" }));
  expect(screen.getByRole("button", { name: "로그아웃" })).toBeInTheDocument();
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("button", { name: "로그아웃" })).not.toBeInTheDocument();
  window.localStorage.clear();
});

// ---- 제목·랜드마크 (접근성 점검) ----
test("the sidebar logo is not a heading (pages own their h1)", () => {
  path = "/";
  render(<Sidebar projects={[]} userName="a" />);
  expect(screen.getByText("InfraSketch")).toBeInTheDocument();
  expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
});

test("app layout wraps page content in a main landmark (resizer and glossary tools sit inside it)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(`${process.cwd()}/src/app/(app)/layout.tsx`, "utf8");
  expect(src).toContain("<ShellMain>{children}</ShellMain>");
  const main = readFileSync(`${process.cwd()}/src/ui/ShellMain.tsx`, "utf8");
  // 「본문으로 건너뛰기」 도착점이라 id 와 tabIndex -1 을 가진다.
  expect(main).toContain("<main id={MAIN_ID} tabIndex={-1} className={styles.main}");
});

test("프로젝트 줄의 '다이어그램 N' 은 접혀 있을 때만 보인다(보조기기에는 늘 알린다)", () => {
  path = "/";
  render(<Sidebar projects={[{ id: "p", name: "프로젝트A", diagrams: [{ id: "d1", name: "첫 구성도" }, { id: "d2", name: "둘째" }] }]} userName="a" />);
  const head = screen.getByRole("button", { name: "프로젝트A, 다이어그램 2개" });
  expect(head).toHaveAttribute("aria-expanded", "true");
  expect(within(head).queryByText("다이어그램 2")).toBeNull();
  expect(head).toHaveAccessibleName("프로젝트A, 다이어그램 2개");
  fireEvent.click(head);
  expect(head).toHaveAttribute("aria-expanded", "false");
  expect(within(head).getByText("다이어그램 2")).toBeInTheDocument();
  expect(head).toHaveAccessibleName("프로젝트A, 다이어그램 2개");
});

test("학습 모드 link goes to /learn and learning diagrams show the step badge", () => {
  window.localStorage.clear();
  path = "/learn";
  render(
    <Sidebar
      projects={[{ id: "p", name: "학습", diagrams: [{ id: "d1", name: "대형 쇼핑몰", learning: "학습 3/12" }, { id: "d2", name: "보통 구성도" }] }]}
      userName="a"
    />,
  );
  const link = screen.getByRole("link", { name: "학습 모드" });
  expect(link).toHaveAttribute("href", "/learn");
  expect(link).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("button", { name: "구성도, 대형 쇼핑몰, 학습 3/12" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "구성도, 보통 구성도" })).toBeInTheDocument();
  cleanup();
  window.localStorage.setItem("infrasketch.sidebarCollapsed", "1");
  render(<ShellProvider><Sidebar projects={[]} userName="a" /></ShellProvider>);
  const rail = screen.getByRole("link", { name: "학습 모드" });
  expect(rail).toHaveAttribute("title", "학습 모드");
  expect(rail).toHaveAttribute("href", "/learn");
  window.localStorage.removeItem("infrasketch.sidebarCollapsed");
  path = "/";
});

test("다이어그램 줄 그림은 종류마다 다르고, 종류 글자도 함께 보인다", () => {
  path = "/";
  const kinds = ["infra", "sequence", "flowchart", "class", "state", "er"] as const;
  render(<Sidebar projects={[{ id: "p", name: "프로젝트A", diagrams: kinds.map((kind) => ({ id: `d-${kind}`, name: `이름-${kind}`, kind })) }]} userName="a" />);
  const shapes = kinds.map((kind) => {
    const row = screen.getByText(`이름-${kind}`).closest("button")!;
    const svg = row.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    return svg!.innerHTML;
  });
  expect(new Set(shapes).size).toBe(kinds.length);
  expect(screen.getByRole("button", { name: /^ER, 이름-er/ })).toBeInTheDocument();
});

test("접힌 프로젝트의 수는 '다이어그램 N' 으로 보인다", () => {
  path = "/";
  render(<Sidebar projects={[{ id: "p", name: "프로젝트A", diagrams: [{ id: "d1", name: "첫", kind: "er" }, { id: "d2", name: "둘째", kind: "infra" }] }]} userName="a" />);
  const head = screen.getByRole("button", { name: "프로젝트A, 다이어그램 2개" });
  fireEvent.click(head);
  expect(within(head).getByText("다이어그램 2")).toBeInTheDocument();
});

test("「관리자」 링크는 isAdmin 일 때만 「고급 설정」 맨 아래에 보인다", () => {
  path = "/";
  render(<Sidebar projects={[]} userName="a" />);
  fireEvent.click(screen.getByRole("button", { name: "고급 설정" }));
  expect(screen.queryByRole("link", { name: "관리자" })).toBeNull();
  cleanup();
  render(<Sidebar projects={[]} userName="a" isAdmin />);
  fireEvent.click(screen.getByRole("button", { name: "고급 설정" }));
  const group = document.getElementById(screen.getByRole("button", { name: "고급 설정" }).getAttribute("aria-controls")!)!;
  const links = within(group).getAllByRole("link");
  expect(links[links.length - 1]).toHaveTextContent("관리자");
  expect(links[links.length - 1]).toHaveAttribute("href", "/admin");
});
