"use client";

import { useEffect, useRef, useState } from "react";
import SettingsPanel from "./SettingsPanel";
import TransformPanel, { type TransformPlan } from "./TransformPanel";
import PreviewPanel from "./PreviewPanel";
import { generateQuestion, generateQuestionSet, transformQuestion } from "../lib/mockData";
import {
  AREA_LABELS,
  DIFFICULTY_LABELS,
  LEVEL_OPTIONS,
  findCategory,
  isGrammarCategory,
  type Area,
  type Difficulty,
  type GenerateSettings,
  type Level,
  type Question,
  type TransformSettings,
} from "../lib/types";

/* ------------------------------------------------------------------ */
/* 결과 화면 상단: 선택한 카테고리 요약 바                                */
/* ------------------------------------------------------------------ */

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs">
      <span className="font-medium text-teal-500">{label}</span>
      <span className="font-semibold text-teal-800">{value}</span>
    </span>
  );
}

function SelectedCategoryBar({
  mode,
  generateSettings,
  transformSettings,
  loading,
  onBack,
  onRegenerate,
}: {
  mode: "generate" | "transform";
  generateSettings: GenerateSettings | null;
  transformSettings: TransformSettings | null;
  loading: boolean;
  onBack: () => void;
  onRegenerate: () => void;
}) {
  const s = mode === "generate" ? generateSettings : transformSettings;
  if (!s) return null;

  const levelLabel =
    mode === "generate" && generateSettings
      ? (LEVEL_OPTIONS.find((l) => l.value === generateSettings.level)?.label ?? generateSettings.level)
      : null;
  const isGrammar = isGrammarCategory(s.area, s.categoryKey);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 print:hidden">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onBack}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ← 출제 조건 보기
        </button>

        <div className="flex flex-1 flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500">
            {mode === "transform" ? "변형 유형" : "선택한 카테고리"}
          </span>
          {mode === "transform" && (
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700">
              변형문제
            </span>
          )}
          <Chip label="영역" value={AREA_LABELS[s.area]} />
          {levelLabel && <Chip label="학교급" value={levelLabel} />}
          {s.difficulty && <Chip label="난이도" value={DIFFICULTY_LABELS[s.difficulty]} />}
          <Chip label="분류" value={`${s.categoryKey}. ${s.categoryLabel}`} />
          {isGrammar ? (
            <Chip label="문법" value={s.grammarTargets.join(", ")} />
          ) : (
            s.subType && <Chip label="유형" value={s.subType} />
          )}
          {mode === "generate" && generateSettings && (
            <Chip label="주제" value={generateSettings.topic} />
          )}
        </div>

        <button
          onClick={onRegenerate}
          disabled={loading}
          className="rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-teal-400"
        >
          {mode === "transform" ? "🔄 같은 조건으로 다시 변형" : "🔄 같은 조건으로 다시 생성"}
        </button>
      </div>
    </div>
  );
}

