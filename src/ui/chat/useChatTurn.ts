"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ClarifyQuestion } from "@/domain/clarify";
import type { Command } from "@/domain/commands";
import type { GuideView } from "@/domain/guides/view";
import type { ArrangeChoice } from "@/domain/layoutRequest";
import type { Warning } from "@/domain/types";
import type { WarningCounts } from "@/domain/warnings";
import type { ChatEvent, MessageMeta } from "@/server/chat/events";

import { keepsCard, summaryText, warningsChip } from "./lines";
import { NEW_SESSION, type SessionKey, type SessionSummary } from "./useSessions";

/** 진행 카드의 단계. 답변 모드는 한 단계(`답변 작성 중`)뿐이다. 글 다이어그램(text)은 지금 단계 한 줄만 보인다. */
export type CardStep = "review" | "drawing" | "checking";
export interface ProgressCard {
  mode: "build" | "answer" | "text";
  step: CardStep;
  /** 이번 차례에 적용된 변경 수(cmd 이벤트마다 1. 빈 영역 정리도 cmd 로 와서 구별하지 않는다). */
  changes: number;
  /** 끝난 카드는 접힌 한 줄이 된다. */
  end?: "done" | "aborted";
  nodes?: number;
  edges?: number;
  /** 출력 한도로 끊겨 이어 그리는 중이면 몇 번째 요청인지(`이어서 그리는 중 (n/of)`). */
  part?: { n: number; of: number };
  /** 구성 변경 요청에 아무것도 반영하지 못해 한 번 다시 그리는 중이면 true(`다시 그리는 중`). */
  retry?: boolean;
}

export interface ChatLine {
  /** React key. Initial lines use the server message id; progress lines are client-only. */
  id: string;
  /**
   * card: 진행 카드 · progress: AI 안내(say) · summary/warning: 차례 끝 칩(warning 은 `주의 N` 하나).
   * system: 안내 글(차례 밖이면 가운데 작은 글).
   * handoff: 질문 세션의 `구성도 대화로 보내기` 버튼. text 는 넘길 사용자 글.
   * clarify: 그리기 전에 되묻는 카드. 물은 것은 clarify 에 있다.
   * guide: 학습 차례의 해설 칩(step)·완료 판(done). 글은 guide 에 있다(저장된 meta.guide 를 다시 불러올 때만 생긴다).
   */
  kind: "user" | "assistant" | "system" | "progress" | "error" | "warning" | "card" | "summary" | "handoff" | "clarify" | "guide";
  text: string;
  meta?: MessageMeta;
  /** 같은 값의 줄은 한 AI 메시지로 묶인다(차례 id 또는 assistant 메시지 id). */
  turn?: string;
  /** 시각(ms). AI 메시지 머리 줄에 HH:mm 으로 보인다. */
  at?: number;
  /** kind "card" */
  card?: ProgressCard;
  /** kind "clarify" */
  clarify?: ClarifyQuestion[];
  /** kind "guide" */
  guide?: NonNullable<MessageMeta["guide"]>;
  /** kind "summary": 이 차례가 만든 버전과 바꾼 곳 수. 가장 최근 차례면 `바뀐 곳 보기`·`되돌리기`를 붙인다(ChatPanel turnActions). */
  version?: number | null;
  changed?: number;
}

type DoneEvent = Extract<ChatEvent, { t: "done" }>;

/**
 * 차례를 보낼 곳: 기본 대화(main), 구성도 대화 세션(diagram, sessionId null 이면 새 세션),
 * 또는 노드 질문 세션(ask, sessionId null 이면 새 세션).
 */
export type TurnTarget =
  | { kind: "main" }
  | { kind: "diagram"; sessionId: string | null }
  | { kind: "ask"; nodeId: string; sessionId: string | null };
const MAIN: TurnTarget = { kind: "main" };

