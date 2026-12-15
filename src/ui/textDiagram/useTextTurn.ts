"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { GuideView } from "@/domain/guides/view";
import type { ChatEvent } from "@/server/chat/events";
import type { ChatLine, ProgressCard } from "@/ui/chat/useChatTurn";
import { NEW_SESSION, type SessionKey, type SessionSummary } from "@/ui/chat/useSessions";

import type { TextError } from "./CodeTab";

/** 글 다이어그램 대화를 보낼 곳: 없으면 기본 대화, sessionId 가 null 이면 이 메시지로 새 대화 세션을 연다. */
export type TextTurnSession = { sessionId: string | null };

export interface UseTextTurnOptions {
  /** 차례가 새 버전을 저장했다(검사를 통과한 글). */
  onSaved(version: number, text: string): void;
  /** 차례가 끝까지 검사를 통과하지 못했다. 초안은 그 답 줄의 meta.draft 에도 실린다(`코드 탭에서 열기`). */
  onDraft(draft: string, error?: TextError): void;
  /** 처음 보일 기본 대화 줄(저장된 메시지). */
  initial?: ChatLine[];
  /** 서버가 새 대화 세션을 만들었다(`session` 이벤트). */
  onSession?(session: SessionSummary): void;
  /** 세션 차례의 줄은 이 함수로 그 세션에 쌓는다(useSessions.setLines). 기본 대화 줄은 이 훅이 가진다. */
  onSessionLines?(key: SessionKey, update: (lines: ChatLine[]) => ChatLine[]): void;
  /** 차례 전에 거절됐다(400·401·404·409). 입력칸에 되돌렸으면 true(내 말풍선을 지운다). */
  onRejected?(text: string): boolean;
  /** 학습 차례가 끝난 뒤의 진행 상태(`guide` 이벤트, text_done 앞). 기본 대화·대화 세션 차례 모두. */
  onGuide?(view: GuideView): void;
  /** 차례가 `text_done` 없이 끝났다(사용자 중단·끊김). 서버가 그 뒤에 저장했을 수 있어 화면을 다시 맞춘다. 요청 전 거절은 부르지 않는다. */
  onInterrupted?(): void;
}

const GENERIC_ERROR = "응답을 받지 못했어요. 다시 시도해 주세요.";
const LOGIN_REQUIRED = "로그인이 필요해요. 다시 로그인해 주세요.";
const REJECTED_STATUS = new Set([400, 401, 404, 409]);

let seq = 0;
const nextId = (p: string) => `${p}-${++seq}`;
const isAbort = (e: unknown) => typeof e === "object" && e !== null && (e as { name?: string }).name === "AbortError";

/**
 * 글 다이어그램 대화 한 차례(POST /api/diagrams/[id]/chat 의 글 차례 이벤트). 인프라 대화(useChatTurn)와 같은 줄 모양을 쓰되,
 * 진행 카드는 지금 단계 한 줄(답변 작성 중 → 그리는 중 → 문법 검사 중)이고 끝나면 치운다. 차례 끝은 text_done 이다.
 * 실패·대신 문구는 서버가 answer 로 흘리므로 여기서 덧붙이지 않는다.
 */
