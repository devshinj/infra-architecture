import { useEffect } from "react";

import type { ArrangeChoice, LayoutDirection } from "@/domain/layoutRequest";

import { moveMenuFocus, usePopover } from "./usePopover";

/** 버튼·메뉴 이름. */
export const ARRANGE_LABEL = "자동 정렬";
const FIT_LABEL = "화면에 맞게";
const DIRECTIONS: { direction: LayoutDirection; label: string }[] = [
  { direction: "down", label: "위→아래" },
  { direction: "right", label: "왼쪽→오른쪽" },
];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const IconArrange = () => (
  <svg className="canvas__tool-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false" {...stroke}>
    <rect x="2" y="2" width="5" height="4" rx="1" />
    <rect x="9" y="2" width="5" height="4" rx="1" />
    <rect x="5.5" y="10" width="5" height="4" rx="1" />
    <path d="M4.5 6v2h7V6M8 8v2" />
  </svg>
);
const IconChevron = () => (
  <svg className="canvas__tool-chevron" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" focusable="false" {...stroke}>
    <path d="M1.5 3 4 5.5 6.5 3" />
  </svg>
);
const IconCheck = () => (
  <svg className="canvas__arrange-check" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false" {...stroke}>
    <path d="M2.5 6.2 5 8.5l4.5-5" />
  </svg>
);

export interface ArrangeMenuProps {
  /** 지금 배치 방향: 그 항목에 표시를 단다. */
  direction: LayoutDirection;
  /** 정렬할 수 없는 곳(이력 보기·비교)에서 참. */
  disabled: boolean;
  /** 도구 모음이 아이콘만 보일 때 참: 이름을 툴팁(title)으로 준다. */
  compact?: boolean;
  onChoose(choice: ArrangeChoice): void;
}

/**
 * `자동 정렬 ▾`: 화면에 맞게 / 위→아래 / 왼쪽→오른쪽. 모양·키보드는 `이미지 저장 ▾`(ExportMenu)와 같다.
 * 두 방향은 하나만 고르는 항목(menuitemradio)이라 지금 방향에 표시가 붙고, 화면에 맞게는 그때그때 고르는 동작이라 표시가 없다.
 */
export function ArrangeMenu({ direction, disabled, compact = false, onChoose }: ArrangeMenuProps) {
  const { open, setOpen, root, trigger } = usePopover('[role="menuitem"], [role="menuitemradio"]');
  // 메뉴가 열린 채 버튼이 막히면(이력 보기로 바뀜) 메뉴를 닫는다.
  useEffect(() => {
    if (open && disabled) setOpen(false);
  }, [open, disabled, setOpen]);

  const choose = (choice: ArrangeChoice) => {
    setOpen(false);
    trigger.current?.focus();
    onChoose(choice);
  };

  return (
    <div ref={root} className="canvas__view">
      <button
        ref={trigger}
        type="button"
        className="canvas__tool"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        title={compact ? ARRANGE_LABEL : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <IconArrange />
        <span>{ARRANGE_LABEL}</span>
        <IconChevron />
      </button>
      {open && !disabled && (
        <div className="canvas__pop canvas__arrange-menu" role="menu" aria-label={ARRANGE_LABEL} onKeyDown={moveMenuFocus}>
          <button type="button" role="menuitem" className="canvas__export-item" onClick={() => choose("fit")}>
            <span className="canvas__arrange-check" aria-hidden="true" />
            {FIT_LABEL}
          </button>
          <div className="canvas__arrange-sep" role="separator" />
          {DIRECTIONS.map((d) => (
            <button
              key={d.direction}
              type="button"
              role="menuitemradio"
              aria-checked={d.direction === direction}
              className="canvas__export-item"
              onClick={() => choose(d.direction)}
            >
              {d.direction === direction ? <IconCheck /> : <span className="canvas__arrange-check" aria-hidden="true" />}
              {d.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