/** 보낼 때 덧붙이는 것. choices: 되묻기 카드에서 고른 답(가정 key → 값). */
export interface SendOptions {
  choices?: Record<string, string>;
  /** 입력칸에서 직접 쓴 글이면 true. 거절돼도 되돌릴 수 있는 글이라는 뜻이다(버튼이 만든 글은 되돌리지 않는다). 서버에는 보내지 않는다. */
  restore?: true;
}

export interface UseChatTurnArgs {
  diagramId: string;
  initial: ChatLine[];
  onCommand(cmd: Command): void;
  onDone(e: DoneEvent): void;
  onOpenHistory(): void;
  /**
   * 대화로 재정렬을 요청함(`relayout`): 자동 정렬 메뉴와 같은 동작을 한다. direction 은 서버가 정한 방향 또는 "fit".
   * 방향이 없으면(방향을 싣기 전 옛 이벤트) undefined 로 넘기고, 받는 쪽이 저장된 방향을 쓴다.
   */
  onRelayout?(direction?: ArrangeChoice): void;
  /** The stream ended without `done` (user abort, network cut, error after commands): the saved version may differ from the canvas. */
  onInterrupted?(): void;
  /** 서버가 새 세션(노드 질문·구성도 대화)을 만들었다(`session` 이벤트). */
  onSession?(session: SessionSummary): void;
  /** 세션 차례의 줄은 이 함수로 그 세션에 쌓는다(useSessions.setLines). 기본 대화 줄은 이 훅이 가진다. */
  onSessionLines?(key: SessionKey, update: (lines: ChatLine[]) => ChatLine[]): void;
  /** 학습 차례가 끝난 뒤의 진행 상태(`guide` 이벤트, done 앞). 기본 대화·구성도 대화 차례에서만. */
  onGuide?(view: GuideView): void;
  /**
   * 차례가 시작되기 전에 거절됐다(400·401·404·409). `restore` 로 보낸 글만 불린다. 서버는 글을 저장하지 않았으니 입력칸에 되돌린다.
   * 되돌렸으면 true(내 말풍선을 지운다), 입력칸이 없어 못 되돌렸으면 false(말풍선을 남긴다).
   */
  onRejected?(text: string): boolean;
}

const GENERIC_ERROR = "응답을 받지 못했어요. 다시 시도해 주세요.";
const LOGIN_REQUIRED = "로그인이 필요해요. 다시 로그인해 주세요.";
/** 서버가 차례 전에 거절하는 상태 코드: 이 경우 글은 저장되지 않는다. */
const REJECTED_STATUS = new Set([400, 401, 404, 409]);

let seq = 0;
const nextId = (p: string) => `${p}-${++seq}`;

const isAbort = (e: unknown) => typeof e === "object" && e !== null && (e as { name?: string }).name === "AbortError";

const ANSWER_INTENTS = new Set(["question", "other"]);

