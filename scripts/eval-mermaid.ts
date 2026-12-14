/**
 * 사내 모델(Qwen)이 Mermaid 글을 문법에 맞게 쓰는지 잰다. `npm run eval:mermaid -- --runs 3`.
 * 대화 한 차례와 같은 순서로 돈다: buildTextMessages → Qwen → ```mermaid 블록 꺼내기 → validateMermaid,
 * 틀리면 같은 다시 쓰기 요청으로 최대 MAX_TEXT_RETRIES 번 다시 쓰게 한다.
 * DB 를 쓰지 않고, npm test / CI 에 넣지 않는다. 키·주소는 출력하지 않는다. 통과율은 문턱이 아니다(기록만).
 *
 *   --runs N        요청마다 N 번(기본 3)
 *   --only a,b      이 종류만(sequence, flowchart, class, state, er)
 *   --dump          실패한 답을 그대로 찍는다(원인 조사용)
 */
import { CASES, judgeAnswer, parseArgs, retryFail, summarize, summaryRows, TEXT_KINDS, type FailReason, type RunResult } from "./eval-mermaid-lib";
import { formatTable } from "./smoke-table";

process.env.DATABASE_URL ||= "unused";
process.env.AUTH_SECRET ||= "unused";

const QWEN_TIMEOUT_MS = 180_000;

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  const { llmConfig } = await import("../src/server/llm/config");
  const { createQwenClient } = await import("../src/server/llm/qwen");
  const { createThinkStripper } = await import("../src/server/llm/think");
  const { createFenceSplitter } = await import("../src/server/chat/fence");
  const { buildTextMessages, retryMessage } = await import("../src/server/chat/textPrompt");
  const { validateMermaid } = await import("../src/server/mermaid/validate");
  const { RULES } = await import("../src/server/mermaid/rules");
  // 대화 차례와 같은 다시 쓰기 횟수. 이 모듈은 DB 모듈을 불러오지만 쓰기 전에는 연결하지 않는다.
  const { MAX_TEXT_RETRIES } = await import("../src/server/chat/textTurn");
  type ChatMessage = import("../src/server/llm/qwen").ChatMessage;

  const cfg = llmConfig();
  if (!cfg.qwen) {
    console.log("Qwen 설정 없음(QWEN_API_URL·QWEN_CODER_KEY) — 점검할 수 없어요.");
    return 1;
  }
  const qwen = createQwenClient(cfg.qwen);

  /** 한 번 부른다: think 를 지운 원문과 블록. */
  const call = async (messages: ChatMessage[]) => {
    let raw = "";
    const splitter = createFenceSplitter(() => {});
    const stripper = createThinkStripper((t) => {
      raw += t;
      splitter.push(t);
    });
    await qwen.streamCompletion(messages, { signal: AbortSignal.timeout(QWEN_TIMEOUT_MS), onDelta: (d) => stripper.push(d) });
    stripper.end();
    const r = splitter.end();
    return { raw, block: r.block, closed: r.closed };
  };

  const results: RunResult[] = [];
  const dumps: string[] = [];
  const kinds = args.only ?? TEXT_KINDS;
  for (const kind of kinds) {
    for (const c of CASES[kind]) {
      const current = c.mode === "edit" ? RULES[kind].example : "";
      const base = buildTextMessages({ kind, current, history: [], text: c.text });
      for (let run = 0; run < args.runs; run++) {
        const attempts: (FailReason | null)[] = [];
        let messages = base;
        for (let attempt = 0; ; attempt++) {
          let ans: Awaited<ReturnType<typeof call>>;
          try {
            ans = await call(messages);
          } catch (e) {
            console.error(`\n${kind}/${c.id}: 호출 실패 — ${(e as Error).name}: ${(e as Error).message.split("\n")[0]}`);
            return 1;
          }
          const check = ans.block !== null && ans.closed && ans.block.trim() !== "" ? await validateMermaid(kind, ans.block) : undefined;
          const reason = judgeAnswer(ans, check);
          attempts.push(reason);
          if (reason !== null && args.dump) {
            const detail = check && !check.ok && check.reason === "syntax" ? ` — ${check.message}` : "";
            dumps.push(`----- ${kind}/${c.id} 실행 ${run + 1} 시도 ${attempt + 1}: ${reason}${detail}\n${ans.raw}`);
          }
          const fail = reason === null ? null : retryFail(reason, check);
          if (!fail || attempt >= MAX_TEXT_RETRIES) break;
          messages = [...base, { role: "assistant", content: ans.raw }, retryMessage(fail, kind)];
        }
        results.push({ kind, caseId: c.id, attempts });
        process.stdout.write(attempts.at(-1) === null ? "." : "x");
      }
    }
  }
  process.stdout.write("\n\n");
  console.log(formatTable(["종류", "첫 답 통과", "다시 쓰기 포함 통과", "실패 사유(모든 시도)"], summaryRows(summarize(results))));
  console.log(`\n요청 종류마다 ${kinds.length ? CASES[kinds[0]!].length : 0}개 × ${args.runs}번, 다시 쓰기 최대 ${MAX_TEXT_RETRIES}번`);
  if (args.dump && dumps.length) console.log(`\n실패한 답 ${dumps.length}개\n\n${dumps.join("\n\n")}`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