export default function ExamBuilder({initialMode, initialQuestion, onReview, onSave, onPaper}: {initialMode?: "generate" | "transform"; initialQuestion?: Question; onReview?: (q: Question) => void; onSave?: (q: Question) => boolean; onPaper?: (q: Question) => void}) {
  /* ── 화면 단계: 1) 첫 화면(모드 탭) → 2) 입력/카테고리 선택 → 3) 문항 결과 ── */
  const [step, setStep] = useState<"home" | "select" | "result">(initialQuestion ? "result" : initialMode ? "select" : "home");
  const [wide, setWide] = useState(false);
  const [split, setSplit] = useState("38");
  const [activeBatch, setActiveBatch] = useState(0);
  const resultPaneRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<"generate" | "transform">(initialMode ?? "generate");

  /* ── 문항 생성 출제 조건 state (기본값은 항상 공란) ── */
  const [area, setArea] = useState<Area | "">("");
  const [level, setLevel] = useState<Level | "">("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [categoryKey, setCategoryKey] = useState("");
  const [subType, setSubType] = useState("");
  const [grammarTargets, setGrammarTargets] = useState<string[]>([]);
  const [topicSelect, setTopicSelect] = useState("");
  const [customTopic, setCustomTopic] = useState("");

  /* ── 변형문제 생성 state (기본값은 항상 공란) ── */
  const [plans,setPlans] = useState<TransformPlan[]>([]);
  const [batch,setBatch] = useState<TransformSettings[]>([]);
  const [batchResults,setBatchResults] = useState<{index:number;question:Question}[]>([]);
  const [batchErrors,setBatchErrors] = useState<{index:number;message:string}[]>([]);
  const [batchProgress,setBatchProgress] = useState(0);
  const [tSourceText, setTSourceText] = useState("");
  const [tArea, setTArea] = useState<Area | "">("");
  const [tCategoryKey, setTCategoryKey] = useState("");
  const [tSubType, setTSubType] = useState("");
  const [tGrammarTargets, setTGrammarTargets] = useState<string[]>([]);
  const [tDifficulty, setTDifficulty] = useState<Difficulty | "">("");

  /* ── 결과 state ── */
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState<Question | null>(initialQuestion??null);
  const [requested, setRequested] = useState<GenerateSettings | null>(null);
  const [requestedTransform, setRequestedTransform] = useState<TransformSettings | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /* ── One-Source Multi-Use: 3종 세트 state ── */
  const [setQuestions, setSetQuestions] = useState<Question[]>([]);
  const [generatingSet, setGeneratingSet] = useState(false);
  const [threeSetNotice, setThreeSetNotice] = useState<string | null>(null);

  const [restored,setRestored]=useState(false);
  const [storageWarning,setStorageWarning]=useState('');
  const stopRef=useRef(false);
  const draftKey='studio-work-draft-v1-'+(initialMode??'generate');
  const draftState={area,level,difficulty,categoryKey,subType,grammarTargets,topicSelect,customTopic,tSourceText,tArea,tCategoryKey,tSubType,tGrammarTargets,tDifficulty,plans,question,batch,batchResults,batchErrors,requested,requestedTransform,setQuestions,step};
  const draftStateRef=useRef(draftState);draftStateRef.current=draftState;
  useEffect(()=>{if(!initialQuestion){try{const d=JSON.parse(localStorage.getItem(draftKey)||'null');if(d){setArea(d.area??'');setLevel(d.level??'');setDifficulty(d.difficulty??'');setCategoryKey(d.categoryKey??'');setSubType(d.subType??'');setGrammarTargets(d.grammarTargets??[]);setTopicSelect(d.topicSelect??'');setCustomTopic(d.customTopic??'');setTSourceText(d.tSourceText??'');setTArea(d.tArea??'');setTCategoryKey(d.tCategoryKey??'');setTSubType(d.tSubType??'');setTGrammarTargets(d.tGrammarTargets??[]);setTDifficulty(d.tDifficulty??'');setPlans(d.plans??[]);setQuestion(d.question??null);setBatch(d.batch??[]);setBatchResults(d.batchResults??[]);setBatchErrors((d.batch??[]).map((_:unknown,i:number)=>i).filter((i:number)=>!(d.batchResults??[]).some((r:{index:number})=>r.index===i)).map((index:number)=>({index,message:'미완료 문항'})));setBatchProgress(d.batchResults?.length??0);setRequested(d.requested??null);setRequestedTransform(d.requestedTransform??null);setSetQuestions(d.setQuestions??[]);setStep(d.question||d.batch?.length?'result':'select');}}catch{setStorageWarning('임시저장 데이터를 읽지 못했습니다.');}}setRestored(true);},[draftKey,initialQuestion]);
  useEffect(()=>{if(!restored||initialQuestion)return;try{localStorage.setItem(draftKey,JSON.stringify(draftStateRef.current));}catch{setStorageWarning('임시저장 실패: 저장 공간을 확인하세요.');}},[restored,initialQuestion,draftKey,area,level,difficulty,categoryKey,subType,grammarTargets,topicSelect,customTopic,tSourceText,tArea,tCategoryKey,tSubType,tGrammarTargets,tDifficulty,plans,question,batch,batchResults,batchErrors,requested,requestedTransform,setQuestions,step]);
  function savePreset(){try{localStorage.setItem('studio-preset-v1',JSON.stringify({area,level,difficulty,categoryKey,subType,grammarTargets,topicSelect,customTopic}));showToast('출제 조건을 저장했습니다.');}catch{setStorageWarning('조건 저장 실패');}}
  function loadPreset(){try{const d=JSON.parse(localStorage.getItem('studio-preset-v1')||'null');if(!d){showToast('저장된 조건이 없습니다.');return;}setArea(d.area);setLevel(d.level);setDifficulty(d.difficulty);setCategoryKey(d.categoryKey);setSubType(d.subType);setGrammarTargets(d.grammarTargets);setTopicSelect(d.topicSelect);setCustomTopic(d.customTopic);showToast('출제 조건을 불러왔습니다.');}catch{setStorageWarning('조건 불러오기 실패');}}
  /* ── 토스트 ── */
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  };

  /* ── 문항 생성 종속형 핸들러 ── */
  const handleAreaChange = (next: Area) => {
    if (next === area) return;
    setArea(next);
    setCategoryKey("");
    setSubType("");
    setGrammarTargets([]);
  };

  const handleLevelChange = (next: Level) => {
    setLevel(next);
    setTopicSelect("");
  };

  const handleCategoryChange = (key: string) => {
    setCategoryKey(key);
    setSubType("");
    setGrammarTargets([]);
  };

  const resetSelections = () => {
    setArea("");
    setLevel("");
    setDifficulty("");
    setCategoryKey("");
    setSubType("");
    setGrammarTargets([]);
    setTopicSelect("");
    setCustomTopic("");
  };

  /* ── 변형문제 종속형 핸들러 ── */
  const handleTAreaChange = (next: Area) => {
    if (next === tArea) return;
    setTArea(next);
    setTCategoryKey("");
    setTSubType("");
    setTGrammarTargets([]);
  };

  const handleTCategoryChange = (key: string) => {
    setTCategoryKey(key);
    setTSubType("");
    setTGrammarTargets([]);
  };

  const resetTransformSelections = () => {
    setPlans([]);
    setTSourceText("");
    setTArea("");
    setTCategoryKey("");
    setTSubType("");
    setTGrammarTargets([]);
    setTDifficulty("");
  };

  /* ── 첫 화면에서 탭 클릭 → 다음 페이지(설정/입력 화면)로 이동 ── */
  const handleEnterMode = (nextMode: "generate" | "transform") => {
    setMode(nextMode);
    if (nextMode === "generate") {
      resetSelections();
    } else {
      resetTransformSelections();
    }
    setStep("select");
  };

  /* ── 문항 생성 실행 ── */
  const runGenerate = async (settings: GenerateSettings) => {
    setBatch([]);
    setRequested(settings);
    setRequestedTransform(null);
    setSetQuestions([]);
    setThreeSetNotice(null);
    setNotice(null);
    setStep("result");
    resultPaneRef.current?.scrollTo({top:0});
    setLoading(true);
    try {
      const { question: q, notice: n } = await generateQuestion(settings);
      setQuestion(q);
      setNotice(n ?? null);
      showToast(
        q.source === "ai"
          ? "✨ AI가 새로운 문항을 출제했습니다!"
          : "선택하신 카테고리에 맞는 예시 문항을 불러왔습니다.",
      );
    } catch (err) {
      setNotice((err instanceof Error ? err.message : "문항 생성에 실패했습니다.")+(question?" · 이전 문항은 유지됩니다.":""));
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = () => {
    if (!area || !level || !difficulty || !categoryKey) return;
    const cat = findCategory(area, categoryKey);
    runGenerate({
      area,
      level,
      difficulty,
      categoryKey,
      categoryLabel: cat.label,
      subType,
      grammarTargets,
      topic: customTopic.trim() || topicSelect,
    });
  };

  /* 변형문제: 순차 호출로 무료 API 동시 요청 부담을 줄이고 성공 결과를 보존 */
  const runTransform = async (settings: TransformSettings[], retryIndices?: number[]) => {
    stopRef.current=false;
    setBatch(settings);
    if (!retryIndices) setActiveBatch(0);
    setRequestedTransform(settings[0]);
    setRequested(null);
    setQuestion(null);
    setSetQuestions([]);
    setThreeSetNotice(null);
    setNotice(null);
    setStep("result");
    resultPaneRef.current?.scrollTo({top:0});
    setLoading(true);
    const indices = retryIndices ?? settings.map((_,i)=>i);
    const results = retryIndices ? [...batchResults] : [];
    const errors: {index:number;message:string}[] = [];
    setBatchResults([...results]);
    setBatchErrors([]);
    setBatchProgress(results.length);
    try {
      for (const index of indices) {
        if(stopRef.current){errors.push(...indices.slice(indices.indexOf(index)).map(index=>({index,message:"사용자 중단으로 미실행"})));setBatchErrors([...errors]);break;}
        try {
          const prior = results.filter(r=>settings[r.index].area===settings[index].area && settings[r.index].categoryKey===settings[index].categoryKey && settings[r.index].subType===settings[index].subType).map(r=>({instruction:r.question.instruction, passage:r.question.passage, choices:r.question.choices, modelAnswer:r.question.modelAnswer}));
          const {question:q} = await transformQuestion({...settings[index], previousVariants:prior});
          results.push({index,question:q});
          setBatchResults([...results].sort((a,b)=>a.index-b.index));
        } catch(err) {
          errors.push({index,message:err instanceof Error ? err.message : "변형문제 생성에 실패했습니다."});
          setBatchErrors([...errors]);
          // 한도/장애 시 남은 요청을 연속 호출하지 않음
          for (const rest of indices.slice(indices.indexOf(index)+1)) errors.push({index:rest,message:"이전 요청 실패로 미실행"});
          setBatchErrors([...errors]);
          break;
        } finally {setBatchProgress(results.length);}
      }
      showToast(`${results.length}/${settings.length}문항 생성 완료`);
    } finally {setLoading(false);}
  };

  const handleTransform = (count:number) => {
    if (!tSourceText.trim()) return;
    const selected = plans.length ? plans : tArea && tCategoryKey ? [{area:tArea,categoryKey:tCategoryKey,subType:tSubType,grammarTargets:tGrammarTargets,difficulty:tDifficulty,count}] : [];
    const settings: TransformSettings[] = selected.flatMap(p=>Array.from({length:p.count},()=>({sourceText:tSourceText.trim(),area:p.area,categoryKey:p.categoryKey,categoryLabel:findCategory(p.area,p.categoryKey).label,subType:p.subType,grammarTargets:p.grammarTargets,difficulty:p.difficulty || undefined})));
    if(settings.length && settings.length<=10) void runTransform(settings);
  };

  /** 같은 지문으로 내신 대비 3종 세트 생성 */
  const handleGenerateSet = async () => {
    if (!question) return;
    setGeneratingSet(true);
    setThreeSetNotice(null);
    setSetQuestions([]);
    try {
      const { questions, notice: n } = await generateQuestionSet(question);
      setSetQuestions(questions);
      setThreeSetNotice(n ?? null);
      showToast("✨ 내신 대비 3종 세트가 생성되었습니다!");
    } catch (err) {
      setThreeSetNotice(err instanceof Error ? err.message : "3종 세트 생성에 실패했습니다.");
    } finally {
      setGeneratingSet(false);
    }
  };

  /** 결과 화면: 같은 조건으로 다시 생성/변형 */
  const handleRegenerate = () => {
    if (mode === "transform" && requestedTransform) {
      void runTransform(batch.length ? batch : [requestedTransform]);
    } else if (mode === "generate" && requested) {
      runGenerate(requested);
    }
  };

  /** 결과 화면 → 카테고리 선택 화면으로 돌아가기 (카테고리는 공란으로 초기화) */
  const handleBackToSelect = () => {
    setWide(false);
  };

  return (
    <div className="studio-authoring mx-auto max-w-[1800px] p-4 md:p-6 print:block print:p-0 print:bg-white">
      <div className="mb-6 print:hidden">
        <p className="text-xs font-bold tracking-widest text-teal-700">ASSESSMENT WORKSPACE</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{mode === "generate" ? "신규 문항 출제" : "변형문제 출제"}</h1>
        <p className="mt-2 text-sm text-slate-500">{mode === "generate" ? "출제 조건을 설정하고 문항을 개발합니다." : "기존 지문 또는 문항을 입력하고 변형 조건을 설정합니다."}</p>
      </div>
      {step === "home" && (
        /* ── 화면 1: 문항 생성 / 변형문제 생성 두 개의 탭만 표시 ── */
        <section className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 py-12 sm:px-8 print:hidden">
          <div className="w-full max-w-2xl">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-slate-900">어떤 작업을 진행할까요?</h2>
              <p className="mt-2 text-sm text-slate-500">
                원하는 기능을 선택하면 다음 화면으로 이동합니다.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleEnterMode("generate")}
                className="group flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-7 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md"
              >
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-2xl transition group-hover:bg-teal-600 group-hover:text-white">
                  ✨
                </span>
                <span className="text-lg font-bold text-slate-900">문항 생성</span>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  영역·학교급·난이도·유형·주제를 선택해 새로운 영어 평가 문항을 출제합니다.
                </p>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-teal-600">
                  시작하기 →
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleEnterMode("transform")}
                className="group flex flex-col items-start rounded-2xl border-2 border-slate-200 bg-white p-7 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md"
              >
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-2xl transition group-hover:bg-teal-600 group-hover:text-white">
                  🔄
                </span>
                <span className="text-lg font-bold text-slate-900">변형문제 생성</span>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  기존 문항이나 지문을 입력하고 원하는 유형을 골라 새 문제로 변형합니다.
                </p>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-teal-600">
                  시작하기 →
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {step !== "home" && <>
        <div className="studio-workspace-controls print:hidden">
          <span className="text-sm font-semibold text-slate-600">{initialQuestion?"보관 문항 편집 · 변경 후 문항 저장":storageWarning||"현재 브라우저에 작업 자동 임시저장"}</span>{mode=== "generate"&&<><button className="rounded border bg-white px-2 py-1 text-xs" disabled={loading} onClick={savePreset}>조건 저장</button><button className="rounded border bg-white px-2 py-1 text-xs" disabled={loading} onClick={loadPreset}>조건 불러오기</button></>}
          <label className="studio-split-size text-xs text-slate-600">조건 영역 <select aria-label="조건 영역 너비" value={split} onChange={e=>setSplit(e.target.value)} className="rounded border bg-white px-2 py-1"><option value="34">좁게</option><option value="38">기본</option><option value="45">넓게</option></select></label>
          <button type="button" aria-expanded={!wide} onClick={()=>setWide(v=>!v)} className="rounded-lg border border-teal-200 bg-white px-3 py-2 text-sm font-bold text-teal-800">{wide?'출제 조건 열기':'결과 화면 확대'}</button>
        </div>
        <div className={`studio-workspace ${wide?'studio-workspace-wide':''} studio-split-${split}`}>
          <aside className="studio-settings-pane print:hidden" aria-label="출제 조건">
            <fieldset disabled={loading||generatingSet} className="min-w-0">
              {mode === "generate" ? (
                <SettingsPanel
                  area={area}
                  level={level}
                  difficulty={difficulty}
                  categoryKey={categoryKey}
                  subType={subType}
                  grammarTargets={grammarTargets}
                  topicSelect={topicSelect}
                  customTopic={customTopic}
                  loading={loading}
                  onAreaChange={handleAreaChange}
                  onLevelChange={handleLevelChange}
                  onDifficultyChange={setDifficulty}
                  onCategoryChange={handleCategoryChange}
                  onSubTypeChange={setSubType}
                  onGrammarTargetsChange={setGrammarTargets}
                  onTopicSelectChange={setTopicSelect}
                  onCustomTopicChange={setCustomTopic}
                  onGenerate={handleGenerate}
                />
              ) : (
                <TransformPanel
                  plans={plans}
                  onPlansChange={setPlans}
                  sourceText={tSourceText}
                  area={tArea}
                  categoryKey={tCategoryKey}
                  subType={tSubType}
                  grammarTargets={tGrammarTargets}
                  difficulty={tDifficulty}
                  loading={loading}
                  onSourceTextChange={setTSourceText}
                  onAreaChange={handleTAreaChange}
                  onCategoryChange={handleTCategoryChange}
                  onSubTypeChange={setTSubType}
                  onGrammarTargetsChange={setTGrammarTargets}
                  onDifficultyChange={setTDifficulty}
                  onTransform={handleTransform}
                />
              )}
            </fieldset>
          </aside>
          <section ref={resultPaneRef} className="studio-result-pane" aria-label="문항 개발 결과" aria-busy={loading}>
            <div className="studio-result-heading print:hidden"><h2 className="text-lg font-bold text-slate-900">개발 결과</h2><span className="text-xs text-slate-500">{loading?'생성 중':question||batchResults.length?'문항 편집 가능':'출제 대기'}</span></div>
            {step === "select" && <PreviewPanel question={null} loading={false} requested={null} onChange={()=>{}} onToast={showToast}/>}
            {step === "result" && <div className="min-w-0 print:block">
          {!(mode==="transform" && batch.length>0) && <SelectedCategoryBar
            mode={mode}
            generateSettings={requested}
            transformSettings={requestedTransform}
            loading={loading}
            onBack={handleBackToSelect}
            onRegenerate={handleRegenerate}
          />}
          <section className="py-3 print:p-0">
            {notice && (
              <div className="mx-auto mb-4 w-full max-w-[840px] rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
                {notice}
              </div>
            )}

            {mode==="transform" && batch.length>0 && <section className="mx-auto max-w-[840px] space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 print:hidden">
                <div className="flex flex-wrap items-center gap-2"><button disabled={loading} onClick={handleBackToSelect} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">← 출제 조건 수정</button><b className="text-teal-800">{batchProgress} / {batch.length}문항 생성 {loading ? "중" : batchErrors.length ? "중단" : "완료"}</b></div>
                <progress className="mt-3 h-2 w-full accent-teal-700" value={batchProgress} max={batch.length}/>
                {loading && <p role="status" className="mt-2 text-sm text-slate-500">문항을 순차 생성하고 있습니다. <button className="underline" onClick={()=>{stopRef.current=true;setNotice("현재 요청 완료 후 중단합니다.")}}>다음 요청 중단</button></p>}
                {!loading && batchErrors.length>0 && <div className="mt-3 text-sm text-amber-800">{batchErrors.map(e=><p key={e.index}>{e.index+1}번: {e.message}</p>)}<button className="mt-2 rounded-lg border px-3 py-2" onClick={()=>void runTransform(batch,batchErrors.map(e=>e.index))}>실패·미실행 문항만 다시 생성</button></div>}
                {!loading && batchResults.length>0 && onSave && <button className="mt-3 rounded-lg bg-teal-700 px-3 py-2 text-sm text-white" onClick={()=>{const count=batchResults.filter(r=>onSave(r.question)).length;showToast(`${count}/${batchResults.length}문항 저장 완료`)}}>생성 문항 전체 저장</button>}
              </div>
              {!loading && batchResults.length>0 && <div className="studio-batch-nav print:hidden"><button type="button" disabled={activeBatch<=0} onClick={()=>setActiveBatch(i=>Math.max(0,i-1))}>← 이전</button><label className="text-sm font-semibold">문항 <select aria-label="결과 문항 선택" value={Math.min(activeBatch,batchResults.length-1)} onChange={e=>setActiveBatch(Number(e.target.value))}>{batchResults.map((r,i)=><option key={r.index} value={i}>{r.index+1}번 · {r.question.subType||r.question.categoryLabel}</option>)}</select></label><button type="button" disabled={activeBatch>=batchResults.length-1} onClick={()=>setActiveBatch(i=>Math.min(batchResults.length-1,i+1))}>다음 →</button></div>}
              {!loading && batchResults.map((r,i)=><div key={r.question.id} className={i===Math.min(activeBatch,batchResults.length-1)?'':'studio-inactive-batch'}><PreviewPanel key={r.question.id} question={r.question} questionNumber={r.index+1} loading={false} requested={null} onChange={q=>setBatchResults(prev=>prev.map(x=>x.index===r.index?{...x,question:q}:x))} onToast={showToast} onSave={q=>{if(onSave?.(q))showToast("문항을 저장했습니다.")}} onReview={onReview} onPaper={onPaper}/></div>)}
            </section>}
            {!(mode==="transform" && batch.length>0) && (!notice || question || loading) && <PreviewPanel
              key={question?.id ?? "empty"}
              question={question}
              loading={loading}
              requested={requested}
              onChange={setQuestion}
              onToast={showToast}
              onGenerateSet={question ? handleGenerateSet : undefined}
              generatingSet={generatingSet}
              onSave={q=>{if(onSave?.(q))showToast("문항을 저장했습니다.")}} onReview={onReview} onPaper={onPaper}
            />}

            {/* One-Source Multi-Use: 내신 대비 3종 세트 */}
            {(generatingSet || setQuestions.length > 0 || threeSetNotice) && (
              <section className="mx-auto mt-12 w-full max-w-[840px] border-t-2 border-dashed border-slate-300 pt-10 print:mt-8 print:border-0 print:pt-4">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2 print:hidden">
                  <div>
                    <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-700">
                      One-Source Multi-Use
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-slate-900">
                      같은 지문 내신 대비 변형 3종 세트
                    </h2>
                    <p className="text-xs text-slate-500">
                      ① 주제 찾기(객관식) → ② 어법 고치기(서술형) → ③ 요약문 완성(서술형)
                    </p>
                  </div>
                </div>

                {threeSetNotice && (
                  <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 print:hidden">
                    ⚠ {threeSetNotice}
                  </div>
                )}

                {generatingSet ? (
                  <PreviewPanel
                    question={null}
                    loading={true}
                    requested={null}
                    onChange={() => {}}
                    onToast={showToast}
                  />
                ) : (
                  <div className="space-y-12">
                    {setQuestions.length>0&&onSave&&<button className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white print:hidden" onClick={()=>{const count=setQuestions.filter(q=>onSave(q)).length;showToast(`${count}/${setQuestions.length}문항 저장 완료`)}}>3종 세트 전체 저장</button>}{setQuestions.map((sq, idx) => (
                      <div key={sq.id}>
                        <PreviewPanel
                          question={sq}
                          onSave={q=>{if(onSave?.(q))showToast("문항을 저장했습니다.")}} onReview={onReview} onPaper={onPaper}
                          loading={false}
                          requested={null}
                          questionNumber={idx + 1}
                          onChange={(updated) =>
                            setSetQuestions((prev) => prev.map((item, i) => (i === idx ? updated : item)))
                          }
                          onToast={showToast}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </section>
        </div>}
          </section>
        </div>
      </>}

      {/* 토스트 알림 */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-lg print:hidden">
          {toast}
        </div>
      )}
    </div>
  );
}
