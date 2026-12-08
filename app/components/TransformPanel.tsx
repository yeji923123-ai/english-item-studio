"use client";

import { useState } from "react";
import { SectionTitle, Select, type SelectOption } from "./FormControls";
import {
  AREA_LABELS,
  CATEGORIES,
  DIFFICULTY_OPTIONS,
  GRAMMAR_TARGETS,
  isGrammarCategory,
  type Area,
  type Difficulty,
} from "../lib/types";

export type TransformPlan = { area: Area; categoryKey: string; subType: string; grammarTargets: string[]; difficulty: Difficulty | ""; count: number };

interface TransformPanelProps {
  plans: TransformPlan[];
  onPlansChange: (plans: TransformPlan[]) => void;
  sourceText: string;
  area: Area | "";
  categoryKey: string;
  subType: string;
  grammarTargets: string[];
  difficulty: Difficulty | "";
  loading: boolean;
  onSourceTextChange: (text: string) => void;
  onAreaChange: (area: Area) => void;
  onCategoryChange: (key: string) => void;
  onSubTypeChange: (subType: string) => void;
  onGrammarTargetsChange: (targets: string[]) => void;
  onDifficultyChange: (difficulty: Difficulty | "") => void;
  onTransform: (count: number) => void;
}

export default function TransformPanel(props: TransformPanelProps) {
  const {
    plans, onPlansChange,
    sourceText,
    area,
    categoryKey,
    subType,
    grammarTargets,
    difficulty,
    loading,
    onSourceTextChange,
    onAreaChange,
    onCategoryChange,
    onSubTypeChange,
    onGrammarTargetsChange,
    onDifficultyChange,
    onTransform,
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

  const [count, setCount] = useState(1);
  const total = plans.reduce((n, p) => n + p.count, 0);
  const missing: string[] = [];
  if (!sourceText.trim()) missing.push("원본 문항");
  if (!area) missing.push("영역");
  if (!categoryKey) missing.push("문항 분류");
  if (hasSubTypes && !subType) missing.push("세부 유형");

  const canAdd = !!area && !!categoryKey && (!hasSubTypes || !!subType) && total + count <= 10;
  const addPlan = () => {
    if (!canAdd || !area) return;
    onPlansChange([...plans, {area, categoryKey, subType, grammarTargets: [...grammarTargets], difficulty, count}]);
    setCount(1);
  };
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
        <h2 className="text-base font-bold text-slate-900">변형문제 생성 설정</h2>
        <p className="mt-1 text-xs text-slate-500">
          기존 문항이나 지문을 붙여넣고, 바꿀 문제 유형을 선택하세요.
        </p>
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
        {/* ── 1. 원본 문항 입력 ── */}
        <section>
          <SectionTitle step={1}>원본 문항 또는 지문 입력</SectionTitle>
          <textarea
            value={sourceText}
            onChange={(e) => onSourceTextChange(e.target.value)}
            rows={7}
            placeholder={"여기에 변형할 기존 문항(발문·지문·선지) 또는 영어 지문을 붙여넣으세요.\n\n예) 다음 글의 주제로 가장 적절한 것은?\nWhen people learn a new language, ..."}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            발문이나 선지가 함께 있어도 괜찮습니다. 지문의 핵심 내용을 살려 새 유형으로 재구성합니다.
          </p>
        </section>

        {/* ── 2. 변형할 영역 선택 ── */}
        <section>
          <SectionTitle step={2}>변형할 영역</SectionTitle>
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

        {/* ── 3. 변형할 문항 분류 (중분류) ── */}
        <section>
          <SectionTitle step={3}>변형할 문항 분류 (중분류)</SectionTitle>
          <Select
            value={categoryKey}
            options={categoryOptions}
            onChange={onCategoryChange}
            disabled={!area}
            placeholder={area ? "문항 분류를 선택하세요" : "먼저 영역을 선택하세요"}
          />
        </section>

        {/* ── 4. 세부 유형 (소분류) / 문법 타깃 ── */}
        {!isGrammar && hasSubTypes && currentCategory && (
          <section>
            <SectionTitle step={4}>세부 유형 (소분류)</SectionTitle>
            <Select
              value={subType}
              options={currentCategory.subTypes}
              onChange={onSubTypeChange}
              placeholder="변형할 세부 유형을 선택하세요"
            />
          </section>
        )}

        {isGrammar && (
          <section>
            <SectionTitle step={4} optional>문법 타깃 선택</SectionTitle>
            <p className="mb-3 text-xs text-slate-500">
              선택하지 않으면 원문에 적합한 문법 요소를 자유롭게 출제합니다. 선택한 항목은 우선 반영합니다.
            </p>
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

        {/* ── 5. 난이도 조정 (선택 사항) ── */}
        <section>
          <SectionTitle step={isGrammar || hasSubTypes ? 5 : 4} optional>
            난이도 조정
          </SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTY_OPTIONS.map((opt) => {
              const checked = difficulty === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onDifficultyChange(checked ? "" : opt.value)}
                  className={`flex flex-col items-center rounded-lg border py-2 transition ${
                    checked
                      ? "border-teal-500 bg-teal-50/70 text-teal-800 ring-1 ring-teal-500"
                      : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-sm font-bold">{opt.label}</span>
                  <span className="text-[11px] text-slate-500">{opt.desc}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            선택하지 않으면 표준(중) 난이도로 변형합니다.
          </p>
        </section>
        <section>
          <SectionTitle step={isGrammar || hasSubTypes ? 6 : 5}>출제 문항 수 및 유형 추가</SectionTitle>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm">현재 유형 문항 수 <select className="ml-2 rounded-lg border p-2" value={count} onChange={e=>setCount(Number(e.target.value))}>{[1,2,3,4,5,6,7,8,9,10].map(n=><option key={n} value={n}>{n}문항</option>)}</select></label>
            <button type="button" disabled={!canAdd || loading} onClick={addPlan} className="rounded-lg border border-teal-600 px-3 py-2 text-sm font-bold text-teal-700 disabled:opacity-40">+ 유형 추가</button>
          </div>
          <p className="mt-2 text-xs text-slate-500">유형을 추가한 후 다른 유형을 선택해 출제 목록을 구성하세요. 한 번에 최대 10문항입니다.</p>
          {plans.length>0 && <div className="mt-3 space-y-2">{plans.map((p,i)=><div key={i} className="flex items-center gap-2 rounded-lg bg-teal-50 p-3 text-sm"><span className="flex-1">{AREA_LABELS[p.area]} · {CATEGORIES[p.area].find(c=>c.key===p.categoryKey)?.label} {p.subType} {p.grammarTargets.join(', ')} · {p.count}문항</span><button type="button" disabled={loading} className="text-slate-600 underline" onClick={()=>onPlansChange(plans.filter((_,j)=>i!==j))}>삭제</button></div>)}</div>}
          <p className="mt-3 font-bold text-teal-800">총 {plans.length ? total : count}문항 출제 예정</p>
          {plans.length>0 && <p className="text-xs text-slate-500">출제 목록에 추가된 유형만 생성합니다.</p>}
        </section>
      </div>

      {/* ── 변형 생성 버튼 ── */}
      <div className="border-t border-slate-200 bg-white px-6 py-5">
        {(plans.length ? !sourceText.trim() : missing.length > 0) && (
          <p className="mb-2.5 text-center text-xs text-amber-600">
            ⚠ 아직 입력·선택하지 않은 항목: {plans.length ? "원본 문항" : missing.join(", ")}
          </p>
        )}
        <button
          onClick={()=>onTransform(count)}
          disabled={loading || (plans.length ? !sourceText.trim() : missing.length > 0)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3.5 text-[15px] font-bold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-teal-300 disabled:shadow-none"
        >
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              변형문제 생성 중...
            </>
          ) : (
            <>🔄 변형문제 {plans.length ? total : count}문항 생성하기</>
          )}
        </button>
      </div>
    </div>
  );
}
