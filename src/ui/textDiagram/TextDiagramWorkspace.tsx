"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { getVersionAction, importTextSampleAction, listVersionsAction, restoreVersionAction } from "@/app/(app)/actions";
import type { ExportBackground } from "@/canvas/exportImage";
import { moveMenuFocus, usePopover } from "@/canvas/usePopover";
import { isTextState, type TextKind } from "@/domain/diagramKinds";
import type { CourseRow } from "@/domain/guides/course";
import type { GuideView } from "@/domain/guides/view";
import type { SessionEventPayload } from "@/server/chat/events";
import styles from "@/ui/app.module.css";
import { Button } from "@/ui/Button";
import { ChatPanel } from "@/ui/chat/ChatPanel";
import { textMessagesToLines } from "@/ui/chat/lines";
import type { MentionInputHandle } from "@/ui/chat/MentionInput";
import type { ChatLine, SendOptions } from "@/ui/chat/useChatTurn";
import { useLlmHealth } from "@/ui/chat/useLlmHealth";
import { NEW_SESSION, type SessionPaging, useSessions } from "@/ui/chat/useSessions";
import { useGuide } from "@/ui/guide/useGuide";
import { HistoryPanel, type VersionRow } from "@/ui/HistoryPanel";
import { MobileTabBar, mobileTabId } from "@/ui/MobileTabBar";
import { PANEL_DEFAULT, PANEL_MAX, PANEL_MIN, PanelResizer } from "@/ui/PanelResizer";
import { ShareDialog } from "@/ui/share/ShareDialog";
import { PANEL_GAP, useShell } from "@/ui/Shell";
import { useRemoteChanges } from "@/ui/useRemoteChanges";

import { CodeTab, type TextError } from "./CodeTab";
import { downloadText, textExportFileName, type TextExportFormat } from "./exportText";
import { renderMermaid } from "./mermaidClient";
import { MermaidView } from "./MermaidView";
import own from "./textDiagram.module.css";
import { TextSamplePicker } from "./TextSamplePicker";
import { useTextTurn } from "./useTextTurn";

export const TEXT_EMPTY_MESSAGE = "어떤 그림인지 대화로 설명하거나, 코드 탭에 Mermaid 글을 붙여 넣어 시작하세요.";
export const TEXT_REMOTE_CHANGED = "다른 곳에서 바뀌었어요";
const LOAD_LATEST = "최신 불러오기";
const LEAVE_CONFIRM = "저장하지 않은 글이 있어요. 이 화면을 떠날까요?";
const DISCARD_CONFIRM = "고치던 글을 버리고 초안을 열까요?";
const OPEN_DRAFT = "코드 탭에서 열기";
const PLACEHOLDER = "그리거나 바꿀 내용을 말해 주세요.";
const CHAT_HINT = "대화로 그림을 그리거나 고칠 수 있어요.";
const NEW_CHAT_HINT = "새 대화예요. 다이어그램은 그대로 이어서 바꾸고, 대화 기록만 따로 쌓여요.";
const VIEWING_REASON = "이전 버전을 보는 중에는 대화할 수 없어요.";
const BACK_TO_LIVE = "현재로 돌아가기";
export const LEARNING_CODE_NOTE = "학습 중에는 코드를 고칠 수 없어요. 학습을 그만두면 고칠 수 있어요.";
/** 학습 중 빈 그림: 코드 탭은 고칠 수 없으니 대화로만 안내한다. */
export const LEARNING_EMPTY_MESSAGE = "오른쪽 학습 카드의 예시처럼 대화로 말해 보세요.";

type TextTab = "대화" | "코드" | "이력";
const TABS: TextTab[] = ["대화", "코드", "이력"];
/** 좁은 화면 아래 탭: 그림과 오른쪽 패널의 세 탭. */
type View = "그림" | TextTab;
const VIEWS: View[] = ["그림", ...TABS];
const PICTURE_ID = "text-picture";
const PANEL_BODY_ID = "text-panel-body";
const tabId = (t: TextTab) => `text-tab-${t}`;