export function useTextTurn(diagramId: string, opts: UseTextTurnOptions) {
  const [lines, setLines] = useState<ChatLine[]>(opts.initial ?? []);
  const [busy, setBusy] = useState(false);
  const [runningKey, setRunningKey] = useState<SessionKey | null>(null);
  /** 어느 대화에서든 차례가 남긴 오류 줄 수(AI 서버 상태를 다시 확인하는 계기). */
  const [errors, setErrors] = useState(0);
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []); // 화면을 떠나면 서버 잠금을 푼다
  const runningRef = useRef(false);

  const pushLine = useCallback((line: Omit<ChatLine, "id">) => {
    setLines((ls) => [...ls, { id: nextId("l"), ...line }]);
  }, []);

  const send = useCallback(
    async (text: string, session?: TextTurnSession, sendOpts: { restore?: true } = {}) => {
      const trimmed = text.trim();
      if (!trimmed || runningRef.current) return;
      runningRef.current = true;
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      let key: SessionKey = session ? (session.sessionId ?? NEW_SESSION) : "main";
      setBusy(true);
      setRunningKey(key);
      const update = (fn: (ls: ChatLine[]) => ChatLine[]) => (session ? optsRef.current.onSessionLines?.(key, fn) : setLines(fn));
      const turn = nextId("t");
      const at = Date.now();
      const add = (line: Omit<ChatLine, "id" | "turn" | "at"> & { id?: string }) => {
        if (line.kind === "error") setErrors((n) => n + 1);
        update((ls) => [...ls, { id: nextId("l"), turn, at, ...line }]);
      };
      const userId = nextId("u");
      update((ls) => [...ls, { id: userId, kind: "user", text: trimmed, at }]);
      const cardId = nextId("c");
      add({ id: cardId, kind: "card", text: "", card: { mode: "text", step: "review", changes: 0 } });
      const patchCard = (fn: (c: ProgressCard) => ProgressCard) => update((ls) => ls.map((l) => (l.id === cardId && l.card ? { ...l, card: fn(l.card) } : l)));
      const removeCard = () => update((ls) => ls.filter((l) => l.id !== cardId));

      let answerId: string | null = null;
      let gotDone = false;
      let errored = false;
      let interrupted = false;

      const handle = (ev: ChatEvent) => {
        const o = optsRef.current;
        switch (ev.t) {
          case "session":
            if (!session) break;
            key = ev.session.id;
            setRunningKey(key);
            o.onSession?.(ev.session);
            break;
          case "status": {
            if (ev.phase === "answering") break;
            const step = ev.phase === "thinking" ? "review" : ev.phase;
            const retry = ev.retry === true;
            patchCard((c) => ({ mode: c.mode, changes: c.changes, step, ...(retry ? { retry: true } : {}) }));
            break;
          }
          case "say":
            // 학습 차례의 안내 글: 답 글처럼 보인다(저장된 메시지도 content 가 그 글이다).
            if (ev.text.trim()) add({ kind: "assistant", text: ev.text });
            break;
          case "guide":
            o.onGuide?.(ev.view);
            break;
          case "answer": {
            if (answerId === null) {
              answerId = nextId("a");
              add({ id: answerId, kind: "assistant", text: ev.delta });
            } else {
              const id = answerId;
              update((ls) => ls.map((l) => (l.id === id ? { ...l, text: l.text + ev.delta } : l)));
            }
            break;
          }
          case "text_done": {
            gotDone = true;
            if (ev.status === "aborted") patchCard((c) => ({ ...c, end: "aborted" }));
            else removeCard();
            if (ev.status === "complete" && ev.version !== null && ev.text !== undefined) o.onSaved(ev.version, ev.text);
            if (ev.status === "failed" && ev.draft !== undefined) {
              const meta = { draft: ev.draft, ...(ev.draftError ? { draftError: ev.draftError } : {}) };
              // 서버는 실패 문구를 answer 로 먼저 흘린다. 그 답 줄에 초안을 싣는다(없으면 빈 답 줄을 둔다).
              if (answerId === null) {
                answerId = nextId("a");
                add({ id: answerId, kind: "assistant", text: "", meta });
              } else {
                const id = answerId;
                update((ls) => ls.map((l) => (l.id === id ? { ...l, meta: { ...l.meta, ...meta } } : l)));
              }
              o.onDraft(ev.draft, ev.draftError);
            }
            break;
          }
          case "error":
            errored = true;
            add({ kind: "error", text: ev.message || GENERIC_ERROR });
            break;
          default:
            break; // start 등: 보일 것이 없다
        }
      };

      try {
        const body = session ? { text: trimmed, ...(session.sessionId ? { sessionId: session.sessionId } : { newSession: true }) } : { text: trimmed };
        const res = await fetch(`/api/diagrams/${encodeURIComponent(diagramId)}/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          let msg = GENERIC_ERROR;
          if (res.status === 401) msg = LOGIN_REQUIRED;
          else {
            try {
              const j = (await res.json()) as { error?: unknown };
              if (typeof j.error === "string" && j.error) msg = j.error;
            } catch {
              /* 기본 문구 */
            }
          }
          removeCard();
          if (REJECTED_STATUS.has(res.status) && sendOpts.restore && optsRef.current.onRejected?.(trimmed)) {
            update((ls) => ls.filter((l) => l.id !== userId));
          }
          add({ kind: "error", text: msg });
          return;
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        const feed = (line: string) => {
          if (!line.trim()) return;
          let ev: ChatEvent;
          try {
            ev = JSON.parse(line) as ChatEvent;
          } catch {
            return; // 깨진 줄은 버린다
          }
          handle(ev);
        };
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i: number;
          while ((i = buf.indexOf("\n")) >= 0) {
            feed(buf.slice(0, i));
            buf = buf.slice(i + 1);
          }
        }
        buf += dec.decode();
        feed(buf);
        if (!gotDone) {
          interrupted = true;
          removeCard();
          if (!errored) add({ kind: "error", text: GENERIC_ERROR });
        }
      } catch (e) {
        if (ctrl.signal.aborted || isAbort(e)) {
          interrupted = !gotDone;
          if (!gotDone) patchCard((c) => ({ ...c, end: "aborted" }));
          add({ kind: "system", text: "중단했어요." });
        } else {
          removeCard();
          add({ kind: "error", text: GENERIC_ERROR });
        }
      } finally {
        runningRef.current = false;
        abortRef.current = null;
        setBusy(false);
        setRunningKey(null);
        if (interrupted) optsRef.current.onInterrupted?.();
      }
    },
    [diagramId],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);
  /** 기본 대화 줄을 통째로 바꾼다(학습 차례가 끝난 뒤 저장된 줄로, useGuide). */
  const replaceLines = useCallback((next: ChatLine[]) => setLines(next), []);

  return { send, busy, lines, stop, runningKey, pushLine, replaceLines, errors };
}
