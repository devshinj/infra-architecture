"use client";

import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from "react";

import { MESSAGE_MAX } from "@/domain/message";

import styles from "./chat.module.css";

export interface Mention {
  id: string;
  label: string;
}

export interface MentionInputHandle {
  insertMention(m: Mention): void;
  focus(): void;
  /** Replace the typed text (chips stay) and focus the field. Does not send. */
  setText(text: string): void;
  /** 서버가 거절한 글을 되돌린다: 칩은 앞에, 글은 되돌린 글 뒤에 지금 글을 잇는다. 보내지 않는다. */
  restore(serialized: string): void;
  /** Send what is typed now (same path as Enter). */
  submit(): void;
}

export interface MentionInputProps {
  placeholder: string;
  /** Typing stays possible; sending (Enter / submit) is blocked while false. */
  canSend: boolean;
  disabled?: boolean;
  onSend(text: string): void;
  /** True when there is something to send (text or a chip). */
  onContentChange?(hasContent: boolean): void;
}

/** `@[라벨](node:<id>)`: brackets in a label would break the token, so they are dropped. */
export const mentionToken = (m: Mention) => `@[${m.label.replace(/[[\]\r\n]+/g, " ").trim() || m.id}](node:${m.id})`;

const MENTION_RE = /^@\[([^\]]*)\]\(node:([^)\s]+)\)/;

/** 직렬화한 글에서 앞쪽에 이어진 멘션 토큰을 칩으로, 나머지를 글로 나눈다. 글 가운데의 토큰은 글로 둔다. */
export function parseMentions(serialized: string): { chips: Mention[]; text: string } {
  const chips: Mention[] = [];
  let rest = serialized.trimStart();
  for (let m = MENTION_RE.exec(rest); m; m = MENTION_RE.exec(rest)) {
    chips.push({ id: m[2], label: m[1] });
    rest = rest.slice(m[0].length).trimStart();
  }
  return { chips, text: rest };
}

/** 칩 토큰을 앞에, 글을 뒤에 공백으로 이은 보낼 글. 보내기와 글자 수가 함께 쓴다. */
const serialize = (text: string, chips: Mention[]) => [...chips.map(mentionToken), text.trim()].filter(Boolean).join(" ");

const COUNT_SHOW_FROM = 3500;

/**
 * Textarea plus a chip strip above it. Chips are atomic: Backspace with the caret at the very start
 * removes the last chip, and each chip has its own remove button. Serialized as chips first, then the text.
 */
export const MentionInput = forwardRef<MentionInputHandle, MentionInputProps>(function MentionInput(
  { placeholder, canSend, disabled = false, onSend, onContentChange },
  ref,
) {
  const [text, setText] = useState("");
  const [chips, setChips] = useState<Mention[]>([]);
  const area = useRef<HTMLTextAreaElement>(null);
  const live = useRef({ text: "", chips: [] as Mention[] });
  /** 되돌린 직후 입력칸이 아직 꺼져 있으면 켜지는 때 포커스를 준다. */
  const pendingFocus = useRef(false);

  const update = useCallback(
    (nextText: string, nextChips: Mention[]) => {
      live.current = { text: nextText, chips: nextChips };
      setText(nextText);
      setChips(nextChips);
      const hasContent = nextText.trim().length > 0 || nextChips.length > 0;
      onContentChange?.(hasContent && serialize(nextText, nextChips).length <= MESSAGE_MAX);
    },
    [onContentChange],
  );

  const submit = useCallback(() => {
    if (!canSend || disabled) return;
    const { text: t, chips: c } = live.current;
    const out = serialize(t, c);
    if (!out || out.length > MESSAGE_MAX) return;
    onSend(out);
    update("", []);
  }, [canSend, disabled, onSend, update]);

  useImperativeHandle(
    ref,
    () => ({
      insertMention: (m) => {
        const { text: t, chips: c } = live.current;
        if (!c.some((x) => x.id === m.id)) update(t, [...c, m]);
        area.current?.focus();
      },
      focus: () => area.current?.focus(),
      setText: (t) => {
        update(t, live.current.chips);
        area.current?.focus();
      },
      restore: (serialized) => {
        const back = parseMentions(serialized);
        const { text: t, chips: c } = live.current;
        const chipsNext = [...back.chips, ...c.filter((x) => !back.chips.some((b) => b.id === x.id))];
        update(back.text && t.trim() ? `${back.text}\n${t}` : back.text || t, chipsNext);
        pendingFocus.current = true; // 꺼진 칸에는 포커스가 안 간다: 켜진 뒤 효과가 준다
        if (!area.current?.disabled) area.current?.focus();
      },
      submit,
    }),
    [submit, update],
  );

  const removeChip = (id: string) => {
    update(live.current.text, live.current.chips.filter((c) => c.id !== id));
    area.current?.focus();
  };

  useEffect(() => {
    if (!pendingFocus.current || disabled) return;
    pendingFocus.current = false;
    area.current?.focus();
  }, [disabled, text, chips]);

  const countId = useId();
  const length = serialize(text, chips).length;
  const over = length > MESSAGE_MAX;
  const showCount = !over && length > COUNT_SHOW_FROM;
  // 알림 영역이 늘 들어 있어 :empty 가 맞지 않으므로, 보일 글이 없으면 클래스로 줄 높이와 간격을 접는다.
  const countClass = over ? `${styles.count} ${styles.countOver}` : showCount ? styles.count : `${styles.count} ${styles.countEmpty}`;

  return (
    <div className={styles.mention}>
      {chips.length > 0 && (
        <ul className={styles.chipStrip} aria-label="참조한 노드">
          {chips.map((c) => (
            <li key={c.id} className={styles.chip}>
              <span>{c.label}</span>
              <button type="button" className={styles.chipX} aria-label={`${c.label} 참조 제거`} onClick={() => removeChip(c.id)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <textarea
        ref={area}
        className={styles.textarea}
        rows={3}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        aria-label="메시지 입력"
        aria-invalid={over ? true : undefined}
        aria-describedby={over ? countId : undefined}
        onChange={(e) => update(e.target.value, live.current.chips)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return; // Korean IME (229: Safari): Enter confirms the syllable
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          } else if (e.key === "Backspace" && e.currentTarget.selectionStart === 0 && e.currentTarget.selectionEnd === 0 && live.current.chips.length > 0) {
            e.preventDefault();
            update(live.current.text, live.current.chips.slice(0, -1));
          }
        }}
      />
      <div className={countClass}>
        {/* 숫자는 글자마다 바뀌어 읽지 않게 알림 영역 밖에 둔다. 알림 영역은 처음부터 있어야 넘친 안내가 읽힌다. */}
        {showCount && <span>{`${length.toLocaleString("ko-KR")} / ${MESSAGE_MAX.toLocaleString("ko-KR")}`}</span>}
        <span id={countId} aria-live="polite">
          {over ? `${MESSAGE_MAX.toLocaleString("ko-KR")}자까지 보낼 수 있어요. 긴 문서는 나눠서 보내 주세요.` : ""}
        </span>
      </div>
    </div>
  );
});