type Mode = { kind: "live" } | { kind: "view"; number: number; text: string };
type Saved = { number: number; text: string };

export interface TextDiagramWorkspaceProps {
  diagramId: string;
  name: string;
  projectName: string;
  kind: TextKind;
  latest: Saved;
  /** 기본 대화의 저장된 줄(textMessagesToLines). */
  initialChat: ChatLine[];
  /** 구성도 대화 세션만(글 다이어그램에는 노드 질문이 없다). */
  initialSessions: SessionEventPayload[];
  initialPaging: SessionPaging;
  /** 이 글 다이어그램의 학습 진행 상태(page 의 liveGuideView). 없으면 일반 글 다이어그램. */
  guide?: GuideView | null;
  /** 이 주제의 학습 과정 줄(단계 카드 머리·완료 판의 다음 단계). 단계가 하나뿐이면 null. */
  course?: CourseRow[] | null;
  /** 빈 글 다이어그램에서 고를 샘플(이 종류의 것만). 글은 서버가 id 로 넣는다. */
  samples?: { id: string; title: string }[];
}

/**
 * Mermaid 종류 다이어그램의 작업 화면: 가운데 그림(MermaidView) + 오른쪽 패널(대화·코드·이력).
 * 그림은 지금 글(코드 탭에서 고치는 중이면 마지막으로 검사를 통과한 글, 이전 버전을 보는 중이면 그 글)을 그린다.
 * 코드 탭은 늘 붙여 두어 탭을 옮겨도 고치던 글이 남는다. 고치는 동안 받은 새 버전은 띠로 알리고, 고르면 불러온다.
 */
