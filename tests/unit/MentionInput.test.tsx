import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { MentionInput, parseMentions, type MentionInputHandle } from "@/ui/chat/MentionInput";

afterEach(cleanup);

function setup(canSend = true) {
  const ref = createRef<MentionInputHandle>();
  const onSend = vi.fn();
  render(<MentionInput ref={ref} placeholder="입력" canSend={canSend} onSend={onSend} />);
  return { ref, onSend, box: screen.getByRole("textbox") };
}

test("insertMention adds a chip and serializes to @[label](node:id)", async () => {
  const { ref, onSend, box } = setup();
  act(() => ref.current!.insertMention({ id: "n1", label: "API 서버" }));
  expect(screen.getByText("API 서버")).toBeInTheDocument();
  await userEvent.type(box, "를 늘려줘{Enter}");
  expect(onSend).toHaveBeenCalledWith("@[API 서버](node:n1) 를 늘려줘");
  expect(screen.queryByText("API 서버")).not.toBeInTheDocument(); // cleared after send
});

test("same node is not added twice and brackets in labels are stripped", async () => {
  const { ref, onSend, box } = setup();
  act(() => {
    ref.current!.insertMention({ id: "n1", label: "a[1]" });
    ref.current!.insertMention({ id: "n1", label: "a[1]" });
  });
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  await userEvent.type(box, "{Enter}");
  expect(onSend).toHaveBeenCalledWith("@[a 1](node:n1)");
});

test("Backspace at the start removes one whole chip; the x button removes a chip", async () => {
  const { ref, box } = setup();
  act(() => {
    ref.current!.insertMention({ id: "a", label: "하나" });
    ref.current!.insertMention({ id: "b", label: "둘" });
  });
  box.focus();
  await userEvent.keyboard("{Backspace}");
  expect(screen.queryByText("둘")).not.toBeInTheDocument();
  expect(screen.getByText("하나")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "하나 참조 제거" }));
  expect(screen.queryByText("하나")).not.toBeInTheDocument();
});

test("Enter sends, Shift+Enter inserts newline", async () => {
  const { onSend, box } = setup();
  await userEvent.type(box, "첫줄{Shift>}{Enter}{/Shift}둘째줄");
  expect(onSend).not.toHaveBeenCalled();
  expect(box).toHaveValue("첫줄\n둘째줄");
  await userEvent.keyboard("{Enter}");
  expect(onSend).toHaveBeenCalledWith("첫줄\n둘째줄");
});

test("empty input and canSend=false do not send", async () => {
  const a = setup();
  await userEvent.type(a.box, "{Enter}   {Enter}");
  expect(a.onSend).not.toHaveBeenCalled();
  cleanup();
  const b = setup(false);
  await userEvent.type(b.box, "안녕{Enter}");
  expect(b.onSend).not.toHaveBeenCalled();
  expect(b.box).toHaveValue("안녕");
});

test("Enter with keyCode 229 (Safari IME composition) does not send", () => {
  const { onSend, box } = setup();
  fireEvent.change(box, { target: { value: "안녕" } });
  fireEvent.keyDown(box, { key: "Enter", keyCode: 229 });
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.keyDown(box, { key: "Enter", keyCode: 13 });
  expect(onSend).toHaveBeenCalledWith("안녕");
});

test("parseMentions splits leading chips from the text", () => {
  expect(parseMentions("@[API 서버](node:n1) @[DB](node:n2) 를 늘려줘")).toEqual({
    chips: [{ id: "n1", label: "API 서버" }, { id: "n2", label: "DB" }],
    text: "를 늘려줘",
  });
  expect(parseMentions("@[API 서버](node:n1)")).toEqual({ chips: [{ id: "n1", label: "API 서버" }], text: "" });
  expect(parseMentions("앞 @[A](node:a) 뒤")).toEqual({ chips: [], text: "앞 @[A](node:a) 뒤" });
});

test("restore puts the sent text back before what was typed, chips merged without duplicates", async () => {
  const { ref, onSend, box } = setup();
  act(() => ref.current!.insertMention({ id: "n2", label: "DB" }));
  await userEvent.type(box, "새로 쓴 글");
  act(() => ref.current!.restore("@[API 서버](node:n1) @[DB](node:n2) 를 늘려줘"));
  expect(box).toHaveValue("를 늘려줘\n새로 쓴 글");
  expect(screen.getAllByRole("listitem").map((li) => li.textContent?.replace("×", ""))).toEqual(["API 서버", "DB"]);
  expect(box).toHaveFocus();
  expect(onSend).not.toHaveBeenCalled();
});

