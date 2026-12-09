import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { ArrangeMenu } from "@/canvas/ArrangeMenu";

afterEach(cleanup);

const trigger = () => screen.getByRole("button", { name: "자동 정렬" });

test("단추 이름은 자동 정렬이고, 열면 세 항목이 나오며 지금 방향만 표시된다", () => {
  render(<ArrangeMenu direction="right" disabled={false} onChoose={vi.fn()} />);
  expect(trigger()).toHaveAttribute("aria-haspopup", "menu");
  expect(trigger()).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(trigger());
  expect(trigger()).toHaveAttribute("aria-expanded", "true");
  const menu = screen.getByRole("menu", { name: "자동 정렬" });
  expect(within(menu).getByRole("menuitem", { name: "화면에 맞게" })).toBeInTheDocument();
  const radios = within(menu).getAllByRole("menuitemradio");
  expect(radios.map((r) => r.textContent)).toEqual(["위→아래", "왼쪽→오른쪽"]);
  expect(within(menu).getByRole("menuitemradio", { name: "위→아래" })).toHaveAttribute("aria-checked", "false");
  expect(within(menu).getByRole("menuitemradio", { name: "왼쪽→오른쪽" })).toHaveAttribute("aria-checked", "true");
  // 열면 첫 항목에 포커스가 간다.
  expect(within(menu).getByRole("menuitem", { name: "화면에 맞게" })).toHaveFocus();
});

test.each([
  ["화면에 맞게", "menuitem", "fit"],
  ["위→아래", "menuitemradio", "down"],
  ["왼쪽→오른쪽", "menuitemradio", "right"],
] as const)("「%s」를 고르면 onChoose 가 불리고 메뉴가 닫힌다", (name, role, choice) => {
  const onChoose = vi.fn();
  render(<ArrangeMenu direction="down" disabled={false} onChoose={onChoose} />);
  fireEvent.click(trigger());
  fireEvent.click(screen.getByRole(role, { name }));
  expect(onChoose).toHaveBeenCalledTimes(1);
  expect(onChoose).toHaveBeenCalledWith(choice);
  expect(screen.queryByRole("menu")).toBeNull();
  expect(trigger()).toHaveFocus();
});

test("disabled 면 단추가 막혀 메뉴가 열리지 않는다", () => {
  render(<ArrangeMenu direction="down" disabled onChoose={vi.fn()} />);
  expect(trigger()).toBeDisabled();
  fireEvent.click(trigger());
  expect(screen.queryByRole("menu")).toBeNull();
});

test("열린 채 막히면 메뉴를 닫는다", () => {
  const { rerender } = render(<ArrangeMenu direction="down" disabled={false} onChoose={vi.fn()} />);
  fireEvent.click(trigger());
  expect(screen.getByRole("menu")).toBeInTheDocument();
  rerender(<ArrangeMenu direction="down" disabled onChoose={vi.fn()} />);
  expect(screen.queryByRole("menu")).toBeNull();
});

test("화살표로 세 항목 사이를 돌며 옮겨 다니고 Esc 는 닫고 단추로 돌아간다", () => {
  render(<ArrangeMenu direction="down" disabled={false} onChoose={vi.fn()} />);
  fireEvent.click(trigger());
  const menu = screen.getByRole("menu", { name: "자동 정렬" });
  const fit = within(menu).getByRole("menuitem", { name: "화면에 맞게" });
  const down = within(menu).getByRole("menuitemradio", { name: "위→아래" });
  const right = within(menu).getByRole("menuitemradio", { name: "왼쪽→오른쪽" });
  expect(fit).toHaveFocus();
  fireEvent.keyDown(menu, { key: "ArrowDown" });
  expect(down).toHaveFocus();
  fireEvent.keyDown(menu, { key: "ArrowDown" });
  expect(right).toHaveFocus();
  fireEvent.keyDown(menu, { key: "ArrowDown" });
  expect(fit).toHaveFocus();
  fireEvent.keyDown(menu, { key: "ArrowUp" });
  expect(right).toHaveFocus();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("menu")).toBeNull();
  expect(trigger()).toHaveFocus();
});

test("아이콘만 보이는 도구 모음에서는 이름을 툴팁으로 준다", () => {
  const { rerender } = render(<ArrangeMenu direction="down" disabled={false} onChoose={vi.fn()} />);
  expect(trigger()).not.toHaveAttribute("title");
  rerender(<ArrangeMenu direction="down" disabled={false} compact onChoose={vi.fn()} />);
  expect(trigger()).toHaveAttribute("title", "자동 정렬");
});
