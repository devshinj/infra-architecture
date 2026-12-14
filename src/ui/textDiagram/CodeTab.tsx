"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { TextKind } from "@/domain/diagramKinds";
import { checkMessage } from "@/domain/mermaidCheck";
import { Button } from "@/ui/Button";

import { checkMermaidClient } from "./mermaidClient";
import styles from "./textDiagram.module.css";

/** 입력이 멈추고 검사하기까지. */
export const CHECK_DELAY_MS = 300;
const SAVE_FAILED = "저장하지 못했어요. 다시 시도해 주세요.";
const COPIED = "복사했어요.";
const COPY_FAILED = "복사하지 못했어요.";
const NOTE_MS = 2000;

export type TextError = { line?: number; message: string };

export interface CodeTabProps {
  diagramId: string;
  kind: TextKind;
  /** 저장된 글과 그 버전. 고친 것이 없을 때 바뀌면 편집 칸도 새 글로 바뀐다(고치는 중이면 그대로 둔다). */
  saved: string;
  version: number;
  /** `코드 탭에서 열기`로 들어온 초안. 처음 그릴 때만 읽는다(새 초안은 부르는 쪽이 key 로 다시 그린다). */
  draft?: { text: string; error?: TextError };
  /** AI 차례 중·이전 버전 보기: 고칠 수 없고 저장이 꺼진다. */
  readOnly: boolean;
  /** 검사를 통과한 글(정리된 글). 틀리면 null(그림은 그대로 둔다). */
  onPreview(text: string | null): void;
  onSaved(version: number, text: string): void;
  onDirty(dirty: boolean): void;
  /** 저장이 409(다른 곳에서 바뀜)일 때의 `최신 불러오기`. */
  onLoadLatest?(): void;
}

const errorOf = (j: unknown) => {
  const e = (j as { error?: unknown } | null)?.error;
  return typeof e === "string" && e ? e : null;
};

/**
 * 코드 탭: 고정폭 편집 칸과 줄 번호 칸. 입력이 멈추면 브라우저에서 검사해 맞으면 그림을 미리 바꾸고, 틀리면 오류 줄을 표시한다.
 * `저장`을 눌러야 버전이 된다(PUT /api/diagrams/[id]/text, 그때 버전과 다르면 409).
 */
