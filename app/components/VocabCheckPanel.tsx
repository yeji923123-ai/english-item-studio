"use client";

import { useState } from "react";
import { fetchVocabGlosses } from "../lib/mockData";
import { LEVEL_OPTIONS, type Level, type VocabGloss } from "../lib/types";
import { findDifficultWords, tokenizeWithLevel } from "../lib/vocabLevels";

/* ================================================================
 * 어휘 수준 점검 패널 (출제자 모드 전용)
 * - 학교급 기본 어휘 목록 밖 단어를 빨간 물결 밑줄로 표시
 * - AI로 문맥상 뜻과 수능식 주석(*word: 뜻)을 추천받아 지문에 바로 추가
 * ================================================================ */

/** 주석 줄(*word: 뜻)은 분석 대상에서 제외 */
export const isAnnotationLine = (line: string) => /^\s*\*/.test(line);

export function analysisText(text: string) {
  return text
    .split("\n")
    .filter((l) => !isAnnotationLine(l))
    .join("\n");
}

/** 수준 초과 단어에 빨간 밑줄을 그어 렌더링 */
export function renderHighlighted(
  text: string,
  level: Level,
  extra: Set<string>,
  ignored: Set<string>,
  glossMap: Map<string, VocabGloss>,
) {
  return text.split("\n").map((line, li, arr) => (
    <span key={li}>
      {isAnnotationLine(line)
        ? line
        : tokenizeWithLevel(line, level, extra).map((t, ti) => {
            const key = t.text.toLowerCase();
            if (!extra.has(key) || ignored.has(key)) return <span key={ti}>{t.text}</span>;
            const g = glossMap.get(key);
            return (
              <span
                key={ti}
                title={g ? `${g.meaning}  (${g.annotation})` : "AI 주석 검토 후보"}
                className="bg-amber-100 rounded-sm print:bg-transparent"
              >
                {t.text}
              </span>
            );
          })}
      {li < arr.length - 1 && "\n"}
    </span>
  ));
}

interface VocabCheckPanelProps {
  text: string;
  level: Level;
  onLevelChange: (level: Level) => void;
  glosses: VocabGloss[];
  onGlossesChange: (g: VocabGloss[]) => void;
  ignored: Set<string>;
  onIgnore: (word: string) => void;
  onAddAnnotations: (annotations: string[]) => void;
  onToast: (msg: string) => void;
}

export default function VocabCheckPanel({
  text,
  level,
  onLevelChange,
  glosses,
  onGlossesChange,
  ignored,
  onIgnore,
  onAddAnnotations,
  onToast,
}: VocabCheckPanelProps) {
  const [loading, setLoading] = useState(false);

  const glossMap = new Map(glosses.map((g) => [g.word, g]));
  const extra = new Set(glosses.map((g) => g.word));
  const candidates = findDifficultWords(analysisText(text), level);
  const words = [...extra].filter(w => !ignored.has(w) && analysisText(text).toLowerCase().includes(w));

  const handleAiGloss = async () => {
    setLoading(true);
    try {
      const items = await fetchVocabGlosses(analysisText(text), level, candidates);
      onGlossesChange(items);
      onToast(`🤖 ${items.length}개 단어의 뜻·주석을 추천받았습니다.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "주석 추천에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const annotationFor = (w: string) => glossMap.get(w)?.annotation;
  const annotatable = words.filter((w) => annotationFor(w));

  return (
    <section className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/40 px-5 py-4 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-amber-900">🔍 어휘 수준 점검</h3>
        <select
          value={level}
          onChange={(e) => onLevelChange(e.target.value as Level)}
          className="rounded-md border border-amber-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-amber-200"
        >
          {LEVEL_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label} ({o.desc}) 기준
            </option>
          ))}
        </select>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">
          AI 주석 후보 {words.length}개
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            onClick={handleAiGloss}
            disabled={loading}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-amber-300"
          >
            {loading ? "분석 중..." : "🤖 AI 뜻·주석 추천"}
          </button>
          <button
            onClick={() => onAddAnnotations(annotatable.map((w) => annotationFor(w)!))}
            disabled={annotatable.length === 0}
            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            추천 주석 모두 추가
          </button>
        </div>
      </div>

      {words.length === 0 ? (
        <p className="mt-3 text-sm text-emerald-700">AI 뜻·주석 추천을 실행하면 문맥상 주석이 필요한 어휘만 표시합니다.</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {words.map((w) => {
            const g = glossMap.get(w);
            return (
              <li
                key={w}
                className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs shadow-sm"
              >
                <span className="font-serif text-[13px] font-semibold text-amber-700 bg-amber-100 rounded-sm">
                  {w}
                </span>
                {g && <span className="text-slate-600">{g.meaning}</span>}
                {g && (
                  <button
                    onClick={() => onAddAnnotations([g.annotation])}
                    title={`지문 아래에 "${g.annotation}" 추가`}
                    className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-700 hover:bg-amber-200"
                  >
                    주석 추가
                  </button>
                )}
                <button
                  onClick={() => onIgnore(w)}
                  title="이 단어는 표시하지 않기"
                  className="rounded px-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        목록 외 어휘는 난이도 오류가 아닙니다. 참고 목록은 공식 전체 목록이 아니며, AI는 친숙도와 문맥을 고려해 주석 후보만 추천합니다.
      </p>
    </section>
  );
}

