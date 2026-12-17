import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { kindDef } from "@/domain/diagramKinds";
import { RECEIVED_PROJECT_NAME, SHARE_MESSAGES } from "@/domain/share";
import { withNext } from "@/server/auth/next";
import { listProjects } from "@/server/projects";
import { previewShareLink } from "@/server/share";
import { ReceiveShare } from "@/ui/share/ReceiveShare";
import { expiresText, summaryText } from "@/ui/share/receiveText";
import { buttonClassName } from "@/ui/Button";
import styles from "@/ui/share/share.module.css";

/** 공유 링크 받는 화면. 미리보기만 읽고 아무것도 쓰지 않는다. 받기는 단추를 눌러야 일어난다. */
export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const session = await auth();
  const uid = session?.user?.id;
  const { token } = await params;
  if (!uid) redirect(withNext("/login", `/share/${token}`));
  const preview = await previewShareLink(token);
  if (!preview) {
    return (
      <div className={styles.receive}>
        <section className={styles.sheet}>
          <h1>받을 수 없는 링크예요</h1>
          <p>{SHARE_MESSAGES.unusable}</p>
          <Link href="/" {...buttonClassName({ variant: "primary" })}>
            내 구성도로
          </Link>
        </section>
      </div>
    );
  }
  const all = await listProjects(uid);
  const isReceived = (n: string) => n.toLowerCase() === RECEIVED_PROJECT_NAME.toLowerCase();
  return (
    <ReceiveShare
      token={token}
      title={`${preview.name} (${kindDef(preview.kind).labelKo})`}
      sender={preview.senderName}
      summary={summaryText(preview.kind, preview.counts)}
      expires={expiresText(preview.expiresAt)}
      receivedExists={all.some((p) => isReceived(p.name))}
      projects={all.filter((p) => !isReceived(p.name)).map((p) => ({ id: p.id, name: p.name }))}
    />
  );
}
