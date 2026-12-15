import { expect, test } from "vitest";

import { keepsCard, messagesToLines, summaryText, textMessagesToLines, warningsChip } from "@/ui/chat/lines";

test("reload has no missing-info line (the canvas card shows it)", () => {
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "그려줘", meta: {} },
    { id: "a1", role: "assistant", content: "네", meta: { applied: 1, missing: 3 } },
    { id: "a2", role: "assistant", content: "끝", meta: { applied: 1 } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "그려줘"],
    ["card", ""],
    ["assistant", "네"],
    ["summary", "1곳 바꿨어요"],
    ["card", ""],
    ["assistant", "끝"],
    ["summary", "1곳 바꿨어요"],
  ]);
  expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
});

test("reload collapses a turn's warnings into one 주의 N chip after the summary", () => {
  const w = (id: string, nodeId: string, level: "warn" | "check", text: string) => ({ id, rule: id.split(":")[0], nodeId, level, text, guide: "g" });
  const lines = messagesToLines([
    { id: "a1", role: "assistant", content: "네", meta: { applied: 1, missing: 2, warnings: [w("spof:w", "w", "warn", "1대뿐이에요."), w("db_exposed:d", "d", "check", "보일 수 있어요.")] } },
    { id: "u2", role: "user", content: "다음", meta: { warnings: [w("spof:x", "x", "warn", "무시")] } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["card", ""],
    ["assistant", "네"],
    ["summary", "1곳 바꿨어요"],
    ["warning", "주의 2"],
    ["user", "다음"],
  ]);
  expect(lines[3]!.turn).toBe("a1");
  expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
});

test("reload renders the same structure with a collapsed done card", () => {
  const at = new Date("2026-10-30T09:05:00");
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "쇼핑몰", meta: {}, createdAt: at },
    {
      id: "a1",
      role: "assistant",
      content: "웹 서버를 놓을게요\nDB 를 붙일게요",
      meta: { intent: "structure_change", applied: 5, skipped: 1, version: 2, status: "complete", says: ["웹 서버를 놓을게요", "DB 를 붙일게요"], nodes: 3, edges: 2, missing: 4 },
      createdAt: at,
    },
    { id: "u2", role: "user", content: "뭐야?", meta: {} },
    { id: "a2", role: "assistant", content: "로드밸런서예요", meta: { intent: "question", applied: 0, skipped: 0, version: null, status: "complete", says: [] } },
    { id: "a3", role: "assistant", content: "", meta: { applied: 1, skipped: 0, version: 3, status: "aborted", says: [], nodes: 4, edges: 2 } },
  ]);
  // 살아 있는 차례가 끝난 모양과 같다: 카드 → 안내(say) → 칩(요약).
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "쇼핑몰"],
    ["card", ""],
    ["progress", "웹 서버를 놓을게요"],
    ["progress", "DB 를 붙일게요"],
    ["summary", "5곳 바꿨어요"],
    ["user", "뭐야?"],
    ["assistant", "로드밸런서예요"],
    ["card", ""],
    ["summary", "중단됨 · 1곳 바꿨어요"],
  ]);
  expect(lines[1]!.card).toEqual({ mode: "build", step: "checking", changes: 0, end: "done", nodes: 3, edges: 2 });
  expect(lines[7]!.card).toMatchObject({ end: "aborted" });
  // 한 메시지의 줄은 한 차례로 묶이고 시각을 가진다.
  expect(lines.slice(1, 5).every((l) => l.turn === "a1" && l.at === at.getTime())).toBe(true);
  expect(lines[0]!.at).toBe(at.getTime());
  expect(lines[6]!.turn).toBe("a2");
  expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
});

test("reload of a layout reply has no 변경 사항이 없어요. chip", () => {
  const text = "구성도를 다시 정렬했어요.";
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "보기 좋게 다시 배치해 줘", meta: {} },
    { id: "a1", role: "assistant", content: text, meta: { intent: "layout", applied: 0, skipped: 0, version: null, status: "complete", says: [text] } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "보기 좋게 다시 배치해 줘"],
    ["progress", text],
  ]);
});

