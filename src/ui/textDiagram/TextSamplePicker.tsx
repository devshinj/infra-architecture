"use client";

import { moveMenuFocus, usePopover } from "@/canvas/usePopover";

import own from "./textDiagram.module.css";

/** 빈 글 다이어그램의 `샘플 불러오기` 단추 + 팝오버 목록(캔버스의 SamplePicker 와 같은 말씨·키보드). Esc·바깥 클릭으로 닫고, 고르면 닫으며 가져온다. */
export function TextSamplePicker({ samples, onImport, disabled }: { samples: { id: string; title: string }[]; onImport(id: string): void; disabled: boolean }) {
  const { open, setOpen, root, trigger } = usePopover('[role="menuitem"]');
  return (
    <div ref={root} className={own.samples}>
      <button ref={trigger} type="button" className={own.sampleBtn} aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOpen((v) => !v)}>
        샘플 불러오기
      </button>
      {open && (
        <ul className={own.sampleList} role="menu" aria-label="샘플" onKeyDown={moveMenuFocus}>
          {samples.map((s) => (
            <li key={s.id} role="none">
              <button
                type="button"
                role="menuitem"
                className={own.menuItem}
                onClick={() => {
                  setOpen(false);
                  onImport(s.id);
                }}
              >
                {s.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
