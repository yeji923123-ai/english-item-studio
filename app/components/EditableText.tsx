"use client";

import { useEffect, useRef, useState } from "react";

interface EditableTextProps {
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  inline?: boolean;
  className?: string;
  placeholder?: string;
  /** 읽기 전용 (학생 응시 모드) */
  readOnly?: boolean;
  /** 보기 모드에서 값 대신 렌더링할 내용 (예: 어휘 수준 밑줄 표시) */
  renderDisplay?: (value: string) => React.ReactNode;
}

/**
 * 클릭하면 바로 수정할 수 있는 텍스트.
 * - 한 줄 모드: Enter 저장 / Esc 취소
 * - 여러 줄 모드: Ctrl+Enter 저장 / Esc 취소 / 바깥 클릭 시 저장
 */
export default function EditableText({
  value,
  onChange,
  multiline = false,
  inline = false,
  className = "",
  placeholder = "클릭하여 내용을 입력하세요",
  readOnly = false,
  renderDisplay,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(() => {
    if (editing && ref.current) {
      resize();
      const el = ref.current;
      el.focus({preventScroll:true});
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [editing]);

  const startEdit = () => {
    setDraft(value);
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    if (draft !== value) onChange(draft);
  };

  const cancel = () => {
    setEditing(false);
    setDraft(value);
  };

  const Display = inline ? "span" : "div";

  if (readOnly) {
    return (
      <Display className={`whitespace-pre-wrap px-1.5 py-0.5 ${className}`}>
        {renderDisplay ? renderDisplay(value) : value}
      </Display>
    );
  }

  if (editing) {
    return (
      <textarea
        ref={ref}
        value={draft}
        rows={1}
        onChange={(e) => {
          setDraft(e.target.value);
          resize();
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          } else if (e.key === "Enter" && (!multiline || e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            commit();
          }
        }}
        className={`block min-w-0 w-full resize-none overflow-hidden rounded-md bg-teal-50/60 px-1.5 py-0.5 outline-none ring-2 ring-teal-400 ${className}`}
      />
    );
  }

  return (
    <Display
      role="button"
      tabIndex={0}
      title="클릭하여 수정"
      onClick={startEdit}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startEdit();
        }
      }}
      className={`cursor-text whitespace-pre-wrap rounded-md px-1.5 py-0.5 ring-1 ring-transparent transition hover:bg-amber-50 hover:ring-amber-300 focus-visible:outline-none focus-visible:ring-teal-400 print:hover:bg-transparent print:ring-0 ${className}`}
    >
      {value ? (renderDisplay ? renderDisplay(value) : value) : <span className="text-slate-400">{placeholder}</span>}
    </Display>
  );
}