export function TextDiagramWorkspace({ diagramId, name, projectName, kind, latest, initialChat, initialSessions, initialPaging, guide: initialGuide = null, course = null, samples = [] }: TextDiagramWorkspaceProps) {
  const router = useRouter();
  const { narrow, sidebarExtent, setLeaveGuard } = useShell();
  const [current, setCurrent] = useState<Saved>(latest);
  // 서버가 더 새 버전을 주면(대화·되돌리기·다른 곳의 변경 뒤 새로 그리기) 받는다.
  if (latest.number > current.number) setCurrent(latest);
  const [mode, setMode] = useState<Mode>({ kind: "live" });
  const live = mode.kind === "live";
  const [tab, setTab] = useState<TextTab>("대화");
  const [shareOpen, setShareOpen] = useState(false);
  const [panelShown, setPanelShown] = useState(false);
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [panelWidth, setPanelWidth] = useState(PANEL_DEFAULT);

  // 코드 탭: 고치는 중(dirty)이면 그때의 저장된 글(frozen)을 기준으로 둔다. 새 버전이 와도 고치던 글은 그대로다.
  const [dirty, setDirty] = useState(false);
  const [frozen, setFrozen] = useState<Saved | null>(null);
  /** 고치는 글 가운데 마지막으로 검사를 통과한 글. 그림이 이것을 그린다. */
  const [preview, setPreview] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ text: string; error?: TextError } | undefined>(undefined);
  /** 코드 탭을 새로 그리는 번호(초안 열기·고치던 글 버리기). */
  const [codeKey, setCodeKey] = useState(0);
  const [svg, setSvg] = useState<string | null>(null);
  /** AI 차례가 새 버전을 저장할 때마다 올린다: 그림 보기가 커진 그림에 다시 맞춘다(사용자가 옮긴 뒤면 그대로). */
  const [fitKey, setFitKey] = useState(0);
  const currentRef = useRef(current);
  currentRef.current = current;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "처리하지 못했어요");
  const loadVersions = useCallback(() => {
    listVersionsAction(diagramId).then((v) => setVersions(v as VersionRow[]), fail);
  }, [diagramId]);
  useEffect(() => loadVersions(), [loadVersions]);
  const refresh = () => {
    router.refresh();
    loadVersions();
  };

  const sessions = useSessions({ diagramId, initial: initialSessions, paging: initialPaging, toLines: textMessagesToLines });
  const mentionRef = useRef<MentionInputHandle>(null);
  // `guide` 이벤트는 차례 훅이 받고 학습 상태는 그 훅의 busy·줄을 쓴다: 서로를 ref 로 잇는다.
  const onGuideRef = useRef<(v: GuideView) => void>(() => {});
  // 멈춘 차례: 서버가 그 뒤에 단계를 마쳤을 수 있다. 같은 사정으로 한 번 더 새로 그린다(인프라 작업 화면과 같다).
  const onInterruptedRef = useRef<() => void>(() => {});
  const interruptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (interruptTimer.current && clearTimeout(interruptTimer.current)), []);
  const turn = useTextTurn(diagramId, {
    initial: initialChat,
    onSaved: (version, text) => {
      setCurrent((c) => (version > c.number ? { number: version, text } : c));
      setFitKey((k) => k + 1);
      refresh();
    },
    // 초안은 그 답 줄의 `코드 탭에서 열기`로 연다(설계 §5.6). 차례가 끝났다고 코드 탭의 글을 덮지 않는다.
    onDraft: () => {},
    onGuide: (v) => onGuideRef.current(v),
    onInterrupted: () => onInterruptedRef.current(),
    onSession: sessions.upsert,
    onSessionLines: sessions.setLines,
    // 차례 전에 거절된 글은 입력칸으로 돌려준다(입력칸이 없으면 말풍선을 남긴다).
    onRejected: (t) => {
      const m = mentionRef.current;
      if (!m) return false;
      m.restore(t);
      return true;
    },
  });
  const guide = useGuide({ diagramId, initial: initialGuide, serverLines: initialChat, busy: turn.busy, replaceLines: turn.replaceLines });
  onGuideRef.current = guide.onEvent;
  onInterruptedRef.current = () => {
    // 학습 차례는 멈춰도 서버가 단계를 마칠 수 있다: 단계 글·해설 칩은 저장된 메시지에만 있어, 새로 그린 저장된 줄로 대화를 바꾼다(늦게 마친 것도 두 번째 새로 그리기에서).
    const reload = () => {
      if (guide.learning) guide.reloadChat();
      refresh();
    };
    reload();
    if (interruptTimer.current) clearTimeout(interruptTimer.current);
    interruptTimer.current = setTimeout(reload, 1500);
  };
  // 처음부터 다시로 새 버전이 생긴다: 이력 탭 목록도 다시 읽는다.
  const restartGuide = async () => {
    const err = await guide.restart();
    if (!err) loadVersions();
    return err;
  };
  const learning = guide.learning;
  const health = useLlmHealth(turn.errors);

  const onDirty = useCallback((d: boolean) => {
    setDirty(d);
    setFrozen((f) => (d ? (f ?? currentRef.current) : null));
    if (!d) setPreview(null);
  }, []);
  const discardEdits = () => {
    setDraft(undefined);
    setCodeKey((k) => k + 1);
    setDirty(false);
    setFrozen(null);
    setPreview(null);
  };

  // 다른 곳(MCP 로 연결한 도구)의 변경: 고치던 글이 없으면 조용히 불러오고, 있으면 띠만 띄운다.
  const remote = useRemoteChanges({
    diagramId,
    version: Math.max(current.number, latest.number),
    paused: () => dirtyRef.current,
    busy: () => turn.busy,
    onVersion: refresh,
    onFlows: () => {},
  });
  /** 고치는 사이 저장된 글이 바뀌었다(AI 차례·되돌리기·다른 곳). */
  const behind = dirty && frozen !== null && current.number > frozen.number;
  const reloadLatest = () => {
    discardEdits();
    if (remote.pending) remote.load();
    else refresh();
  };

  // 고치던 글이 있으면 창 닫기·새로고침과 사이드바 이동 전에 묻는다.
  useEffect(() => {
    if (!dirty) return;
    const onBefore = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBefore);
    setLeaveGuard(() => window.confirm(LEAVE_CONFIRM));
    return () => {
      window.removeEventListener("beforeunload", onBefore);
      setLeaveGuard(null);
    };
  }, [dirty, setLeaveGuard]);

  const showTab = (t: TextTab) => {
    setTab(t);
    setPanelShown(true);
    if (t === "이력") loadVersions();
  };
  const mobileView: View = panelShown ? tab : "그림";
  const chooseView = (v: View) => (v === "그림" ? setPanelShown(false) : showTab(v));

  const run = (fn: () => Promise<void>) => {
    setError(null);
    setWorking(true);
    fn()
      .catch(fail)
      .finally(() => setWorking(false));
  };
  const viewVersion = (n: number) =>
    !turn.busy &&
    run(async () => {
      const state = await getVersionAction(diagramId, n);
      if (!state || !isTextState(state)) return;
      setMode({ kind: "view", number: n, text: state.text });
      setPanelShown(false); // 좁은 화면: 그 버전 그림을 보러 그림 탭으로
    });
  const restore = (n: number) =>
    !turn.busy &&
    run(async () => {
      const r = await restoreVersionAction(diagramId, n);
      if (r && "error" in r) return setError(r.error);
      setMode({ kind: "live" });
      loadVersions();
      guide.onRestored(r?.guide);
      if (r?.text) turn.pushLine({ kind: "system", text: r.text });
    });
  const backToLive = () => setMode({ kind: "live" });
  // 샘플 가져오기: 서버가 새 버전을 만들면 저장된 차례와 같이 새로 그려 받는다(latest 가 더 새로우면 current 를 바꾼다).
  const importSample = (sampleId: string) =>
    run(async () => {
      const r = await importTextSampleAction(diagramId, sampleId);
      if (!r.ok) return setError(r.error);
      refresh();
    });

  const openDraft = (line: ChatLine) => {
    const text = line.meta?.draft;
    if (text === undefined) return;
    if (dirtyRef.current && !window.confirm(DISCARD_CONFIRM)) return;
    setMode({ kind: "live" });
    setDraft({ text, ...(line.meta?.draftError ? { error: line.meta.draftError } : {}) });
    setCodeKey((k) => k + 1);
    setDirty(false);
    setFrozen(null);
    setPreview(null);
    showTab("코드");
  };
  const lineExtra = (l: ChatLine) =>
    l.kind === "assistant" && l.meta?.draft !== undefined ? (
      <Button size="sm" className={own.draftAction} disabled={turn.busy} onClick={() => openDraft(l)}>
        {OPEN_DRAFT}
      </Button>
    ) : null;

  // 대화: 보고 있는 구성도 대화 세션(기본 대화 또는 세션)으로 보낸다.
  const sendChat = (text: string, opts?: SendOptions) => {
    if (!live || turn.busy) return;
    const extra = opts?.restore ? { restore: true as const } : {};
    const key = sessions.active;
    if (key === "main") return void turn.send(text, undefined, extra);
    if (key === NEW_SESSION) {
      sessions.startNewDiagram(text);
      return void turn.send(text, { sessionId: null }, extra);
    }
    const s = sessions.summaryOf(key);
    if (s) sessions.upsert({ ...s, updatedAt: new Date().toISOString() });
    void turn.send(text, { sessionId: key }, extra);
  };
  const newChat = () => {
    if (!live || turn.runningKey === NEW_SESSION) return;
    sessions.startNewDiagram();
    showTab("대화");
  };
  const chatLines = sessions.active === "main" ? turn.lines : sessions.linesOf(sessions.active);
  const activeSummary = sessions.active === "main" ? null : sessions.summaryOf(sessions.active);

  /** 그림에 보이는 글: 이전 버전 보기 → 그 글, 고치는 중 → 마지막으로 검사를 통과한 글, 아니면 저장된 글. */
  const shownText = mode.kind === "view" ? mode.text : dirty && preview !== null ? preview : current.text;
  const exportAs = async (format: TextExportFormat, background: ExportBackground) => {
    const text = shownText;
    // 밝은 바탕은 화면의 어두운 그림에 흰 바탕만 깔면 밝은 글자가 묻힌다: 밝은 색으로 다시 그린다.
    const image = format === "mmd" ? (svg ?? "") : background === "light" ? (await renderMermaid(text, "light")).svg : (svg ?? "");
    await downloadText(image, text, format, background, textExportFileName(projectName, name, format));
  };

  const insetLeft = sidebarExtent + PANEL_GAP;
  const shownPanelWidth = Math.max(PANEL_MIN, Math.min(panelWidth, PANEL_MAX));
  const insetRight = narrow ? PANEL_GAP : PANEL_GAP + shownPanelWidth + PANEL_GAP;
  const code = frozen ?? current;
  // 샘플: 최신 버전의 글이 비어 있고(고치는 중인 글도 없고) 학습 중이 아닐 때만.
  const showSamples = samples.length > 0 && live && !learning && !dirty && current.text.trim() === "";

  return (
    <div
      className={styles.workspace}
      data-workspace=""
      data-mview={panelShown ? "panel" : "canvas"}
      style={{ "--canvas-inset-left": `${insetLeft}px`, "--canvas-inset-right": `${insetRight}px` } as React.CSSProperties}
    >
      <section id={PICTURE_ID} className={styles.center} aria-label={name} {...(narrow ? { role: "tabpanel", "aria-labelledby": mobileTabId("그림") } : {})}>
        {narrow && <h1 className={styles.srOnly}>{name}</h1>}
        {mode.kind === "view" && (
          <div className={styles.banner} role="status">
            <span>{`v${mode.number} 보는 중`}</span>
            <Button size="sm" onClick={backToLive}>
              {BACK_TO_LIVE}
            </Button>
          </div>
        )}
        {(remote.pending || behind) && (
          <div className={`${styles.banner} ${styles.alertBanner}`} role="status">
            <span>{TEXT_REMOTE_CHANGED}</span>
            <Button size="sm" onClick={reloadLatest}>
              {LOAD_LATEST}
            </Button>
          </div>
        )}
        {error && (
          <div className={`${styles.banner} ${styles.alertBanner}`} role="alert">
            {error}
          </div>
        )}
        <div className={styles.canvasWrap}>
          <div className={own.picture}>
            <MermaidView text={shownText} onSvg={setSvg} fitKey={fitKey}>
              <div className={own.empty}>
                <div className={own.emptyBody}>
                  <p>{learning ? LEARNING_EMPTY_MESSAGE : TEXT_EMPTY_MESSAGE}</p>
                  {showSamples && <TextSamplePicker samples={samples} onImport={importSample} disabled={turn.busy || working} />}
                </div>
              </div>
            </MermaidView>
            <div className={own.actions}>
              <button type="button" className={own.exportBtn} onClick={() => setShareOpen(true)}>
                공유 링크
              </button>
              <ExportMenu disabled={!svg || shownText.trim() === ""} onExport={exportAs} />
            </div>
          </div>
          {!narrow && (
            <div className={styles.docTitle}>
              {projectName !== "" && (
                <>
                  <span className={styles.srOnly}>프로젝트 </span>
                  <span className={styles.docProject} title={projectName}>
                    {projectName}
                  </span>
                  <span className={styles.docSep} aria-hidden="true">
                    /
                  </span>
                </>
              )}
              <h1 className={styles.docDiagram} title={name}>
                {name}
              </h1>
            </div>
          )}
        </div>
      </section>
      {!narrow && <PanelResizer width={shownPanelWidth} min={PANEL_MIN} max={PANEL_MAX} defaultWidth={PANEL_DEFAULT} onChange={setPanelWidth} offset={PANEL_GAP} />}
      <div className={styles.panelDock} style={{ "--panel-width": `${shownPanelWidth}px` } as React.CSSProperties}>
        <aside className={styles.panel} aria-label="오른쪽 패널">
          {!narrow && (
            <div className={styles.tabs} role="tablist">
              {TABS.map((t) => (
                <button key={t} type="button" role="tab" id={tabId(t)} aria-selected={tab === t} aria-controls={PANEL_BODY_ID} className={styles.tab} onClick={() => showTab(t)}>
                  {t}
                </button>
              ))}
            </div>
          )}
          <div className={styles.panelBody} role="tabpanel" id={PANEL_BODY_ID} aria-labelledby={narrow ? mobileTabId(tab) : tabId(tab)}>
            {tab === "대화" && (
              <ChatPanel
                lines={chatLines === "loading" ? [] : chatLines}
                loading={chatLines === "loading"}
                busy={turn.busy && turn.runningKey === sessions.active}
                elsewhereBusy={turn.busy && turn.runningKey !== sessions.active}
                onSend={sendChat}
                onStop={turn.stop}
                health={health}
                mentionRef={mentionRef}
                placeholder={PLACEHOLDER}
                emptyHint={activeSummary?.kind === "diagram" ? NEW_CHAT_HINT : CHAT_HINT}
                lineExtra={lineExtra}
                guide={{ view: guide.view, onQuit: guide.quit, onRestart: restartGuide, ...(course ? { course } : {}) }}
                picker={{
                  sessions: sessions.sessions,
                  active: sessions.active,
                  labelOf: () => null,
                  onSelect: sessions.select,
                  pending: sessions.pending,
                  onNew: newChat,
                  newDisabled: !live || learning || turn.runningKey === NEW_SESSION,
                  onRename: sessions.rename,
                  onDelete: sessions.remove,
                  deleteDisabled: turn.busy,
                  more: sessions.more,
                  onMore: sessions.loadMore,
                  diagramGroupLabel: "다이어그램 대화",
                  deleteKeeps: "다이어그램과 버전 이력",
                }}
                {...(live ? {} : { disabledReason: VIEWING_REASON, disabledAction: { label: BACK_TO_LIVE, run: backToLive } })}
              />
            )}
            {/* 이전 버전을 보는 중에는 그 글을 읽기 전용으로 따로 보인다. */}
            {tab === "코드" && mode.kind === "view" && (
              <div className={own.panelPart}>
                <CodeTab key={`view-${mode.number}`} diagramId={diagramId} kind={kind} saved={mode.text} version={mode.number} readOnly onPreview={() => {}} onSaved={() => {}} onDirty={() => {}} />
              </div>
            )}
            {/* 고치던 글이 탭을 옮겨도 남게 코드 탭은 늘 붙여 두고 숨긴다. */}
            <div className={`${own.panelPart} ${learning ? own.learningPart : ""}`} hidden={tab !== "코드" || !live}>
              {learning && (
                <p className={own.learningNote} role="note">
                  {LEARNING_CODE_NOTE}
                </p>
              )}
              <CodeTab
                key={codeKey}
                diagramId={diagramId}
                kind={kind}
                saved={code.text}
                version={code.number}
                {...(draft ? { draft } : {})}
                readOnly={turn.busy || learning}
                onPreview={(t) => {
                  if (t !== null && dirtyRef.current) setPreview(t);
                }}
                onSaved={(version, text) => {
                  setCurrent((c) => (version > c.number ? { number: version, text } : c));
                  // 저장하는 사이 더 고쳤다면(아직 dirty) 기준도 방금 저장한 버전으로 옮긴다: 자기 저장을 "다른 곳에서 바뀜"으로 보지 않게.
                  setFrozen((f) => (f ? { number: version, text } : f));
                  setDraft(undefined);
                  refresh();
                }}
                onDirty={onDirty}
                onLoadLatest={reloadLatest}
              />
            </div>
            {tab === "이력" && <HistoryPanel versions={versions} onView={viewVersion} onRestore={restore} viewing={live ? null : mode.number} disabled={turn.busy || working} />}
          </div>
        </aside>
      </div>
      {shareOpen && createPortal(<ShareDialog diagramId={diagramId} onClose={() => setShareOpen(false)} />, document.body)}
      {narrow && <MobileTabBar<View> views={VIEWS} current={mobileView} onChange={chooseView} controls={(v) => (v === "그림" ? PICTURE_ID : PANEL_BODY_ID)} />}
    </div>
  );
}

