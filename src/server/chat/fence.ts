const OPEN = "```mermaid";

/** 줄이 (앞 공백 뒤) ```mermaid + 공백뿐이면 여는 줄. */
function isOpenLine(line: string): boolean {
  const rest = line.trimStart().toLowerCase();
  return rest.startsWith(OPEN) && rest.slice(OPEN.length).trim() === "";
}

/** 아직 여는 줄이 될 수 있는 줄(여는 줄의 앞부분 또는 여는 줄 자체)인가. */
function mayBecomeOpen(line: string): boolean {
  const rest = line.trimStart().toLowerCase();
  return rest.length <= OPEN.length ? OPEN.startsWith(rest) : isOpenLine(line);
}

const stripCr = (s: string) => (s.endsWith("\r") ? s.slice(0, -1) : s);

/**
 * 답 글을 흘려 받으며 ```mermaid 블록 앞의 글만 onProse 로 넘긴다. 블록이 열린 뒤 글은 넘기지 않는다.
 * 줄 단위로 판단한다. 여는 줄이 될 수 있는 줄머리(백틱·`mer…`)는 다음 조각까지 붙들었다가 넘긴다.
 * onOpen 은 여는 줄을 알아챈 때 한 번 부른다(진행 표시를 "그리는 중"으로 바꾸는 데 쓴다).
 */
export function createFenceSplitter(onProse: (delta: string) => void, onOpen?: () => void): {
  push(chunk: string): void;
  /** block: 없으면 null. 닫는 ``` 가 없으면 열린 뒤 끝까지(closed: false). */
  end(): { prose: string; block: string | null; closed: boolean };
} {
  let mode: "prose" | "block" | "done" = "prose";
  let prose = "";
  // prose 모드: 붙들고 있는 줄머리, 그리고 이 줄을 이미 내보냈는지
  let held = "";
  let flushed = false;
  // block 모드
  const blockLines: string[] = [];
  let cur = "";
  let opened = false;
  let closed = false;

  const emit = (s: string) => {
    if (s === "") return;
    prose += s;
    onProse(s);
  };

  const open = () => {
    mode = "block";
    opened = true;
    onOpen?.();
  };

  const feedProse = (ch: string) => {
    if (ch === "\n") {
      if (!flushed && isOpenLine(held)) open();
      else emit(held + "\n");
      held = "";
      flushed = false;
    } else if (flushed) emit(ch);
    else {
      held += ch;
      if (!mayBecomeOpen(held)) {
        emit(held);
        held = "";
        flushed = true;
      }
    }
  };

  const feedBlock = (ch: string) => {
    if (ch !== "\n") {
      cur += ch;
      return;
    }
    const line = stripCr(cur);
    cur = "";
    if (line.trim() === "```") {
      closed = true;
      mode = "done";
    } else blockLines.push(line);
  };

  return {
    push(chunk) {
      for (const ch of chunk) {
        if (mode === "prose") feedProse(ch);
        else if (mode === "block") feedBlock(ch);
      }
    },
    end() {
      if (mode === "prose") {
        if (!flushed && isOpenLine(held)) open();
        else emit(held);
        held = "";
      }
      if (mode === "block" && cur !== "") {
        // 마지막 줄에 줄바꿈이 없이 끝난 경우
        if (stripCr(cur).trim() === "```") closed = true;
        else blockLines.push(stripCr(cur));
      }
      mode = "done";
      return {
        prose: prose.replace(/\r\n?/g, "\n").trim(),
        block: opened ? blockLines.join("\n") : null,
        closed,
      };
    },
  };
}
