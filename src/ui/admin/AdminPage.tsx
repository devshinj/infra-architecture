"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import {
  createAccountAction,
  deleteInvitedAction,
  listAdminActionsAction,
  listUsersAction,
  sendPasswordMailAction,
  setAdminAction,
  setSuspendedAction,
  unlockUserAction,
  type AdminActionDto,
  type AdminResult,
  type AdminUserDto,
} from "@/app/(app)/admin/actions";
import type { AdminActionKind } from "@/db/schema";
import { Button } from "@/ui/Button";

import { type Dialog, DialogView, GENERIC_ERROR, RowMenu, type RowMenuItem } from "../dialogs";
import styles from "./AdminPage.module.css";

/** 화면에 한 번에 보이는 최대 사용자 수(서버 listUsers 의 한도와 같다). */
const LIST_MAX = 200;

const MAIL_COPY = {
  sent: "메일을 보냈어요",
  no_mail_server: "메일 서버가 없어 보내지 못했어요",
  failed: "메일을 보내지 못했어요. 잠시 후 다시 해 주세요",
} as const;
type Mail = keyof typeof MAIL_COPY;

const ACTION_LABELS: Record<AdminActionKind, string> = {
  grant_admin: "관리자로 지정",
  revoke_admin: "관리자 해제",
  suspend: "멈춤",
  unsuspend: "멈춤 풀기",
  unlock: "잠김 풀기",
  send_reset: "재설정 메일 보냄",
  send_invite: "초대 메일 보냄",
  create_account: "계정 만듦",
  delete_invited: "초대 중 계정 지움",
};

// 서버와 브라우저의 시간대가 달라도 같은 글자가 나오게 한국 시간으로 고정한다.
const stamp = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
const when = (iso: string) => stamp.format(new Date(iso));
const day = (iso: string) => when(iso).slice(0, 10);

type MenuAction = "suspend" | "unsuspend" | "unlock" | "mail" | "makeAdmin" | "revokeAdmin" | "delete";

function menuItems(u: AdminUserDto, self: boolean): RowMenuItem<MenuAction>[] {
  const list: RowMenuItem<MenuAction>[] = [];
  if (!self) list.push(u.suspended ? { action: "unsuspend", label: "멈춤 풀기" } : { action: "suspend", label: "멈추기" });
  if (u.locked) list.push({ action: "unlock", label: "잠김 풀기" });
  list.push({ action: "mail", label: u.hasPassword ? "재설정 메일 보내기" : "초대 메일 다시 보내기" });
  if (u.isAdmin) {
    if (!self) list.push({ action: "revokeAdmin", label: "관리자 해제" });
  } else list.push({ action: "makeAdmin", label: "관리자로 지정" });
  if (!u.hasPassword) list.push({ action: "delete", label: "지우기", danger: true });
  return list;
}

