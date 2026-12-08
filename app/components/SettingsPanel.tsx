"use client";

import { useState } from "react";
import { SectionTitle, Select, type SelectOption } from "./FormControls";
import {
  AREA_LABELS,
  CATEGORIES,
  DIFFICULTY_OPTIONS,
  GRAMMAR_TARGETS,
  LEVEL_OPTIONS,
  TOPIC_GROUPS_BY_LEVEL,
  TOPIC_OPTIONS_BY_LEVEL,
  isGrammarCategory,
  type Area,
  type Difficulty,
  type Level,
} from "../lib/types";

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */

interface SettingsPanelProps {
  area: Area | "";
  level: Level | "";
  difficulty: Difficulty | "";
  categoryKey: string;
  subType: string;
  grammarTargets: string[];
  topicSelect: string;
  customTopic: string;
  loading: boolean;
  onAreaChange: (area: Area) => void;
  onLevelChange: (level: Level) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onCategoryChange: (key: string) => void;
  onSubTypeChange: (subType: string) => void;
  onGrammarTargetsChange: (targets: string[]) => void;
  onTopicSelectChange: (topic: string) => void;
  onCustomTopicChange: (topic: string) => void;
  onGenerate: () => void;
}

/* ------------------------------------------------------------------ */
/* SettingsPanel                                                       */
/* ------------------------------------------------------------------ */