const FORMATS: { format: TextExportFormat; label: string }[] = [
  { format: "png", label: "PNG" },
  { format: "svg", label: "SVG" },
  { format: "mmd", label: "Mermaid 글(.mmd)" },
];
const BACKGROUNDS: { background: ExportBackground; label: string }[] = [
  { background: "dark", label: "어둡게" },
  { background: "light", label: "밝게" },
];
const EXPORT_LABEL = "내보내기";
const EXPORT_EMPTY = "그림이 비어 있어 내보낼 것이 없어요.";
const EXPORT_BUSY = "내보내는 중…";
const EXPORT_DONE = "내보냈어요.";
const EXPORT_FAILED = "내보내지 못했어요. 잠시 뒤 다시 해 보세요.";

/** `내보내기 ▾`: 배경(어둡게·밝게)을 고르고 형식(PNG·SVG·글)을 누르면 내려받는다. 그림이 비면 꺼진다. */
function ExportMenu({ disabled, onExport }: { disabled: boolean; onExport(format: TextExportFormat, background: ExportBackground): Promise<void> }) {
  const { open, setOpen, root, trigger } = usePopover('[role="menuitemradio"][aria-checked="true"]');
  const [background, setBackground] = useState<ExportBackground>("dark");
  const [note, setNote] = useState<"busy" | "done" | "failed" | null>(null);
  useEffect(() => {
    if (note !== "done" && note !== "failed") return;
    const t = setTimeout(() => setNote(null), note === "done" ? 2500 : 8000);
    return () => clearTimeout(t);
  }, [note]);
  useEffect(() => {
    if (open && disabled) setOpen(false);
  }, [open, disabled, setOpen]);

  const choose = (format: TextExportFormat) => {
    setOpen(false);
    trigger.current?.focus();
    setNote("busy");
    onExport(format, background).then(
      () => setNote("done"),
      () => setNote("failed"),
    );
  };

  return (
    <div ref={root} className={own.export}>
      <button
        ref={trigger}
        type="button"
        className={own.exportBtn}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        title={disabled ? EXPORT_EMPTY : undefined}
        onClick={() => {
          if (note === "busy") return;
          setOpen((v) => !v);
        }}
      >
        {EXPORT_LABEL}
      </button>
      {open && !disabled && (
        <div className={own.menu} role="menu" aria-label={EXPORT_LABEL} onKeyDown={moveMenuFocus}>
          <div role="group" aria-label="배경" className={own.menuGroup}>
            <div className={own.menuHead} aria-hidden="true">
              배경
            </div>
            {BACKGROUNDS.map((b) => (
              <button key={b.background} type="button" role="menuitemradio" aria-checked={background === b.background} className={own.menuItem} onClick={() => setBackground(b.background)}>
                {b.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="형식" className={own.menuGroup}>
            <div className={own.menuHead} aria-hidden="true">
              형식
            </div>
            {FORMATS.map((f) => (
              <button key={f.format} type="button" role="menuitem" className={own.menuItem} onClick={() => choose(f.format)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {note === "failed" ? (
        <p className={own.exportNote} role="alert">
          {EXPORT_FAILED}
        </p>
      ) : (
        <p className={own.exportNote} role="status">
          {note === "busy" ? EXPORT_BUSY : note === "done" ? EXPORT_DONE : ""}
        </p>
      )}
    </div>
  );
}
