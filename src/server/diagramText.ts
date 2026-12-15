import { isTextState, lineSummary, type TextKind } from "@/domain/diagramKinds";
import { checkMessage, type MermaidCheckFail } from "@/domain/mermaidCheck";
import { isLearning, LEARNING_LOCKED_MESSAGE } from "@/server/guide/runs";
import { USER_TURN_LOCK_WAIT_MS, withDiagramLock } from "@/server/chat/lock";
import { validateMermaid } from "@/server/mermaid/validate";
import { getOwnedDiagram, ValidationError } from "@/server/projects";
import { createVersion, getLatestState, StaleVersionError } from "@/server/versions";

export type SaveTextResult =
  | { ok: true; version: number; text: string; unchanged?: true }
  | { ok: false; kind: "invalid"; fail: MermaidCheckFail; message: string }
  | { ok: false; kind: "stale"; latestVersion: number }
  | { ok: false; kind: "busy" }
  | { ok: false; kind: "not_text" }
  | { ok: false; kind: "learning"; message: string };

export const TEXT_STALE_MESSAGE = "다른 곳에서 바뀌었어요. 바뀐 내용을 불러온 뒤 다시 고쳐 주세요.";
export const NOT_TEXT_MESSAGE = "이 다이어그램은 글로 고칠 수 없어요.";

/**
 * 사람이 고친 Mermaid 글을 검사해 새 버전으로 저장한다.
 * 순서: 소유 확인 → 종류 확인 → 문법 검사 → 구성도 잠금 → 최신과 같으면 그대로 → 저장.
 * 소유가 아니면 NotFoundError 를 던진다. 검사에 실패한 글·옛 번호·바쁨은 버전을 만들지 않는다.
 */
export async function saveDiagramText(input: {
  userId: string;
  diagramId: string;
  text: string;
  /** 주면 최신 번호와 다를 때 stale. */
  expectedVersion?: number;
  source: "form" | "mcp";
  via?: "mcp";
  summary?: string;
}): Promise<SaveTextResult> {
  const { userId, diagramId, expectedVersion } = input;
  const diagram = await getOwnedDiagram(userId, diagramId);
  if (diagram.kind === "infra") return { ok: false, kind: "not_text" };

  const check = await validateMermaid(diagram.kind, input.text);
  if (!check.ok) return { ok: false, kind: "invalid", fail: check, message: checkMessage(check, diagram.kind) };
  const text = check.text;

  const locked = await withDiagramLock(
    diagramId,
    async (): Promise<SaveTextResult> => {
      // 잠금 안에서 최신을 다시 읽어 비교한다(검사하는 사이에 바뀌었을 수 있다).
      const latest = await getLatestState(diagramId);
      if (!latest) throw new Error("버전이 없는 다이어그램입니다");
      if (!isTextState(latest.state)) return { ok: false, kind: "not_text" };
      // 학습 중인 글 다이어그램은 사람·MCP 가 글을 바꾸지 못한다(진행 기록과 어긋난다).
      if (await isLearning(diagramId)) return { ok: false, kind: "learning", message: LEARNING_LOCKED_MESSAGE };
      if (expectedVersion !== undefined && latest.number !== expectedVersion) {
        return { ok: false, kind: "stale", latestVersion: latest.number };
      }
      const before = latest.state.text;
      if (before === text) return { ok: true, version: latest.number, text, unchanged: true };
      try {
        const { number } = await createVersion(
          diagramId,
          { format: "mermaid", text },
          {
            source: input.source,
            ...(input.via ? { via: input.via } : {}),
            summary: input.summary ?? lineSummary(before, text),
            expectedLatest: latest.number,
          },
        );
        return { ok: true, version: number, text };
      } catch (err) {
        if (err instanceof StaleVersionError) return { ok: false, kind: "stale", latestVersion: err.latest };
        throw err;
      }
    },
    { waitMs: USER_TURN_LOCK_WAIT_MS },
  );
  return locked.ok ? locked.value : { ok: false, kind: "busy" };
}

/** 글 다이어그램의 최신 글. 구성도면 ValidationError(NOT_TEXT_MESSAGE), 남의 것은 NotFoundError. */
export async function readDiagramText(userId: string, diagramId: string): Promise<{ kind: TextKind; version: number; text: string }> {
  const diagram = await getOwnedDiagram(userId, diagramId);
  if (diagram.kind === "infra") throw new ValidationError(NOT_TEXT_MESSAGE);
  const latest = await getLatestState(diagramId);
  if (!latest || !isTextState(latest.state)) throw new Error("글 상태가 아닙니다");
  return { kind: diagram.kind, version: latest.number, text: latest.state.text };
}