export default function SettingsPanel(props: SettingsPanelProps) {
  const {
    area,
    level,
    difficulty,
    categoryKey,
    subType,
    grammarTargets,
    topicSelect,
    customTopic,
    loading,
    onAreaChange,
    onLevelChange,
    onDifficultyChange,
    onCategoryChange,
    onSubTypeChange,
    onGrammarTargetsChange,
    onTopicSelectChange,
    onCustomTopicChange,
    onGenerate,
  } = props;

  const [customGrammar,setCustomGrammar]=useState("");
  const addGrammar=()=>{const value=customGrammar.trim();if(value&&!grammarTargets.includes(value)){onGrammarTargetsChange([...grammarTargets,value]);}setCustomGrammar("");};
  const categories = area ? CATEGORIES[area] : [];
  const currentCategory = categories.find((c) => c.key === categoryKey);
  const isGrammar = area !== "" && isGrammarCategory(area, categoryKey);
  const hasSubTypes = !!currentCategory && currentCategory.subTypes.length > 0;

  const categoryOptions: SelectOption[] = categories.map((c) => ({
    value: c.key,
    label: `${c.key}. ${c.label}`,
  }));

  /* 아직 선택하지 않은 항목 */
  const missing: string[] = [];
  if (!area) missing.push("영역");
  if (!level) missing.push("학교급");
  if (!difficulty) missing.push("난이도");
  if (!categoryKey) missing.push("문항 분류");
  if (hasSubTypes && !subType) missing.push("세부 유형");
  if (!customTopic.trim() && !topicSelect) missing.push("주제");

  const toggleGrammarTarget = (target: string) => {
    if (grammarTargets.includes(target)) {
      onGrammarTargetsChange(grammarTargets.filter((t) => t !== target));
    } else {
      onGrammarTargetsChange([...grammarTargets, target]);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 px-6 py-5">
        <h2 className="text-base font-bold text-slate-900">문항 출제 설정</h2>
        <p className="mt-1 text-xs text-slate-500">2022 개정 영어과 성취기준 연계 후보 제공</p>
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {/* ── 1. 영역 선택 (대분류) ── */}
        <section>
          <SectionTitle step={1}>영역 선택</SectionTitle>
          <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {(Object.keys(AREA_LABELS) as Area[]).map((a) => {
              const active = area === a;
              return (
                <button
                  key={a}
                  role="tab"
                  aria-selected={active}
                  onClick={() => onAreaChange(a)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                    active ? "bg-white text-teal-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <span aria-hidden>{a === "reading" ? "📖" : "🎧"}</span>
                  {AREA_LABELS[a]}
                </button>
              );
            })}
          </div>
        </section>

        {/* ── 2. 학교급 (어휘 수준) ── */}
        <section>
          <SectionTitle step={2}>학교급 (어휘 수준)</SectionTitle>
          <div className="space-y-2" role="radiogroup">
            {LEVEL_OPTIONS.map((opt) => {
              const checked = level === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 transition ${
                    checked
                      ? "border-teal-500 bg-teal-50/70 ring-1 ring-teal-500"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="level"
                    value={opt.value}
                    checked={checked}
                    onChange={() => onLevelChange(opt.value)}
                    className="h-4 w-4 accent-teal-600"
                  />
                  <span className="text-sm font-medium text-slate-800">{opt.label}</span>
                  <span className="ml-auto text-xs text-slate-500">{opt.desc}</span>
                </label>
              );
            })}
          </div>
        </section>

        {/* ── 3. 난이도 (상/중/하) ── */}
        <section>
          <SectionTitle step={3}>난이도</SectionTitle>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const checked = difficulty === opt.value;
              return (
                <button
                  key={opt.value}
                  role="radio"
                  aria-checked={checked}
                  onClick={() => onDifficultyChange(opt.value)}
                  className={`flex flex-col items-center rounded-lg border py-2.5 transition ${
                    checked
                      ? "border-teal-500 bg-teal-50/70 text-teal-800 ring-1 ring-teal-500"
                      : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-base font-bold">{opt.label}</span>
                  <span className="text-[11px] text-slate-500">{opt.desc}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ── 4. 문항 분류 (중분류) ── */}
        <section>
          <SectionTitle step={4}>문항 분류 (중분류)</SectionTitle>
          <Select
            value={categoryKey}
            options={categoryOptions}
            onChange={onCategoryChange}
            disabled={!area}
            placeholder={area ? "문항 분류를 선택하세요" : "먼저 영역을 선택하세요"}
          />
        </section>

        {/* ── 5. 세부 유형 (소분류) / 문법 타깃 ── */}
        {!isGrammar && hasSubTypes && currentCategory && (
          <section>
            <SectionTitle step={5}>세부 유형 (소분류)</SectionTitle>
            <Select
              value={subType}
              options={currentCategory.subTypes}
              onChange={onSubTypeChange}
              placeholder="세부 유형을 선택하세요"
            />
          </section>
        )}

        {isGrammar && (
          <section>
            <SectionTitle step={5} optional>문법 타깃 선택</SectionTitle>
            <p className="mb-3 text-xs text-slate-500">선택하지 않으면 지문에 적합한 문법 요소를 자유롭게 출제합니다. 선택한 항목은 우선 반영합니다.</p>
            <div className="space-y-1.5">
              {[...new Set([...GRAMMAR_TARGETS,...grammarTargets])].map((g) => {
                const checked = grammarTargets.includes(g);
                return (
                  <label
                    key={g}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition ${
                      checked
                        ? "border-teal-500 bg-teal-50/70 text-teal-800 ring-1 ring-teal-500"
                        : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGrammarTarget(g)}
                      className="h-4 w-4 accent-teal-600"
                    />
                    {g}
                  </label>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2"><input aria-label="추가 문법 요소" value={customGrammar} maxLength={100} onChange={e=>setCustomGrammar(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addGrammar();}}} placeholder="기타 문법 요소 직접 입력" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-2 text-sm"/><button type="button" disabled={!customGrammar.trim()||loading} onClick={addGrammar} className="rounded-lg border border-teal-300 px-3 text-sm font-semibold text-teal-800 disabled:opacity-40">추가</button></div>
          </section>
        )}

        {/* ── 6. 주제/소재 (학교급 연동) ── */}
        <section>
          <SectionTitle step={6}>주제/소재</SectionTitle>
          <Select
            value={topicSelect}
            options={level ? TOPIC_OPTIONS_BY_LEVEL[level] : []}
            groups={level && level !== "high" ? TOPIC_GROUPS_BY_LEVEL[level] : undefined}
            onChange={onTopicSelectChange}
            disabled={!level || customTopic.trim().length > 0}
            placeholder={level ? "주제를 선택하세요" : "먼저 학교급을 선택하세요"}
          />
          <input
            type="text"
            value={customTopic}
            onChange={(e) => onCustomTopicChange(e.target.value)}
            placeholder="직접 입력 (예: 우리 동네 축제)"
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
          />
          <p className="mt-1.5 text-xs text-slate-500">{level === "elementary" || level === "middle" ? "교육과정 소재 9개 범주를 바탕으로 구성한 출제 예시입니다. " : ""}직접 입력한 주제가 있으면 우선 적용됩니다.</p>
        </section>
      </div>

      {/* ── 생성 버튼 ── */}
      <div className="border-t border-slate-200 bg-white px-6 py-5">
        {missing.length > 0 && (
          <p className="mb-2.5 text-center text-xs text-amber-600">
            ⚠ 아직 선택하지 않은 항목: {missing.join(", ")}
          </p>
        )}
        <button
          onClick={onGenerate}
          disabled={loading || missing.length > 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3.5 text-[15px] font-bold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-teal-300 disabled:shadow-none"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              문항 생성 중...
            </>
          ) : (
            <>✨ 문항 생성하기</>
          )}
        </button>
      </div>
    </div>
  );
}