test("reload of a handoff reply keeps the send-to-main line with the user's text", () => {
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "이중화해 줘", meta: {} },
    { id: "a1", role: "assistant", content: "구성을 바꾸려면 구성도 대화에서 말해 주세요.", meta: { intent: "structure_change", handoff: true, says: ["구성을 바꾸려면 구성도 대화에서 말해 주세요."] } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "이중화해 줘"],
    ["progress", "구성을 바꾸려면 구성도 대화에서 말해 주세요."],
    ["handoff", "이중화해 줘"],
  ]);
});

test("handoff button uses meta.handoffText even when no user row is in the window", () => {
  const lines = messagesToLines([
    { id: "a1", role: "assistant", content: "구성을 바꾸려면 구성도 대화에서 말해 주세요.", meta: { handoff: true, handoffText: "WAS 추가해 줘", says: ["구성을 바꾸려면 구성도 대화에서 말해 주세요."] } },
  ]);
  const h = lines.find((l) => l.kind === "handoff");
  expect(h?.text).toBe("WAS 추가해 줘");
});

test("old handoff rows fall back to the preceding user text; with neither there is no button", () => {
  const meta = { handoff: true as const, says: ["안내"] };
  const withUser = messagesToLines([
    { id: "u1", role: "user", content: "추가해 줘", meta: {} },
    { id: "a1", role: "assistant", content: "안내", meta },
  ]);
  expect(withUser.find((l) => l.kind === "handoff")?.text).toBe("추가해 줘");
  const none = messagesToLines([{ id: "a1", role: "assistant", content: "안내", meta }]);
  expect(none.some((l) => l.kind === "handoff")).toBe(false);
  expect(none.map((l) => l.text)).toContain("안내");
});

test("an empty handoffText falls back to the preceding user text", () => {
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "추가해 줘", meta: {} },
    { id: "a1", role: "assistant", content: "안내", meta: { handoff: true, handoffText: "", says: ["안내"] } },
  ]);
  expect(lines.find((l) => l.kind === "handoff")?.text).toBe("추가해 줘");
});

test("summary: nothing applied but commands skipped says the reply could not be read", () => {
  const msg = "요청을 반영하지 못했어요. 다시 말해 주세요.";
  expect(summaryText({ version: null, status: "complete", applied: 0, skipped: 1 }, false, "missing_info_answer")).toBe(msg);
  expect(summaryText({ version: null, status: "complete", applied: 0, skipped: 0 }, false, "missing_info_answer")).toBe("변경 사항이 없어요.");
  expect(summaryText({ version: null, status: "complete", applied: 0, skipped: 2 }, false, "layout")).toBeNull();
  // 건너뛴 수는 보이지 않고, 바꾼 곳 수만 쉬운 말로 보인다.
  expect(summaryText({ version: 2, status: "complete", applied: 4, skipped: 35, nodes: 12, edges: 15 }, false)).toBe("4곳 바꿨어요");
  expect(summaryText({ version: 2, status: "aborted", applied: 0, skipped: 3 }, false)).toBe("중단됨 · 바꾼 곳이 없어요");
  expect(summaryText({ version: 3, status: "complete", applied: 0, skipped: 2, nodes: 5, edges: 4 }, false)).toBe("바꾼 곳이 없어요");
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "IP는 10.0.2.11", meta: {} },
    { id: "a1", role: "assistant", content: "", meta: { intent: "missing_info_answer", applied: 0, skipped: 1, version: null, status: "complete" } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([["user", "IP는 10.0.2.11"], ["summary", msg]]);
});