export function useChatTurn(args: UseChatTurnArgs) {
  const [lines, setLines] = useState<ChatLine[]>(args.initial);
  const [busy, setBusy] = useState(false);
  /** 도는 차례의 세션. 새 질문 세션은 서버가 id 를 줄 때까지 NEW_SESSION. */
  const [runningKey, setRunningKey] = useState<SessionKey | null>(null);
  /** 도는 차례가 노드 질문이면 true(구성도를 바꾸지 않는다). */
  const [runningAsk, setRunningAsk] = useState(false);
  /** 어느 대화에서든 차례가 남긴 오류 줄 수(AI 서버 상태를 다시 확인하는 계기). */
  const [errors, setErrors] = useState(0);
  const argsRef = useRef(args);
  useEffect(() => {
    argsRef.current = args;
  });
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []); // unmount frees the server lock
  const runningRef = useRef(false);

  const push = useCallback((line: Omit<ChatLine, "id"> & { id?: string }) => {
    setLines((ls) => [...ls, { id: nextId("l"), ...line }]);
  }, []);

  const send = useCallback(
    async (text: string, target: TurnTarget = MAIN, opts: SendOptions = {}) => {
      const trimmed = text.trim();
      if (!trimmed || runningRef.current) return;
      runningRef.current = true;
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      // 질문 세션 차례: 진행 카드·요약·주의 칩 없이 말풍선과 답만 그 세션에 쌓는다. 구성도는 바꾸지 않는다.
      const ask = target.kind === "ask" ? target : null;
      // 구성도 대화 세션 차례: 기본 대화와 똑같이 돌고, 줄만 그 세션에 쌓는다.
      const inSession = target.kind !== "main";
      let key: SessionKey = target.kind === "main" ? "main" : (target.sessionId ?? NEW_SESSION);
      setBusy(true);
      setRunningKey(key);
      setRunningAsk(!!ask);
      const update = (fn: (ls: ChatLine[]) => ChatLine[]) => (inSession ? argsRef.current.onSessionLines?.(key, fn) : setLines(fn));
      const add = (line: Omit<ChatLine, "id"> & { id?: string }) => {
        if (line.kind === "error") setErrors((n) => n + 1);
        update((ls) => [...ls, { id: nextId("l"), ...line }]);
      };
      // 서버 응답 전에 내 말풍선과 진행 카드를 바로 띄운다.
      const turn = nextId("t");
      const at = Date.now();
      const cardId = nextId("c");
      const pushT = (line: Omit<ChatLine, "id" | "turn" | "at">) => add({ ...line, turn, at });
      const userId = nextId("u");
      add({ id: userId, kind: "user", text: trimmed, at });
      if (!ask) add({ id: cardId, kind: "card", text: "", card: { mode: "build", step: "review", changes: 0 }, turn, at });
      const patchCard = (fn: (c: ProgressCard) => ProgressCard) =>
        !ask && update((ls) => ls.map((l) => (l.id === cardId && l.card ? { ...l, card: fn(l.card) } : l)));
      const removeCard = () => !ask && update((ls) => ls.filter((l) => l.id !== cardId));

      let answerId: string | null = null;
      let said = false; // 이 차례에 안내(say) 글이 왔는지
      let gotDone = false;
      let cmds = 0;
      let errored = false;
      let intent: string | null = null;
      let clarified = false; // 그리지 않고 되물은 차례(요약 칩을 두지 않는다)
      /** done 없이 끝남: 그린 게 있으면 중단됨으로 남기고, 없으면 카드를 치운다. */
      const endWithoutDone = (aborted: boolean) => (aborted || cmds > 0 ? patchCard((c) => ({ ...c, end: "aborted" })) : removeCard());
      let warnings: Warning[] = []; // done 앞에 오지만 요약 칩 다음에 둔다
      const pushWarnings = (counts?: WarningCounts) => {
        const chip = warningsChip(warnings, counts);
        if (chip) pushT(chip);
        warnings = [];
      };

      const handle = (ev: ChatEvent) => {
        const a = argsRef.current;
        switch (ev.t) {
          case "session":
            if (!inSession) break;
            key = ev.session.id;
            setRunningKey(key);
            a.onSession?.(ev.session);
            break;
          case "handoff":
            if (ask) pushT({ kind: "handoff", text: ev.text });
            break;
          case "clarify":
            if (ask) break;
            clarified = true;
            pushT({ kind: "clarify", text: "", clarify: ev.questions });
            break;
          case "start":
            intent = ev.intent;
            if (ev.intent && ANSWER_INTENTS.has(ev.intent)) patchCard((c) => ({ ...c, mode: "answer" }));
            break;
          case "status": {
            const p = ev.phase;
            const part = ev.part;
            patchCard((c) =>
              p === "answering"
                ? { ...c, mode: "answer" }
                : { ...c, step: p === "thinking" ? "review" : p, ...(part ? { part } : {}), ...(ev.retry ? { retry: true } : {}) },
            );
            break;
          }
          case "say":
            if (ev.text.trim()) said = true;
            pushT({ kind: "progress", text: ev.text });
            break;
          case "cmd": {
            if (ask) break; // 질문은 구성도를 바꾸지 않는다
            cmds++;
            patchCard((c) => ({ ...c, step: c.step === "review" ? "drawing" : c.step, changes: c.changes + 1 }));
            a.onCommand(ev.cmd);
            break;
          }
          case "answer": {
            if (answerId === null) {
              const id = nextId("a");
              answerId = id;
              update((ls) => [...ls, { id, kind: "assistant", text: ev.delta, turn, at }]);
            } else {
              const id = answerId;
              update((ls) => ls.map((l) => (l.id === id ? { ...l, text: l.text + ev.delta } : l)));
            }
            break;
          }
          case "warnings":
            if (!ask) warnings = ev.items;
            break;
          case "open_history":
            if (!ask) a.onOpenHistory();
            break;
          case "relayout":
            if (!ask) a.onRelayout?.(ev.direction);
            break;
          case "guide":
            if (!ask) a.onGuide?.(ev.view);
            break;
          case "done": {
            gotDone = true;
            if (ask) break; // 버전도 요약도 없다

            if (keepsCard(ev)) {
              const end = ev.status === "aborted" ? "aborted" : "done";
              patchCard((c) => ({ ...c, end, nodes: ev.nodes, edges: ev.edges }));
            } else removeCard();
            const s = clarified ? null : summaryText(ev, answerId !== null || said, intent);
            if (s) pushT({ kind: "summary", text: s, version: ev.version, changed: ev.changed ?? ev.applied });
            pushWarnings(ev.warningCounts);
            a.onDone(ev);
            break;
          }
          case "error":
            errored = true;
            pushT({ kind: "error", text: ev.message || GENERIC_ERROR });
            break;
          default:
            break; // start, skip: nothing to show
        }
      };

      try {
        const base = `/api/diagrams/${encodeURIComponent(argsRef.current.diagramId)}`;
        const body = ask
          ? { nodeId: ask.nodeId, text: trimmed, ...(ask.sessionId ? { sessionId: ask.sessionId } : {}) }
          : target.kind === "diagram"
            ? { text: trimmed, ...(target.sessionId ? { sessionId: target.sessionId } : { newSession: true }) }
            : { text: trimmed };
        // 되묻기에 고른 답은 구성도 대화(기본·세션)에만 싣는다.
        const payload = !ask && opts.choices ? { ...body, choices: opts.choices } : body;
        const res = await fetch(ask ? `${base}/ask` : `${base}/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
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
              /* keep generic */
            }
          }
          removeCard();
          // 서버가 글을 저장하지 않았다. 입력칸에 쓴 글이고 실제로 되돌렸을 때만 내 말풍선을 지운다(입력칸이 없으면 말풍선을 남긴다).
          if (REJECTED_STATUS.has(res.status) && opts.restore && argsRef.current.onRejected?.(trimmed)) {
            update((ls) => ls.filter((l) => l.id !== userId));
          }
          pushT({ kind: "error", text: msg });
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
            return; // malformed line: ignore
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
          endWithoutDone(false);
          if (!errored) pushT({ kind: "error", text: GENERIC_ERROR });
        }
      } catch (e) {
        if (ctrl.signal.aborted || isAbort(e)) {
          if (!gotDone) endWithoutDone(true); // done 뒤의 중단은 완료 카드를 바꾸지 않는다
          pushT({ kind: "system", text: "중단했어요." });
          pushWarnings();
        } else {
          endWithoutDone(false);
          pushT({ kind: "error", text: GENERIC_ERROR });
        }
      } finally {
        runningRef.current = false;
        abortRef.current = null;
        setBusy(false);
        setRunningKey(null);
        setRunningAsk(false);
        if (!ask && !gotDone && (ctrl.signal.aborted || cmds > 0)) argsRef.current.onInterrupted?.();
      }
    },
    [],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);
  /** 기본 대화 줄을 통째로 바꾼다(학습 차례 뒤 저장된 메시지로 다시 그릴 때). */
  const replaceLines = useCallback((next: ChatLine[]) => setLines(next), []);

  return { lines, busy, runningKey, runningAsk, errors, send, stop, pushLine: push, replaceLines };
}
