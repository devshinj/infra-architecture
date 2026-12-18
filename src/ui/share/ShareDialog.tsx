"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { createShareLinkAction, listShareLinksAction, revokeShareLinkAction, type ShareLinkItem } from "@/app/(app)/share-actions";

import { Button } from "../Button";
import { GENERIC_ERROR } from "../dialogs";
import app from "../app.module.css";
import styles from "./share.module.css";

export const SHARE_TITLE = "공유 링크";
const HINT = "링크를 받은 사람은 자기 계정에 이 구성도의 복사본을 받아요. 지금 상태 그대로이고, 7일 동안 쓸 수 있어요.";
const COPIED = "복사했어요";
const COPY_FAILED = "복사하지 못했어요. 주소를 골라 두었으니 직접 복사해 주세요";
const CREATED = "링크를 만들었어요";

/** "M/D까지 · N명이 받았어요". 받은 사람이 없으면 "아직 받은 사람이 없어요". */
export function shareMeta(l: Pick<ShareLinkItem, "expiresAt" | "receivedCount">): string {
  const d = new Date(l.expiresAt);
  const who = l.receivedCount > 0 ? `${l.receivedCount}명이 받았어요` : "아직 받은 사람이 없어요";
  return `${d.getMonth() + 1}/${d.getDate()}까지 · ${who}`;
}

const focusables = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>("button:not(:disabled)"));

/** 구성도의 공유 링크를 만들고, 보고, 멈추는 대화상자. 사이드바와 두 작업 화면이 함께 쓴다. */
export function ShareDialog({ diagramId, onClose }: { diagramId: string; onClose(): void }) {
  const [links, setLinks] = useState<ShareLinkItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<{ id: string | null; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const urls = useRef(new Map<string, HTMLElement>());
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    let live = true;
    listShareLinksAction(diagramId).then(
      (r) => {
        if (!live) return;
        if (r.ok) setLinks(r.links);
        else {
          setLinks([]);
          setError(r.error);
        }
      },
      () => {
        if (!live) return;
        setLinks([]);
        setError(GENERIC_ERROR);
      },
    );
    return () => {
      live = false;
    };
  }, [diagramId]);

  useEffect(() => {
    // 닫으면 연 단추로 포커스를 돌려준다.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const first = box.current && focusables(box.current)[0];
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      onCloseRef.current();
    };
    // 포커스가 대화상자 밖으로 나가면(바탕 클릭 등) 다시 안으로 데려온다.
    const onFocusIn = (e: FocusEvent) => {
      const b = box.current;
      if (b && e.target instanceof Node && !b.contains(e.target)) focusables(b)[0]?.focus();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocusIn);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !box.current) return;
    const f = focusables(box.current);
    if (f.length === 0) return;
    const first = f[0]!, last = f[f.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const guard = useCallback(async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      await fn();
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const create = () =>
    guard(async () => {
      const r = await createShareLinkAction(diagramId);
      if (!r.ok) return setError(r.error);
      setLinks((cur) => [r.link, ...(cur ?? [])]);
      setNote({ id: r.link.id, text: CREATED });
    });

  const revoke = (l: ShareLinkItem) =>
    guard(async () => {
      const r = await revokeShareLinkAction(l.id);
      if (!r.ok) return setError(r.error);
      setLinks((cur) => (cur ?? []).filter((x) => x.id !== l.id));
    });

  const copy = async (l: ShareLinkItem) => {
    setError(null);
    try {
      await navigator.clipboard.writeText(l.url);
      setNote({ id: l.id, text: COPIED });
    } catch {
      // 클립보드를 못 쓰면 주소를 골라 두어 직접 복사하게 한다.
      const el = urls.current.get(l.id);
      const sel = window.getSelection();
      if (el && sel) {
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      setNote({ id: l.id, text: COPY_FAILED });
    }
  };

  return (
    <div
      className={app.backdrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      <div ref={box} className={styles.dialog} role="dialog" aria-modal="true" aria-label={SHARE_TITLE} aria-describedby={hintId} onKeyDown={trap}>
        <h2>{SHARE_TITLE}</h2>
        <p id={hintId} className={styles.hint}>{HINT}</p>
        <div>
          <Button variant="primary" onClick={create} disabled={busy}>새 링크 만들기</Button>
        </div>
        {error && <p className={app.error} role="alert">{error}</p>}
        {links === null ? (
          <p className={styles.empty} role="status">불러오는 중…</p>
        ) : links.length === 0 ? (
          <p className={styles.empty}>아직 만든 링크가 없어요</p>
        ) : (
          <ul className={styles.list}>
            {links.map((l) => (
              <li key={l.id} className={styles.item}>
                <code
                  className={styles.url}
                  data-testid="share-url"
                  ref={(el) => {
                    if (el) urls.current.set(l.id, el);
                    else urls.current.delete(l.id);
                  }}
                >
                  {l.url}
                </code>
                <div className={styles.row}>
                  <span className={styles.meta}>{shareMeta(l)}</span>
                  <Button size="sm" onClick={() => copy(l)}>복사</Button>
                  <Button size="sm" variant="danger" disabled={busy} onClick={() => revoke(l)}>멈추기</Button>
                </div>
                {note?.id === l.id && <p className={styles.note} role="status">{note.text}</p>}
              </li>
            ))}
          </ul>
        )}
        <div className={app.dialogActions}>
          <Button onClick={onClose}>닫기</Button>
        </div>
      </div>
    </div>
  );
}