test("summary: a structure change that changed nothing and wrote nothing says it was not applied", () => {
  const msg = "요청을 반영하지 못했어요. 다시 말해 주세요.";
  const none = { version: null, status: "complete" as const, applied: 0, changed: 0, skipped: 0 };
  expect(summaryText(none, false, "structure_change")).toBe(msg);
  // 구성 변경 차례에 AI 가 글만 내고(예: "경로를 추가합니다.") 아무것도 안 바꿨으면 바꾼 곳이 없다고 알린다.
  expect(summaryText(none, true, "structure_change")).toBe("바꾼 곳이 없어요");
  expect(summaryText({ ...none, skipped: 2 }, true, "structure_change")).toBe("바꾼 곳이 없어요");
  // 다른 의도에서 글을 냈으면 알리지 않는다.
  expect(summaryText({ ...none, skipped: 2 }, true, "missing_info_answer")).toBeNull();
  expect(summaryText(none, true, null)).toBeNull();
  // 질문·답변, 빠진 정보 답, 재정렬 차례는 그대로다.
  expect(summaryText(none, true, "question")).toBeNull();
  expect(summaryText(none, false, "other")).toBe("변경 사항이 없어요.");
  expect(summaryText(none, false, "missing_info_answer")).toBe("변경 사항이 없어요.");
  expect(summaryText(none, false, "layout")).toBeNull();
  expect(summaryText({ ...none, version: 3, applied: 2, changed: 2 }, false, "structure_change")).toBe("2곳 바꿨어요");
});

test("summary: assumptions are applied and versioned but are not counted as changed places", () => {
  const msg = "요청을 반영하지 못했어요. 다시 말해 주세요.";
  const onlyAssumption = { version: 4, status: "complete" as const, applied: 1, changed: 0, skipped: 0, nodes: 50, edges: 60 };
  expect(summaryText(onlyAssumption, false, "structure_change")).toBe(msg);
  expect(keepsCard(onlyAssumption)).toBe(false);
  // 글이 있거나 구성 변경 요청이 아니면 바꾼 곳이 없다고만 보인다.
  expect(summaryText(onlyAssumption, true, "structure_change")).toBe("바꾼 곳이 없어요");
  expect(summaryText(onlyAssumption, false, "missing_info_answer")).toBe("바꾼 곳이 없어요");
  // 가정 + 노드 둘: 바꾼 곳은 둘.
  const mixed = { ...onlyAssumption, applied: 3, changed: 2 };
  expect(summaryText(mixed, false, "structure_change")).toBe("2곳 바꿨어요");
  expect(keepsCard(mixed)).toBe(true);
  // 옛 메시지(changed 없음)는 applied 로 센다.
  expect(summaryText({ version: 2, status: "complete", applied: 4, skipped: 0 }, false, "structure_change")).toBe("4곳 바꿨어요");
  // 다시 불러와도 같다.
  const reload = (meta: Record<string, unknown>, content = "") =>
    messagesToLines([
      { id: "u1", role: "user", content: "모든 DB 를 이중화해 줘", meta: {} },
      { id: "a1", role: "assistant", content, meta: { intent: "structure_change", skipped: 0, status: "complete", nodes: 50, edges: 60, ...meta } },
    ]).map((l) => [l.kind, l.text]);
  expect(reload({ applied: 1, changed: 0, version: 4 })).toEqual([["user", "모든 DB 를 이중화해 줘"], ["summary", msg]]);
  // 안내 한 줄만 내고 멈춘 차례는 바꾼 곳이 없다고 알린다(2026-11-11 사용자 결정, 11-03 결정을 바꿈).
  expect(reload({ applied: 0, changed: 0, version: null, says: ["DB 를 이중화합니다."] }, "DB 를 이중화합니다.")).toEqual([
    ["user", "모든 DB 를 이중화해 줘"],
    ["progress", "DB 를 이중화합니다."],
    ["summary", "바꾼 곳이 없어요"],
  ]);
});

test("old messages without changed render exactly as before", () => {
  const old = { intent: "structure_change", applied: 0, skipped: 0, version: null, status: "complete" as const };
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "DB 이중화", meta: {} },
    { id: "a1", role: "assistant", content: "", meta: old },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([["user", "DB 이중화"], ["summary", "변경 사항이 없어요."]]);
  expect(summaryText({ version: null, status: "complete", applied: 0, skipped: 0 }, false, "structure_change")).toBe("변경 사항이 없어요.");
  // 예전처럼 건너뛴 명령이 있으면 답이 있어도 알린다.
  expect(summaryText({ version: null, status: "complete", applied: 0, skipped: 1 }, true, "missing_info_answer")).toBe("요청을 반영하지 못했어요. 다시 말해 주세요.");
  // 새 차례(changed 있음)만 새 규칙.
  expect(summaryText({ version: null, status: "complete", applied: 0, changed: 0, skipped: 0 }, false, "structure_change")).toBe("요청을 반영하지 못했어요. 다시 말해 주세요.");
});

