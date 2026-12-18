
import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import { kindDef } from "@/domain/diagramKinds";
import { GUIDE_LIST, getGuide, guideEnvs } from "@/domain/guides";
import { stepCount } from "@/domain/guides/progress";
import { guideSummary, guideView } from "@/domain/guides/view";
import { courseFromRuns, listGuideRuns } from "@/server/guide/runs";
import { type GuideRunRow, GuidePicker } from "@/ui/guide/GuidePicker";

/** 학습 모드: 주제 고르기와 진행 중·끝낸 학습. 그만둔 학습(quit)은 일반 구성도라 보이지 않는다. */
export default async function Learn() {
  const session = await auth();
  if (!session?.user?.id) return redirectToLogin();
  const runs = await listGuideRuns(session.user.id);
  const rows: GuideRunRow[] = runs.flatMap((r) => {
    const guide = getGuide(r.guideId);
    if (!guide || r.status === "quit") return [];
    const c = stepCount(guideView(r, guide));
    const progress = r.status === "done" ? "완료" : c ? `${c.n} / ${c.total}` : "환경 고르기 전";
    return [{ diagramId: r.diagramId, href: `/p/${r.projectId}/d/${r.diagramId}`, name: r.diagramName, status: r.status, progress, stage: r.stage, kindLabel: kindDef(r.kind).labelKo }];
  });
  rows.sort((a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }));
  const guides = GUIDE_LIST.filter((g) => guideEnvs(g).length > 0);
  // 단계가 둘 이상인 주제는 카드에 단계 줄을 보인다(하나뿐이면 null).
  const courses = Object.fromEntries(guides.map((g) => [g.id, courseFromRuns(g.id, runs)]));
  return <GuidePicker guides={guides.map(guideSummary)} runs={rows} courses={courses} />;
}
