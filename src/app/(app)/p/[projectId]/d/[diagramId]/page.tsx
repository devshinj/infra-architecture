import { notFound } from "next/navigation";

import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import { engineOf, isTextState, type TextKind } from "@/domain/diagramKinds";
import { textSamplesFor } from "@/domain/samples/text";
import { sessionPayload } from "@/server/chat/events";
import { listMessages } from "@/server/chat/messages";
import { listSessionPage } from "@/server/chat/sessions";
import { courseFor } from "@/server/guide/runs";
import { liveGuideView } from "@/server/guide/start";
import { getNetworkKnowledge } from "@/server/network";
import { NotFoundError, getDiagram } from "@/server/projects";
import { SAMPLES } from "@/server/samples";
import { DiagramWorkspace } from "@/ui/DiagramWorkspace";
import { messagesToLines, textMessagesToLines } from "@/ui/chat/lines";
import { TextDiagramWorkspace } from "@/ui/textDiagram/TextDiagramWorkspace";

export default async function DiagramPage({ params }: { params: Promise<{ projectId: string; diagramId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return redirectToLogin();
  const { projectId, diagramId } = await params;
  let d;
  try {
    d = await getDiagram(session.user.id, diagramId);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  if (d.projectId !== projectId) notFound();
  // 글 종류(Mermaid): 망 지식·노드 질문 세션은 쓰지 않는다(학습 상태는 읽는다). 종류와 저장된 모양이 어긋나면 숨기지 않고 오류로 드러낸다.
  if (engineOf(d.kind) === "mermaid") {
    if (!isTextState(d.latest.state)) throw new Error(`diagram ${d.id}: ${d.kind} 종류인데 최신 버전이 글 상태가 아님`);
    const [messages, diagramPage, guide] = await Promise.all([listMessages(d.id, 100), listSessionPage(d.id, "diagram"), liveGuideView(d.id)]);
    const course = guide ? await courseFor(session.user.id, guide.guideId, { diagramId: d.id, status: guide.status }) : null;
    return (
      <TextDiagramWorkspace
        key={d.id}
        diagramId={d.id}
        name={d.name}
        projectName={d.projectName}
        kind={d.kind as TextKind}
        latest={{ number: d.latest.number, text: d.latest.state.text }}
        initialChat={textMessagesToLines(messages)}
        guide={guide}
        course={course}
        samples={textSamplesFor(d.kind as TextKind).map(({ id, title }) => ({ id, title }))}
        initialSessions={diagramPage.items.map(sessionPayload)}
        initialPaging={{
          diagram: { cursor: diagramPage.nextCursor, syncedAt: diagramPage.syncedAt },
          node: { cursor: null, syncedAt: diagramPage.syncedAt },
        }}
      />
    );
  }
  if (isTextState(d.latest.state)) throw new Error(`diagram ${d.id}: 구성도인데 최신 버전이 글 상태임`);
  const latest = { number: d.latest.number, state: d.latest.state };
  const initialChat = messagesToLines(await listMessages(d.id, 100));
  // 대화 고르기는 무리(구성도 대화·노드 질문)마다 최근 50개를 먼저 보이고, 나머지는 `더 보기` 로 불러온다.
  // 망 지식(계정 공통, 처음이면 기본 항목을 넣는다). 못 읽으면 망 종류·연결 방식 예상 없이 지금처럼 보인다.
  const userId = session.user.id;
  // 학습 상태: 대본이 없어졌거나 단계가 범위를 넘은 학습은 여기서 quit 로 바뀌어 일반 구성도로 열린다.
  const [diagramPage, nodePage, knowledge, guide] = await Promise.all([
    listSessionPage(d.id, "diagram"),
    listSessionPage(d.id, "node"),
    getNetworkKnowledge(userId).catch((err) => {
      console.error("diagram page network knowledge failed", err);
      return null;
    }),
    liveGuideView(d.id),
  ]);
  const course = guide ? await courseFor(userId, guide.guideId, { diagramId: d.id, status: guide.status }) : null;
  const initialSessions = [...diagramPage.items, ...nodePage.items].map(sessionPayload);
  const initialPaging = {
    diagram: { cursor: diagramPage.nextCursor, syncedAt: diagramPage.syncedAt },
    node: { cursor: nodePage.nextCursor, syncedAt: nodePage.syncedAt },
  };
  return (
    <DiagramWorkspace
      key={d.id}
      diagramId={d.id}
      name={d.name}
      projectName={d.projectName}
      latest={latest}
      initialPinned={d.pinnedPositions ?? {}}
      initialDirection={d.layoutDirection}
      samples={SAMPLES}
      initialChat={initialChat}
      initialSessions={initialSessions}
      initialPaging={initialPaging}
      knowledge={knowledge}
      guide={guide}
      course={course}
    />
  );
}