test("summary mentions 흐름 1개 바꿨어요", () => {
  // 구성과 흐름을 함께 바꾼 차례
  expect(summaryText({ version: 2, status: "complete", applied: 3, changed: 2, flows: 1, skipped: 0, nodes: 3, edges: 2 }, false, "structure_change")).toBe(
    "2곳 바꿨어요 · 흐름 1개 바꿨어요",
  );
  // 흐름만 바꾼 차례: 버전이 없어도 반영 못 함·변경 없음으로 보이지 않는다.
  expect(summaryText({ version: null, status: "complete", applied: 1, changed: 0, flows: 1, skipped: 0, nodes: 3, edges: 2 }, false, "structure_change")).toBe(
    "흐름 1개 바꿨어요",
  );
  expect(summaryText({ version: null, status: "complete", applied: 2, changed: 0, flows: 2, skipped: 1 }, false)).toBe("흐름 2개 바꿨어요");
  // 다시 불러와도 같다(meta.flows).
  const lines = messagesToLines([
    { id: "a1", role: "assistant", content: "", meta: { intent: "structure_change", applied: 1, changed: 0, flows: 1, skipped: 0, version: null, status: "complete", says: [], nodes: 3, edges: 2 } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([["summary", "흐름 1개 바꿨어요"]]);
});

test("reloaded summary lines carry the turn's version and changed count (for 바뀐 곳 보기 · 되돌리기)", () => {
  const lines = messagesToLines([
    { id: "a1", role: "assistant", content: "네", meta: { version: 3, applied: 4, changed: 2, nodes: 5, edges: 4 } },
    { id: "a2", role: "assistant", content: "옛 답", meta: { version: 2, applied: 1 } },
  ]);
  const sums = lines.filter((l) => l.kind === "summary");
  expect(sums.map((l) => [l.version, l.changed])).toEqual([[3, 2], [2, 1]]);
});

test("warning chip shows new, resolved and all-now counts; nothing when warnings did not change", () => {
  const text = (fresh: number, resolved: number, now: number) => warningsChip([], { fresh, resolved, now })?.text ?? null;
  expect(text(2, 0, 6)).toBe("새 주의 2 · 남은 주의 6");
  expect(text(0, 4, 2)).toBe("주의 4 해결 · 남은 주의 2");
  expect(text(0, 2, 0)).toBe("주의 2 해결 · 남은 주의 0");
  expect(text(1, 2, 5)).toBe("새 주의 1 · 주의 2 해결 · 남은 주의 5");
  expect(text(0, 0, 3)).toBeNull();
  expect(warningsChip([], { fresh: 2, resolved: 0, now: 6 })?.kind).toBe("warning");
  // 옛 메시지(수 없음)는 예전처럼 새 경고 수만.
  const w = { id: "spof:w", rule: "spof", nodeId: "w", level: "warn" as const, text: "t", guide: "g" };
  expect(warningsChip([w])?.text).toBe("주의 1");
});

test("reloaded messages use saved warning counts for the chip", () => {
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "방화벽 거치게 해 줘", meta: {} },
    { id: "a1", role: "assistant", content: "", meta: { intent: "structure_change", applied: 8, changed: 8, skipped: 0, version: 4, status: "complete", warnings: [], warningCounts: { fresh: 0, resolved: 4, now: 2 } } },
  ]);
  expect(lines.find((l) => l.kind === "warning")?.text).toBe("주의 4 해결 · 남은 주의 2");
});

