"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { receiveShareAction } from "@/app/(app)/share/[token]/actions";
import { RECEIVED_PROJECT_NAME } from "@/domain/share";

import { Button } from "../Button";
import { GENERIC_ERROR, isRedirect } from "../dialogs";
import styles from "./share.module.css";

type Props = {
  token: string;
  title: string;
  sender: string;
  summary: string;
  expires: string;
  projects: { id: string; name: string }[];
  receivedExists: boolean;
};

const RECEIVED = "received";

/** 공유 링크로 받은 구성도를 미리 보여 주고, 넣을 프로젝트를 골라 받는다. */
export function ReceiveShare({ token, title, sender, summary, expires, projects, receivedExists }: Props) {
  const [picked, setPicked] = useState(RECEIVED);
  // 고른 프로젝트가 목록에서 사라졌으면(지워져 새로고침됐으면) 「받은 구성도」로 본다.
  const choice = picked === RECEIVED || projects.some((p) => p.id === picked) ? picked : RECEIVED;
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const router = useRouter();

  const receive = () => {
    if (busy) return;
    setError(null);
    // 전환이 끝나기 전(이동이 자리 잡기 전)까지 busy 가 유지돼 두 번 받지 않는다.
    // 성공하면 서버가 새 구성도로 이동시키므로 redirect 는 Next 가 처리한다.
    startTransition(async () => {
      try {
        const r = await receiveShareAction(token, choice === RECEIVED ? { kind: "received" } : { kind: "project", projectId: choice });
        if (r && r.ok === false) {
          setError(r.error);
          // 고른 프로젝트가 사라졌으면 목록을 다시 받아 온다.
          if (r.refresh) {
            setPicked(RECEIVED);
            router.refresh();
          }
        }
      } catch (e) {
        // 성공 이동(redirect)만 Next 가 처리한다. digest 는 모든 서버 오류에 붙으므로 그 밖은 실패로 알린다.
        if (!isRedirect(e)) setError(GENERIC_ERROR);
      }
    });
  };

  return (
    <div className={styles.receive}>
      <section className={styles.sheet} aria-labelledby="receive-title">
        <h1 id="receive-title">구성도 받기</h1>
        <p className={styles.name}>{title}</p>
        <p className={styles.hint}>보낸 사람: {sender}</p>
        <p>{summary}</p>
        <p className={styles.hint}>{expires}</p>
        <label className={styles.field}>
          <span>넣을 프로젝트</span>
          <select value={choice} onChange={(e) => setPicked(e.target.value)} disabled={busy}>
            <option value={RECEIVED}>{receivedExists ? RECEIVED_PROJECT_NAME : `${RECEIVED_PROJECT_NAME} (새로 만들어요)`}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <Button variant="primary" onClick={receive} disabled={busy}>
          받기
        </Button>
      </section>
    </div>
  );
}