export function CodeTab({ diagramId, kind, saved, version, draft, readOnly, onPreview, onSaved, onDirty, onLoadLatest }: CodeTabProps) {
  const [value, setValue] = useState(draft?.text ?? saved);
  /** 고치기 시작한 글과 버전(저장 기준). 저장하면 새 글·버전이 된다. */
  const [base, setBase] = useState({ text: saved, version });
  const [error, setError] = useState<TextError | null>(draft?.error ?? null);
  /** 저장 실패(409 포함). stale 이면 `최신 불러오기` 를 붙인다. */
  const [notice, setNotice] = useState<{ message: string; stale: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const dirty = value !== base.text;
  const errorId = useId();
  const gutter = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 검사 차례 번호: 늦게 끝난 옛 검사 결과는 버린다. */
  const seq = useRef(0);
  const latest = useRef({ value, dirty, onPreview, onSaved, onDirty });
  latest.current = { value, dirty, onPreview, onSaved, onDirty };

  const cancelCheck = () => {
    seq.current++;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => () => cancelCheck(), []);

  useEffect(() => {
    latest.current.onDirty(dirty);
  }, [dirty]);

  // 저장된 글이 바뀌었다(다른 곳에서 저장·되돌리기·AI 차례). 고치는 중이 아니면 새 글로 바꾼다.
  const shown = useRef({ saved, version });
  useEffect(() => {
    if (shown.current.saved === saved && shown.current.version === version) return;
    shown.current = { saved, version };
    if (latest.current.dirty) return;
    cancelCheck();
    setBase({ text: saved, version });
    setValue(saved);
    setError(null);
    setNotice(null);
  }, [saved, version]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), NOTE_MS);
    return () => clearTimeout(t);
  }, [note]);

  const change = (next: string) => {
    setValue(next);
    setNotice(null);
    cancelCheck();
    const mine = seq.current;
    timer.current = setTimeout(() => {
      timer.current = null;
      checkMermaidClient(kind, next).then(
        (r) => {
          if (seq.current !== mine) return;
          if (r.ok) {
            setError(null);
            latest.current.onPreview(r.text);
          } else {
            setError({ ...(r.reason === "syntax" && r.line ? { line: r.line } : {}), message: checkMessage(r, kind) });
            latest.current.onPreview(null);
          }
        },
        () => {
          // mermaid 를 불러오지 못했다: 판단을 미루고 저장 때 서버 검사에 맡긴다.
        },
      );
    }, CHECK_DELAY_MS);
  };

  const revert = () => {
    cancelCheck();
    setValue(base.text);
    setError(null);
    setNotice(null);
  };

  const save = async () => {
    const sent = value;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/diagrams/${encodeURIComponent(diagramId)}/text`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: sent, expectedVersion: base.version }),
      });
      const j: unknown = await res.json().catch(() => null);
      const body = (j ?? {}) as { version?: unknown; text?: unknown; line?: unknown; latestVersion?: unknown };
      if (res.ok && typeof body.version === "number" && typeof body.text === "string") {
        setBase({ text: body.text, version: body.version });
        // 저장하는 사이 더 고쳤으면 그 글을 둔다(새 기준과 견주어 다시 고친 것이 된다).
        if (latest.current.value === sent) {
          cancelCheck();
          setValue(body.text);
          setError(null);
        }
        latest.current.onSaved(body.version, body.text);
      } else if (res.status === 400) {
        setError({ ...(typeof body.line === "number" ? { line: body.line } : {}), message: errorOf(j) ?? SAVE_FAILED });
      } else {
        setNotice({ message: errorOf(j) ?? SAVE_FAILED, stale: res.status === 409 && typeof body.latestVersion === "number" });
      }
    } catch {
      setNotice({ message: SAVE_FAILED, stale: false });
    } finally {
      setSaving(false);
    }
  };

  const copy = () => {
    const clip = typeof navigator === "undefined" ? undefined : navigator.clipboard;
    if (!clip) return setNote(COPY_FAILED);
    clip.writeText(value).then(
      () => setNote(COPIED),
      () => setNote(COPY_FAILED),
    );
  };

  const lineCount = value.split("\n").length;
  const errorLine = error?.line;
  const canSave = dirty && !error && !readOnly && !saving;

  return (
    <div className={styles.code}>
      <div className={styles.editor}>
        <div ref={gutter} className={styles.gutter} aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <span key={i} data-line-no="" {...(errorLine === i + 1 ? { "data-error-line": "" } : {})}>
              {i + 1}
            </span>
          ))}
        </div>
        <textarea
          className={styles.textarea}
          aria-label="Mermaid 글"
          value={value}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => change(e.target.value)}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
          }}
        />
      </div>
      {error && (
        <p id={errorId} className={styles.codeError} role="status">
          {error.message}
        </p>
      )}
      {notice && (
        <div className={styles.notice} role="alert">
          <span>{notice.message}</span>
          {notice.stale && (
            <Button size="sm" onClick={() => onLoadLatest?.()}>
              최신 불러오기
            </Button>
          )}
        </div>
      )}
      <div className={styles.codeActions}>
        <span className={styles.codeNote} role="status">
          {note}
        </span>
        <Button size="sm" variant="quiet" onClick={copy}>
          복사
        </Button>
        <Button size="sm" disabled={!dirty || readOnly || saving} onClick={revert}>
          되돌리기
        </Button>
        <Button size="sm" variant="primary" disabled={!canSave} onClick={() => void save()}>
          저장
        </Button>
      </div>
    </div>
  );
}