test("예전에 저장된 되돌리기 안내 줄은 조사를 고쳐 보인다", () => {
  const lines = messagesToLines([{ id: "m1", role: "system", content: "v6로 되돌림 (새 버전 v9)", meta: {} }]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([["system", "v6으로 되돌림 (새 버전 v9)"]]);
});

test("messagesToLines keeps meta.guide", () => {
  const notes = [{ kind: "net" as const, text: "DMZ 는 처음 받는 구역이에요." }];
  const lines = messagesToLines([
    { id: "u1", role: "user", content: "방화벽 넣어 줘", meta: {} },
    { id: "a1", role: "assistant", content: "방화벽을 넣었어요.", meta: { guide: { kind: "step", step: 1, notes }, says: ["방화벽을 넣었어요."], applied: 2, changed: 2, skipped: 0, version: 3, status: "complete", nodes: 2, edges: 1 } },
    { id: "a2", role: "assistant", content: "다 만들었어요.", meta: { guide: { kind: "done", outro: "다 만들었어요.", otherEnv: [{ from: "NAS", to: "S3" }], rebuild: ["cloud"] }, says: ["다 만들었어요."], applied: 0, changed: 0, skipped: 0, version: null, status: "complete" } },
    { id: "a3", role: "assistant", content: "이번에는 두 대로 해요.", meta: { guide: { kind: "miss", step: 2 }, says: ["이번에는 두 대로 해요."], applied: 0, changed: 0, skipped: 0, version: null, status: "complete" } },
    { id: "a4", role: "assistant", content: "다음 단계예요.", meta: { guide: { kind: "step", step: 2 }, says: ["다음 단계예요."], applied: 1, changed: 1, skipped: 0, version: 4, status: "complete" } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "방화벽 넣어 줘"],
    ["card", ""],
    ["progress", "방화벽을 넣었어요."],
    ["guide", ""],
    ["summary", "2곳 바꿨어요"],
    // 완료 글(outro)은 완료 판이 보이므로 안내 줄로 따로 두지 않는다. 요약 칩도 없다.
    ["guide", ""],
    ["progress", "이번에는 두 대로 해요."],
    ["card", ""],
    ["progress", "다음 단계예요."],
    ["summary", "1곳 바꿨어요"],
  ]);
  const [step, done] = lines.filter((l) => l.kind === "guide");
  expect(step).toMatchObject({ id: "a1-guide", turn: "a1", guide: { kind: "step", step: 1, notes } });
  expect(done).toMatchObject({ id: "a2-guide", turn: "a2", guide: { kind: "done", outro: "다 만들었어요.", otherEnv: [{ from: "NAS", to: "S3" }], rebuild: ["cloud"] } });
  expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
});

test("textMessagesToLines: 학습 단계 글은 답 줄 뒤에 해설 칩 줄, 완료 글은 완료 판 줄만 둔다", () => {
  const notes = [{ kind: "flow" as const, text: "대화에 나오는 쪽이에요." }];
  const lines = textMessagesToLines([
    { id: "u1", role: "user", content: "고객이 주문해", meta: {} },
    { id: "a1", role: "assistant", content: "주문 흐름을 그렸어요.", meta: { guide: { kind: "step", step: 1, notes }, says: ["주문 흐름을 그렸어요."], version: 2 } },
    { id: "a2", role: "assistant", content: "수고했어요.", meta: { guide: { kind: "done", outro: "수고했어요." }, says: ["수고했어요."] } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["user", "고객이 주문해"],
    ["assistant", "주문 흐름을 그렸어요."],
    ["guide", ""],
    ["guide", ""],
  ]);
  expect(lines[2]?.guide).toMatchObject({ kind: "step", notes });
  expect(lines[3]?.guide).toMatchObject({ kind: "done", outro: "수고했어요." });
});

test("textMessagesToLines: 단계 열기(stage)·안 맞음(miss)·그만둠(quit) 글은 보통 답 줄이다", () => {
  const lines = textMessagesToLines([
    { id: "a1", role: "assistant", content: "시작해 볼까요.", meta: { guide: { kind: "stage" }, says: ["시작해 볼까요."] } },
    { id: "a2", role: "assistant", content: "조금 달라요.", meta: { guide: { kind: "miss", step: 1 }, says: ["조금 달라요."] } },
    { id: "a3", role: "assistant", content: "그만뒀어요.", meta: { guide: { kind: "quit", step: 2 } } },
  ]);
  expect(lines.map((l) => [l.kind, l.text])).toEqual([
    ["assistant", "시작해 볼까요."],
    ["assistant", "조금 달라요."],
    ["assistant", "그만뒀어요."],
  ]);
});