test("over 3,500 characters shows the count; over 4,000 blocks sending with the reason", () => {
  const onContentChange = vi.fn();
  const ref = createRef<MentionInputHandle>();
  const onSend = vi.fn();
  render(<MentionInput ref={ref} placeholder="입력" canSend onSend={onSend} onContentChange={onContentChange} />);
  const box = screen.getByRole("textbox");
  fireEvent.change(box, { target: { value: "가".repeat(3500) } });
  expect(screen.queryByText(/\/ 4,000/)).not.toBeInTheDocument();
  fireEvent.change(box, { target: { value: "가".repeat(3812) } });
  expect(screen.getByText("3,812 / 4,000")).toBeInTheDocument();
  fireEvent.change(box, { target: { value: "가".repeat(4001) } });
  expect(screen.getByText("4,000자까지 보낼 수 있어요. 긴 문서는 나눠서 보내 주세요.")).toBeInTheDocument();
  expect(box).toHaveAttribute("aria-invalid", "true");
  expect(onContentChange).toHaveBeenLastCalledWith(false);
  act(() => ref.current!.submit());
  expect(onSend).not.toHaveBeenCalled();
  expect(box).toHaveValue("가".repeat(4001)); // 잘라 내지 않는다
});

test("chip token length counts toward the limit", () => {
  const { ref, onSend, box } = setup();
  act(() => ref.current!.insertMention({ id: "n1", label: "API 서버" })); // 토큰 18자 + 공백 1자
  fireEvent.change(box, { target: { value: "가".repeat(3982) } }); // 합 4001
  expect(box).toHaveAttribute("aria-invalid", "true");
  act(() => ref.current!.submit());
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.change(box, { target: { value: "가".repeat(3981) } }); // 합 4000
  expect(box).not.toHaveAttribute("aria-invalid");
  act(() => ref.current!.submit());
  expect(onSend).toHaveBeenCalledTimes(1);
});

test("restore with chips only keeps the typed text without a leading blank line", async () => {
  const { ref, box } = setup();
  await userEvent.type(box, "쓰던 글");
  act(() => ref.current!.restore("@[API 서버](node:n1)"));
  expect(box).toHaveValue("쓰던 글");
  expect(screen.getByText("API 서버")).toBeInTheDocument();
});

test("restore while disabled focuses the field once it is enabled again", () => {
  const ref = createRef<MentionInputHandle>();
  const { rerender } = render(<MentionInput ref={ref} placeholder="입력" canSend disabled onSend={vi.fn()} />);
  const box = screen.getByRole("textbox");
  act(() => ref.current!.restore("되돌린 글"));
  expect(box).toHaveValue("되돌린 글");
  expect(box).not.toHaveFocus();
  rerender(<MentionInput ref={ref} placeholder="입력" canSend disabled={false} onSend={vi.fn()} />);
  expect(box).toHaveFocus();
});

test("only the over-limit message is a live region; the count number is outside it", () => {
  const { box } = setup();
  fireEvent.change(box, { target: { value: "가".repeat(3812) } });
  const count = screen.getByText("3,812 / 4,000");
  expect(count.closest("[aria-live]")).toBeNull();
  const live = document.querySelector("[aria-live]")!;
  expect(live).toBeEmptyDOMElement(); // 처음부터 있다
  fireEvent.change(box, { target: { value: "가".repeat(4001) } });
  expect(document.querySelector("[aria-live]")).toBe(live); // 같은 요소가 안내를 받는다
  expect(live).toHaveTextContent("4,000자까지 보낼 수 있어요");
  expect(box).toHaveAttribute("aria-describedby", live.id);
});

test("the count line collapses only while it has nothing to show", () => {
  const { box } = setup();
  const line = () => document.querySelector("[aria-live]")!.parentElement!;
  expect(line().className).toMatch(/countEmpty/); // 짧은 글: 줄을 접는다
  fireEvent.change(box, { target: { value: "가".repeat(3812) } });
  expect(line().className).not.toMatch(/countEmpty/);
  fireEvent.change(box, { target: { value: "가".repeat(4001) } });
  expect(line().className).not.toMatch(/countEmpty/);
});