export function AdminPage({
  selfId,
  initialUsers,
  initialTotal,
  initialActions,
}: {
  selfId: string;
  initialUsers: AdminUserDto[];
  initialTotal: number;
  initialActions: AdminActionDto[];
}) {
  const [users, setUsers] = useState(initialUsers);
  const [total, setTotal] = useState(initialTotal);
  const [actions, setActions] = useState(initialActions);
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const menuBtns = useRef(new Map<string, HTMLButtonElement>());
  const returnFocus = useRef<HTMLElement | null>(null);

  // 줄 메뉴는 바깥을 누르면 닫는다(Esc·방향키는 RowMenu 가 맡는다).
  useEffect(() => {
    if (menu === null) return;
    const onDown = (e: PointerEvent) => {
      const root = (e.target as Element | null)?.closest?.("[data-menu-root]");
      if (root?.getAttribute("data-menu-root") !== menu) setMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menu]);

  /** 사용자 목록과 최근 관리 기록을 다시 읽는다. 오류 문구를 돌려준다. */
  const reload = async (q: string): Promise<string | null> => {
    const [l, a] = await Promise.all([listUsersAction(q), listAdminActionsAction()]);
    if (!l.ok) return l.error;
    if (!a.ok) return a.error;
    setUsers(l.rows);
    setTotal(l.total);
    setActions(a.actions);
    return null;
  };

  /** 줄 동작 하나: 서버 액션을 부르고, 성공하면 목록을 새로 읽는다. 실패 문구를 돌려준다(없으면 성공). */
  const perform = async <T extends object>(call: () => Promise<AdminResult<T>>, done?: (r: T) => string): Promise<string | undefined> => {
    try {
      const r = await call();
      if (!r.ok) return r.error;
      setStatus(done ? done(r) : null);
      return (await reload(applied)) ?? undefined;
    } catch {
      return GENERIC_ERROR;
    }
  };

  const mailCopy = (r: { mail: Mail }) => MAIL_COPY[r.mail];

  const closeDialog = () => {
    setDialog(null);
    const el = returnFocus.current;
    returnFocus.current = null;
    if (el?.isConnected) el.focus();
  };

  const confirm = (d: Omit<Extract<Dialog, { kind: "delete" }>, "kind">, from: HTMLElement | null) => {
    returnFocus.current = from;
    setDialog({ kind: "delete", ...d });
  };

  const act = (a: MenuAction, u: AdminUserDto) => {
    setMenu(null);
    setError(null);
    setStatus(null);
    const from = menuBtns.current.get(u.id) ?? null;
    if (a === "suspend") {
      confirm(
        {
          title: "계정 멈추기",
          message: `‘${u.username}’ 계정을 멈출까요? 열려 있는 로그인과 MCP 키가 바로 막혀요. 나중에 풀 수 있어요.`,
          submit: "멈추기",
          pendingLabel: "멈추는 중…",
          run: async () => perform(() => setSuspendedAction(u.id, true)),
        },
        from,
      );
    } else if (a === "revokeAdmin") {
      confirm(
        {
          title: "관리자 해제",
          message: `‘${u.username}’ 계정을 관리자에서 뺄까요?`,
          submit: "관리자 해제",
          pendingLabel: "해제하는 중…",
          run: async () => perform(() => setAdminAction(u.id, false)),
        },
        from,
      );
    } else if (a === "delete") {
      confirm(
        {
          title: "초대 중 계정 지우기",
          message: `‘${u.username}’ 계정을 지울까요? 아직 비밀번호를 정하지 않은 계정이라 지워도 남는 데이터는 없어요. 되돌릴 수 없어요.`,
          run: async () => perform(() => deleteInvitedAction(u.id)),
        },
        from,
      );
    } else {
      start(async () => {
        const err =
          a === "unsuspend" ? await perform(() => setSuspendedAction(u.id, false))
          : a === "unlock" ? await perform(() => unlockUserAction(u.id))
          : a === "makeAdmin" ? await perform(() => setAdminAction(u.id, true))
          : await perform(() => sendPasswordMailAction(u.id), mailCopy);
        if (err) setError(err);
        from?.focus();
      });
    }
  };

  const filter = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const q = query.trim();
    start(async () => {
      try {
        const r = await listUsersAction(q);
        if (!r.ok) return setError(r.error);
        setApplied(q);
        setUsers(r.rows);
        setTotal(r.total);
      } catch {
        setError(GENERIC_ERROR);
      }
    });
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setStatus(null);
    start(async () => {
      try {
        const r = await createAccountAction(username, email);
        if (!r.ok) return setCreateError(r.error);
        setStatus(`계정을 만들었어요. ${MAIL_COPY[r.mail]}`);
        setUsername("");
        setEmail("");
        const err = await reload(applied);
        if (err) setError(err);
      } catch {
        setCreateError(GENERIC_ERROR);
      }
    });
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>관리자</h1>
      <p className={styles.lead}>사용자 목록과 계정 관리예요. 남의 비밀번호나 링크는 볼 수 없고, 구성도나 대화 내용도 볼 수 없어요.</p>
      <p className={styles.status} role="status">{status}</p>
      {error && <p className={styles.alert} role="alert">{error}</p>}

      <section className={styles.section} aria-labelledby="admin-users">
        <h2 id="admin-users">사용자</h2>
        <form className={styles.filter} role="search" onSubmit={filter}>
          <label htmlFor="admin-filter">아이디나 이메일로 거르기</label>
          <input id="admin-filter" type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
          <Button type="submit" disabled={pending}>거르기</Button>
        </form>
        {total > LIST_MAX && <p className={styles.meta}>앞 200명만 보여요. 아이디나 이메일로 걸러 주세요</p>}
        {users.length === 0 ? (
          <p className={styles.empty}>맞는 사용자가 없어요</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">아이디</th>
                <th scope="col">이메일</th>
                <th scope="col">가입일</th>
                <th scope="col">마지막 로그인</th>
                <th scope="col" className={styles.num}>프로젝트</th>
                <th scope="col" className={styles.num}>구성도</th>
                <th scope="col" className={styles.num}>AI 차례(90일)</th>
                <th scope="col">상태</th>
                <th scope="col"><span className={styles.srOnly}>메뉴</span></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <th scope="row" data-label="아이디" className={styles.name}>{u.username}</th>
                  <td data-label="이메일" className={styles.email}>{u.email}</td>
                  <td data-label="가입일">{day(u.createdAt)}</td>
                  <td data-label="마지막 로그인">{u.lastLoginAt ? when(u.lastLoginAt) : "없음"}</td>
                  <td data-label="프로젝트" className={styles.num}>{u.projects}</td>
                  <td data-label="구성도" className={styles.num}>{u.diagrams}</td>
                  <td data-label="AI 차례(90일)" className={styles.num}>{u.aiTurns90d}</td>
                  <td data-label="상태">
                    <span className={styles.badges}>
                      {u.isAdmin && <span className={styles.badge}>관리자</span>}
                      {u.suspended && <span className={styles.badge}>멈춤</span>}
                      {u.locked && <span className={styles.badge}>잠김</span>}
                      {!u.hasPassword && <span className={styles.badge}>비밀번호 없음</span>}
                    </span>
                  </td>
                  <td className={styles.menuCell}>
                    <RowMenu
                      id={u.id}
                      label={`${u.username} 메뉴`}
                      open={menu === u.id}
                      onOpenChange={(v) => setMenu(v ? u.id : null)}
                      buttonRef={(el) => {
                        if (el) menuBtns.current.set(u.id, el);
                        else menuBtns.current.delete(u.id);
                      }}
                      items={menuItems(u, u.id === selfId)}
                      onSelect={(a) => act(a, u)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className={styles.section} aria-labelledby="admin-create">
        <h2 id="admin-create">계정 만들기</h2>
        <form className={styles.form} onSubmit={create}>
          <label>
            아이디
            <input name="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
          </label>
          <label>
            이메일
            <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} required />
          </label>
          <p className={styles.meta}>비밀번호 없이 만들고, 비밀번호를 정하는 링크를 메일로 보내요. 링크는 72시간 동안 쓸 수 있어요.</p>
          {createError && <p className={styles.alert} role="alert">{createError}</p>}
          <div className={styles.actions}>
            <Button type="submit" variant="primary" disabled={pending}>계정 만들기</Button>
          </div>
        </form>
      </section>

      <section className={styles.section} aria-labelledby="admin-log">
        <h2 id="admin-log">최근 관리 기록</h2>
        {actions.length === 0 ? (
          <p className={styles.empty}>아직 기록이 없어요</p>
        ) : (
          <ul className={styles.log}>
            {actions.map((a, i) => (
              <li key={`${a.at}-${i}`}>
                <time dateTime={a.at}>{when(a.at)}</time>
                <span>{a.adminName}</span>
                <span>{a.targetName}</span>
                <span>{ACTION_LABELS[a.action] ?? a.action}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {dialog && <DialogView dialog={dialog} onClose={closeDialog} />}
    </div>
  );
}
