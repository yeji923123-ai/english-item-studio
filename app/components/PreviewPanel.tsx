"use client";

import { useEffect, useRef, useState } from "react";
import { passageParts, stripUnderlineTags, validateMarkedQuestion } from "../lib/passageMarkup";
import { splitPassageNotes } from "../lib/passageNotes";
import { cleanChoiceAnalysis } from "../lib/choiceAnalysis";
import EditorialPanel from "./EditorialPanel";
import StudioIcon from "./StudioIcon";
import EditableText from "./EditableText";
import { canMoveAnswer, moveAnswer, linkedAnswerKind } from "../lib/answerOrder";
import VocabCheckPanel, { renderHighlighted } from "./VocabCheckPanel";
import {
  AREA_LABELS,
  CHOICE_MARKS,
  DIFFICULTY_LABELS,
  LEVEL_LABELS,
  type GenerateSettings,
  type Level,
  type Question,
  type VocabGloss,
} from "../lib/types";

interface PreviewPanelProps {
  question: Question | null;
  loading: boolean;
  requested: GenerateSettings | null;
  onChange: (q: Question) => void;
  onToast: (msg: string) => void;
  /** 문항 번호 (3종 세트에서 1, 2, 3번 표시용; 기본 1) */
  questionNumber?: number;
  /** 지문 1개로 내신 3종 세트 생성 콜백 (주 문항에만 전달) */
  onGenerateSet?: () => void;
  generatingSet?: boolean;
  onSave?: (q:Question)=>void;
  onReview?: (q:Question)=>void;
  onPaper?: (q:Question)=>void;
}

/* ------------------------------------------------------------------ */
/* 한글(HWP) 붙여넣기용 HTML 생성                                        */
/* ------------------------------------------------------------------ */
const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br>");

const cleanAchievementDesc = (s: string) => s.replace(/\s*\(연계 후보 · 교육과정 p\.\d+\)\s*$/u, "");

const stripMark = (s: string) => /^[①②③④⑤]$/.test(s.trim()) ? s.trim() : s.replace(/^\s*(?:(?:[①②③④⑤]|[1-5][.)])\s*)+/u, "").trim();
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const cleanStem = (s: string) => oneLine(s.replace(/^\s*\d+[.)]\s*/, ""));

function hasInlineChoices(q:Question){return q.format==="mcq"&&(q.categoryKey==="D"&&q.area==="reading"||q.subType==="문맥상 어휘 적절성")&&validateMarkedQuestion(q);}

function buildHwpHtml(q: Question, includeAnswer: boolean, number = 1) {
  const font = "font-family:'함초롬바탕','바탕',Batang,serif;font-size:10pt;line-height:165%;";
  const {body,notes}=splitPassageNotes(q.passage);
  const passageLabel = q.area === "listening" ? "<b>[Listening Script]</b><br>" : "";

  const boxHtml = q.boxContent
    ? `<table border="1" cellspacing="0" cellpadding="8" style="border-collapse:collapse;width:100%;border:1px solid #444;background-color:#f9f9f9;margin-bottom:10pt;">` +
      `<tr><td style="${font}">${escapeHtml(q.boxContent)}</td></tr></table>`
    : "";

  const choices =
    q.format === "constructed"
      ? `<p style="${font}">답: ______________________________________________</p>`
      : hasInlineChoices(q) ? "" : q.choices
          .map((c, i) => `<p style="${font}margin:0 0 2pt 0;">${CHOICE_MARKS[i]}&nbsp;${escapeHtml(oneLine(stripMark(c)))}</p>`)
          .join("");

  const answerBody =
    q.format === "constructed"
      ? `<p style="${font}"><b>[모범 답안]</b><br>${escapeHtml(q.modelAnswer ?? "")}</p>` +
        `<p style="${font}"><b>[채점 기준]</b><br>${escapeHtml(q.scoringCriteria ?? "")}</p>`
      : `<p style="${font}"><b>[정답]</b> ${CHOICE_MARKS[q.answer]}</p>`;

  const answer = includeAnswer
    ? `<div style="margin-top:14pt;padding-top:10pt;border-top:1px dashed #888;">` +
      `<p style="${font}"><b>[2022 개정 성취기준 연계 후보]</b> ${escapeHtml(q.achievementStandard)} ${escapeHtml(cleanAchievementDesc(q.achievementDesc))}</p>` +
      answerBody +
      `<p style="${font}"><b>[해설]</b><br>${escapeHtml(q.explanation)}</p>` +
      (q.answerEvidence ? `<p style="${font}"><b>[정답 근거]</b> ${escapeHtml(q.answerEvidence)}</p>` : "") +
      (q.intent ? `<p style="${font}"><b>[출제 의도]</b> ${escapeHtml(q.intent)}</p>` : "") +
      (q.choiceAnalysis?.map((v,i)=>`<p style="${font}">${CHOICE_MARKS[i]} ${escapeHtml(cleanChoiceAnalysis(v))}</p>`).join("") ?? "") +
      (q.translation ? `<p style="${font}"><b>[해석]</b><br>${escapeHtml(q.translation)}</p>` : "") +
      (q.vocabulary ? `<p style="${font}"><b>[어휘]</b> ${escapeHtml(q.vocabulary)}</p>` : "") +
      `</div>`
    : "";

  return (
    `<html><head><meta charset="utf-8"></head><body>` +
    `<p style="${font}"><b>${number}.&nbsp;${escapeHtml(cleanStem(q.instruction))}</b></p>` +
    boxHtml +
    `<table border="1" cellspacing="0" cellpadding="8" style="border-collapse:collapse;width:100%;border:1px solid #000;margin-bottom:10pt;">` +
    `<tr><td style="${font}">${passageLabel}${passageParts({...q,passage:body}).map(p=>p.underline?`<u>${escapeHtml(p.text)}</u>`:escapeHtml(p.text)).join("")}${notes.map(n=>`<p align="right" style="text-align:right;font-size:9pt;margin:0;">${escapeHtml(n)}</p>`).join("")}</td></tr></table>` +
    choices +
    answer +
    `</body></html>`
  );
}

function buildPlainText(q: Question, includeAnswer: boolean, number = 1) {
  const lines: string[] = [
    `${number}. ${cleanStem(q.instruction)}`,
    "",
  ];

  if (q.boxContent) {
    lines.push("[제시문/박스]", q.boxContent, "");
  }

  const {body,notes}=splitPassageNotes(q.passage);
  lines.push(
    q.area === "listening" ? `[Listening Script]\n${stripUnderlineTags(body)}` : passageParts({...q,passage:body}).map(p=>p.text).join(""),
    ...notes,
    "",
    ...(q.format === "constructed"
      ? ["답: ______________________________"]
      : hasInlineChoices(q) ? [] : q.choices.map((c, i) => `${CHOICE_MARKS[i]} ${oneLine(stripMark(c))}`))
  );

  if (includeAnswer) {
    lines.push(
      "",
      `[2022 개정 성취기준 연계 후보] ${q.achievementStandard} ${cleanAchievementDesc(q.achievementDesc)}`,
      ...(q.format === "constructed"
        ? [`[모범 답안] ${q.modelAnswer ?? ""}`, "", "[채점 기준]", q.scoringCriteria ?? ""]
        : [`[정답] ${CHOICE_MARKS[q.answer]}`]),
      "",
      `[해설]`,
      q.explanation
    );
    if(q.answerEvidence) lines.push("[정답 근거]",q.answerEvidence);
    if(q.intent) lines.push("[출제 의도]",q.intent);
    if(q.choiceAnalysis?.length) lines.push("[선지별 풀이]",...q.choiceAnalysis.map((v,i)=>`${CHOICE_MARKS[i]} ${cleanChoiceAnalysis(v)}`));
    if (q.translation) lines.push("", "[해석]", q.translation);
    if (q.vocabulary) {
      lines.push("", `[어휘] ${q.vocabulary}`);
    }
  }

  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* Web Speech API (TTS)                                                */
/* ------------------------------------------------------------------ */
const FEMALE_RE = /female|woman|samantha|zira|aria|jenny|susan|karen|victoria|libby|sonia|google us english/i;
const MALE_RE = /\bmale|\bman\b|david|mark|guy|daniel|alex|fred|ryan|george|google uk english male/i;

function pickVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { female: null, male: null };
  }
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith("en"));
  const us = voices.filter((v) => v.lang.toLowerCase().includes("us"));
  const pool = us.length ? us : voices;
  const female = pool.find((v) => FEMALE_RE.test(v.name)) ?? pool[0] ?? null;
  const male = pool.find((v) => MALE_RE.test(v.name) && v !== female) ?? pool[1] ?? female;
  return { female, male };
}

/* ------------------------------------------------------------------ */
/* PreviewPanel                                                        */
/* ------------------------------------------------------------------ */

export default function PreviewPanel({
  question,
  loading,
  onChange,
  onToast,
  questionNumber = 1,
  onGenerateSet,
  generatingSet = false,
  onSave, onReview, onPaper,
}: PreviewPanelProps) {
  const [speaking, setSpeaking] = useState(false);
  const [showAnswer, setShowAnswer] = useState(true);
  const [detailTab,setDetailTab] = useState<"all"|"question"|"translation"|"explanation"|"tools">("all");
  const [movingAnswer,setMovingAnswer] = useState(false);
  const [candidate,setCandidate] = useState<{original:Question; revised:Question}|null>(null);
  const currentQuestion = useRef(question);
  currentQuestion.current = question;

  /* ── 출제자 모드 / 학생 응시 모드 ── */
  const [studentMode, setStudentMode] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [studentText, setStudentText] = useState("");
  const [graded, setGraded] = useState(false);

  /* ── 어휘 수준 점검 ── */
  const [vocabLevel, setVocabLevel] = useState<Level>(question?.level ?? "elementary");
  const [glosses, setGlosses] = useState<VocabGloss[]>([]);
  const [ignoredWords, setIgnoredWords] = useState<Set<string>>(() => new Set());

  // 보이스 사전 로드 및 언마운트 정리
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.getVoices();
    const noop = () => {};
    window.speechSynthesis.addEventListener("voiceschanged", noop);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", noop);
      window.speechSynthesis.cancel();
    };
  }, []);

  if (loading) return <LoadingCard />;
  if (!question) return <EmptyCard />;

  const q = question;
  const update = (patch: Partial<Question>) => { if(patch.passage!==undefined && patch.passage!==q.passage)setGlosses([]); onChange({ ...q, ...patch, reviewStatus:"draft", ...(patch.passage!==undefined||patch.choices!==undefined||patch.instruction!==undefined?{choiceAnalysis:undefined,answerEvidence:undefined}:{}) }); };
  const answerVisible = studentMode ? graded : showAnswer;
  const linkedKind = linkedAnswerKind(q);
  const inlineChoices=hasInlineChoices(q);
  const changeAnswer = async (i:number) => {
    if(i===q.answer || movingAnswer) return;
    if(canMoveAnswer(q)) { const moved=moveAnswer(q,i); onChange(moved); onToast("정답 선지 위치를 교환했습니다. 해설을 최종 확인하세요."); return; }
    if(!linkedKind) return;
    setCandidate(null); setMovingAnswer(true);
    try {
      const res=await fetch('/api/reposition-answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,target:i})});
      const data=await res.json();
      if(!res.ok || !data.question) throw new Error(data.error || '정답 위치 변경에 실패했습니다.');
      if(currentQuestion.current!==q) { onToast('문항이 변경되어 AI 수정 결과를 적용하지 않았습니다.'); return; }
      setCandidate({original:q,revised:data.question});
    } catch(err) { onToast((err instanceof Error?err.message:'수정 실패')+' 기존 문항은 유지됩니다.'); }
    finally { setMovingAnswer(false); }
  };

  const glossMap = new Map(glosses.map((g) => [g.word, g]));
  const extraSet = new Set(glosses.map((g) => g.word));

  const switchMode = (toStudent: boolean) => {
    setStudentMode(toStudent);
    setSelectedChoice(null);
    setStudentText("");
    setGraded(false);
  };

  const handleAddAnnotations = (annotations: string[]) => {
    const existing = new Set(q.passage.split("\n").map((l) => l.trim()));
    const fresh = annotations.filter((a) => a && !existing.has(a.trim()));
    if (fresh.length === 0) {
      onToast("이미 지문에 같은 주석이 추가되어 있습니다.");
      return;
    }
    const separator = q.passage.trimEnd().split("\n").some((l) => /^\s*\*/.test(l)) ? "\n" : "\n\n";
    update({ passage: `${q.passage.trimEnd()}${separator}${fresh.join("\n")}` });
    onToast(`📝 주석 ${fresh.length}개를 지문 아래에 추가했습니다.`);
  };

  const handleSpeak = () => {
    if (!("speechSynthesis" in window)) {
      onToast("이 브라우저는 음성 합성(TTS)을 지원하지 않습니다. Chrome 또는 Edge 브라우저를 사용해 주세요.");
      return;
    }
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();

    const { female, male } = pickVoices();
    const lines = q.passage.split("\n").map((l) => l.trim()).filter(Boolean);
    const utterances = lines.map((line) => {
      const m = line.match(/^(M|W|Man|Woman|Boy|Girl|A|B)\s*:\s*(.*)$/i);
      const speaker = m?.[1].toUpperCase();
      const text = m ? m[2] : line;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = q.level === "elementary" ? 0.85 : 0.95;
      const isMale = speaker === "M" || speaker === "MAN" || speaker === "BOY" || speaker === "A";
      const voice = isMale ? male : female;
      if (voice) u.voice = voice;
      u.pitch = isMale ? 0.9 : 1.1;
      return u;
    });

    if (!utterances.length) return;
    const last = utterances[utterances.length - 1];
    last.onend = () => setSpeaking(false);
    last.onerror = () => setSpeaking(false);
    utterances.forEach((u) => synth.speak(u));
    setSpeaking(true);
  };

  const handleCopyHwp = async () => {
    const html = buildHwpHtml(q, answerVisible, questionNumber);
    const text = buildPlainText(q, answerVisible, questionNumber);
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      onToast("📋 한글(HWP) 서식으로 복사되었습니다! 한글 문서에 Ctrl+V로 붙여넣으세요.");
    } catch {
      onToast("클립보드 복사에 실패했습니다. 브라우저 권한을 확인해 주세요.");
    }
  };

  const isGrammar = q.categoryKey === "D" && q.area === "reading";

  return (
    <div className="mx-auto w-full max-w-[840px] studio-preview" data-detail={studentMode?"all":detailTab} onCopy={e=>{
      const sel=window.getSelection();
      if(!sel||sel.isCollapsed||!sel.rangeCount||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLInputElement)return;
      const fragment=sel.getRangeAt(0).cloneContents();
      const holder=document.createElement('div');holder.append(fragment);
      if(!holder.querySelector('.studio-choice-row,.studio-choice-marker'))return;
      holder.querySelectorAll('.studio-choice-row').forEach(row=>{
        const p=document.createElement('p');p.style.margin='0 0 2pt';
        p.textContent=(row.textContent??'').replace(/\s+/g,' ').trim().replace(/^([①②③④⑤])\s*/, '$1 ');row.replaceWith(p);
      });
      const plain=sel.toString().replace(/(^|\n)([①②③④⑤])[ \t]*\r?\n[ \t]*(?=\S)/g,'$1$2 ').replace(/(^|\n)([①②③④⑤])(?=[A-Za-z가-힣])/g,'$1$2 ');
      e.clipboardData.setData('text/plain',plain);e.clipboardData.setData('text/html',holder.innerHTML);e.preventDefault();
    }}>
      {!studentMode && (onSave||onReview||onPaper) && (
        <div className="studio-quick-actions print:hidden" role="group" aria-label="문항 주요 작업">
          <div className="studio-action-heading"><strong>문항 관리</strong><span>{q.reviewStatus==='approved'?'검토 완료':q.reviewStatus==='reviewing'?'검토 중':'초안'}</span></div>
          <div className="studio-action-buttons">
            {onSave&&<button type="button" className="studio-action-save" onClick={()=>onSave(q)}><StudioIcon name="archive" size={21}/>문항 저장</button>}
            {onReview&&<button type="button" className="studio-action-review" onClick={()=>onReview(q)}><StudioIcon name="all" size={21}/>문항 검토</button>}
            {onPaper&&<button type="button" className="studio-action-paper" onClick={()=>onPaper(q)}><StudioIcon name="generate" size={21}/>문제지에 추가</button>}
          </div>
        </div>
      )}
      {/* 상단 메타데이터 배지 툴바 */}
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-700">
          {AREA_LABELS[q.area]}
        </span>
        <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
          {LEVEL_LABELS[q.level]}
        </span>
        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 border border-orange-200">
          난이도 {DIFFICULTY_LABELS[q.difficulty]}
        </span>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold border ${
            q.source === "ai"
              ? "bg-teal-50 text-teal-700 border-teal-200"
              : "bg-amber-50 text-amber-700 border-amber-200"
          }`}
        >
          {q.source === "ai" ? "🤖 AI 신규 출제" : "📦 내장 예시 템플릿"}
        </span>
        <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
          {q.categoryLabel}
        </span>
        {q.subType && (
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 border border-teal-200">
            {q.subType}
          </span>
        )}
        {isGrammar && q.grammarTargets?.length > 0 && (
          <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700 border border-purple-200">
            문법: {q.grammarTargets.join(", ")}
          </span>
        )}
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
          주제: {q.topic}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          {!studentMode && (
            <label className="flex cursor-pointer select-none items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={showAnswer}
                onChange={(e) => {setShowAnswer(e.target.checked);if(!e.target.checked&&(detailTab==="translation"||detailTab==="explanation"))setDetailTab("question");}}
                className="h-4 w-4 accent-teal-600"
              />
              정답·해설 표시 (교사용)
            </label>
          )}
          <div role="tablist" aria-label="시험지 모드 전환" className="inline-flex rounded-xl bg-slate-200/80 p-1">
            <button
              role="tab"
              aria-selected={!studentMode}
              onClick={() => switchMode(false)}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                !studentMode ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ✏️ 출제자 모드
            </button>
            <button
              role="tab"
              aria-selected={studentMode}
              onClick={() => switchMode(true)}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                studentMode ? "bg-teal-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              📝 학생 응시 모드
            </button>
          </div>
        </div>
      </div>

      {/* 2022 개정 성취기준 연계 후보 표시 배너 */}
      <div className="mb-4 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/80 px-4 py-2.5 text-xs text-teal-950 print:hidden">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-teal-600 px-2 py-0.5 font-bold text-white text-[11px]">
            2022 개정 성취기준 연계 후보
          </span>
          <span className="font-mono font-bold text-teal-900">{q.achievementStandard}</span>
          <span className="text-teal-800">{cleanAchievementDesc(q.achievementDesc)}</span>
        </div>
      </div>

      {!studentMode && <div className="studio-preview-tabs print:hidden" role="group" aria-label="문항 상세 보기">{([['all','전체'],['question','문항'],['translation','해석'],['explanation','정답·해설'],['tools','편집·관리']] as const).map(([value,label])=><button key={value} type="button" aria-pressed={detailTab===value} onClick={()=>{setDetailTab(value);if(value==='translation'||value==='explanation')setShowAnswer(true)}}>{label}</button>)}</div>}

      {/* 실제 시험지 카드 */}
      <article className="exam-paper rounded-2xl border border-slate-300 bg-white px-10 py-9 shadow-[0_4px_24px_rgba(15,23,42,0.06)] print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <div className="studio-question-content"><header className="mb-6 border-b-2 border-slate-900 pb-3">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-widest text-slate-500">
                2022 개정 교육과정 기반 형성평가
              </p>
              <h1 className="mt-1 text-xl font-bold text-slate-900">
                영어과 {AREA_LABELS[q.area]} 평가 문항
              </h1>
            </div>
            <div className="flex gap-4 text-sm text-slate-700">
              <span>
                학년/반 <span className="inline-block w-14 border-b border-slate-400" />
              </span>
              <span>
                이름 <span className="inline-block w-20 border-b border-slate-400" />
              </span>
            </div>
          </div>
        </header>

        {/* 듣기 문항인 경우 원어민 음성 재생 바 */}
        {q.area === "listening" && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 print:hidden">
            <div className="text-sm text-teal-950">
              <p className="font-bold flex items-center gap-1.5">
                <span>🎧</span> 원어민 대본 청취 (TTS 음성 합성)
              </p>
              <p className="text-xs text-teal-800/80 mt-0.5">
                남성(M)과 여성(W) 목소리를 구분하여 자연스러운 억양으로 재생합니다.
              </p>
            </div>
            <button
              onClick={handleSpeak}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white shadow-sm transition ${
                speaking ? "bg-rose-600 hover:bg-rose-700" : "bg-teal-600 hover:bg-teal-700"
              }`}
            >
              {speaking ? (
                <>
                  <span className="flex h-3 items-end gap-0.5">
                    <span className="h-full w-0.5 animate-pulse bg-white" />
                    <span className="h-2/3 w-0.5 animate-pulse bg-white [animation-delay:150ms]" />
                    <span className="h-full w-0.5 animate-pulse bg-white [animation-delay:300ms]" />
                  </span>
                  음성 중지
                </>
              ) : (
                <>▶ 원어민 음성 재생</>
              )}
            </button>
          </div>
        )}

        {/* 문항 발문 */}
        <div className="mb-4 text-[16px] leading-relaxed">
          <span className="text-[17px] font-bold text-slate-900">{questionNumber}. </span>
          <EditableText
            value={cleanStem(q.instruction)}
            inline
            onChange={(v) => update({ instruction: v })}
            readOnly={studentMode}
            className="flex-1 text-[16px] font-bold leading-relaxed text-slate-900"
          />
        </div>

        {/* 순서배열 / 문장삽입 / 요약문 등의 주어진 글 박스 */}
        {q.boxContent && (
          <div className="mb-4 rounded-sm border-2 border-slate-700 bg-slate-50/60 px-5 py-3.5">
            <EditableText
              value={q.boxContent}
              onChange={(v) => update({ boxContent: v })}
              readOnly={studentMode}
              multiline
              className="font-serif text-[15.5px] leading-relaxed text-slate-900 whitespace-pre-line"
            />
          </div>
        )}

        {/* 본문 지문 / 듣기 스크립트 */}
        <div
          className={`mb-6 rounded-sm border border-slate-800 px-5 py-4 ${
            q.area === "listening" && !answerVisible ? "print:hidden" : ""
          }`}
        >
          {q.area === "listening" && (
            <p className="mb-1.5 px-1.5 text-xs font-bold tracking-wider text-slate-500">
              [LISTENING SCRIPT]
            </p>
          )}
          <EditableText
            value={q.passage}
            onChange={(v) => update({ passage: v })}
            readOnly={studentMode}
            renderDisplay={
              (v) => {const {body,notes}=splitPassageNotes(v);return <>{passageParts({...q,passage:body}).map((p,i) => p.underline ? <u key={i}>{p.text}</u> : <span key={i}>{studentMode?p.text:renderHighlighted(p.text, vocabLevel, extraSet, ignoredWords, glossMap)}</span>)}{notes.length>0&&<div className="studio-passage-notes">{notes.map((n,i)=><div key={i}>{n}</div>)}</div>}</>;}
            }
            multiline
            className="font-serif text-[16px] leading-[1.85] text-slate-900 whitespace-pre-line"
          />
        </div>

        {/* 서술형 답안 작성란 */}
        {q.format === "constructed" &&
          (studentMode ? (
            <div className="mb-4 space-y-2 pt-1">
              <label className="block text-[15px] font-semibold text-slate-800">학생 답안 작성</label>
              <textarea
                value={studentText}
                onChange={(e) => setStudentText(e.target.value)}
                disabled={graded}
                rows={3}
                placeholder="여기에 답안을 작성한 뒤 아래 [답안 확인하기]를 누르세요."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-serif text-[15px] text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200 disabled:bg-slate-50"
              />
            </div>
          ) : (
            <div className="mb-4 space-y-5 pt-2">
              <p className="text-[15px] font-semibold text-slate-800">답:</p>
              {[0, 1, 2].map((i) => (
                <div key={i} className="border-b border-slate-400" />
              ))}
            </div>
          ))}

        {/* 5지선다 선지 */}
        {q.format !== "constructed" && (!inlineChoices || studentMode) && (
          <div className={inlineChoices?"mb-4 flex flex-wrap gap-2 print:hidden":"mb-4 space-y-1.5"}>
            {q.choices.map((choice, i) => {
              const rawChoice = oneLine(stripMark(choice));
              if (studentMode) {
                const isPicked = selectedChoice === i;
                const isCorrect = q.answer === i;
                let rowStyle = "border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50/40";
                if (graded) {
                  if (isCorrect) rowStyle = "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500";
                  else if (isPicked) rowStyle = "border-rose-400 bg-rose-50 ring-1 ring-rose-400";
                  else rowStyle = "border-slate-200 bg-white opacity-70";
                } else if (isPicked) {
                  rowStyle = "border-teal-500 bg-teal-50 ring-1 ring-teal-500";
                }
                return (
                  <div key={i}>
                    <button
                      type="button"
                      disabled={graded}
                      onClick={() => setSelectedChoice(i)}
                      className={`flex w-full items-start gap-2 rounded-xl border px-3.5 py-2.5 text-left transition ${rowStyle}`}
                    >
                      <span
                        className={`w-6 shrink-0 pt-0.5 text-center text-[16px] font-bold ${
                          graded && isCorrect
                            ? "text-emerald-700"
                            : graded && isPicked
                              ? "text-rose-600"
                              : isPicked
                                ? "text-teal-700"
                                : "text-slate-700"
                        }`}
                      >
                        {CHOICE_MARKS[i]}
                      </span>
                      <span
                        className={`flex-1 text-[15.5px] leading-relaxed ${
                          q.area === "reading" ? "font-serif" : ""
                        } text-slate-800`}
                      >
                        {!inlineChoices && rawChoice}
                      </span>
                      {graded && isCorrect && (
                        <span className="shrink-0 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          정답
                        </span>
                      )}
                      {graded && isPicked && !isCorrect && (
                        <span className="shrink-0 rounded bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                          내 선택
                        </span>
                      )}
                    </button>
                  </div>
                );
              }
              return (
                <div key={i} className="studio-choice-row">
                  <span
                    className={`studio-choice-marker text-[16px] ${
                      showAnswer && q.answer === i
                        ? "font-bold text-teal-600 print:text-slate-900"
                        : "text-slate-800"
                    }`}
                  >
                    {CHOICE_MARKS[i]}{" "}
                  </span>
                  <EditableText
                    value={rawChoice}
                    inline
                    onChange={(v) => {
                      const choices = [...q.choices];
                      choices[i] = v;
                      update({ choices });
                    }}
                    className={`flex-1 text-[15.5px] leading-relaxed ${
                      q.area === "reading" ? "font-serif" : ""
                    } text-slate-800`}
                  />
                </div>
              );
            })}
          </div>
        )}

        {!studentMode && inlineChoices && <details className="mb-4 text-sm print:hidden"><summary className="cursor-pointer text-slate-600">밑줄 평가 표현 편집</summary><div className="mt-2 space-y-2">{q.choices.map((choice,i)=><div key={i} className="flex gap-2"><span>{CHOICE_MARKS[i]}</span><EditableText value={choice} onChange={v=>{const start=q.passage.indexOf(CHOICE_MARKS[i])+1;const tail=q.passage.slice(start);const lead=tail.match(/^\s*/)?.[0]??'';const at=start+lead.length;const choices=[...q.choices];choices[i]=v.trim();const passage=q.passage.slice(0,at)+v.trim()+q.passage.slice(at+choice.length);const revised={...q,choices,passage};if(!validateMarkedQuestion(revised)){onToast('밑줄은 한 단어 또는 필수 최소 어구만 허용합니다.');return;}update({choices,passage});}} className="flex-1 font-serif"/></div>)}</div></details>}

        {/* 학생 응시 모드: 채점하기 / 결과 배너 / 다시 풀기 */}
        {studentMode && (
          <div className="mt-5 flex flex-wrap items-center gap-3 print:hidden">
            {!graded ? (
              <button
                type="button"
                disabled={q.format !== "constructed" ? selectedChoice === null : !studentText.trim()}
                onClick={() => setGraded(true)}
                className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-teal-300"
              >
                {q.format === "constructed" ? "✓ 답안 확인 및 해설 보기" : "✓ 채점하기"}
              </button>
            ) : (
              <>
                {q.format !== "constructed" && (
                  <div
                    className={`rounded-xl px-4 py-2.5 text-sm font-bold ${
                      selectedChoice === q.answer
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {selectedChoice === q.answer
                      ? "🎉 정답입니다!"
                      : `아쉽습니다. 정답은 ${CHOICE_MARKS[q.answer]}번입니다.`}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChoice(null);
                    setStudentText("");
                    setGraded(false);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  ↺ 다시 풀기
                </button>
              </>
            )}
          </div>
        )}

        </div>
        {/* 정답 및 해설 섹션 */}
        {answerVisible && (
          <section className="studio-answer-content mt-8 rounded-xl border border-teal-200 bg-teal-50/40 px-6 py-5 print:mt-8 print:rounded-none print:border-x-0 print:border-b-0 print:border-t print:border-dashed print:border-slate-400 print:bg-transparent print:px-0">
            <div className="studio-explanation-content">{q.format === "constructed" ? (
              <div className="mb-4 space-y-3">
                <div>
                  <p className="mb-1 text-sm font-bold text-teal-900 print:text-slate-900">[모범 답안]</p>
                  <EditableText
                    value={q.modelAnswer ?? ""}
                    onChange={(v) => update({ modelAnswer: v })}
                    multiline
                    className="font-serif text-[15px] leading-relaxed text-teal-800 whitespace-pre-line print:text-slate-900"
                  />
                </div>
                <div>
                  <p className="mb-1 text-sm font-bold text-teal-900 print:text-slate-900">[채점 기준]</p>
                  <EditableText
                    value={q.scoringCriteria ?? ""}
                    onChange={(v) => update({ scoringCriteria: v })}
                    multiline
                    className="text-sm leading-relaxed text-slate-800 whitespace-pre-line"
                  />
                </div>
              </div>
            ) : (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-teal-900 print:text-slate-900">
                [정답]
              </span>
              <span className="text-[17px] font-bold text-teal-700 print:text-slate-900">
                {CHOICE_MARKS[q.answer]}
              </span>
              {!studentMode && (canMoveAnswer(q)||linkedKind) && <div className="ml-auto flex flex-wrap items-center gap-1 print:hidden" role="group" aria-label="정답 위치 변경">
                <span className="mr-1 text-xs text-slate-500">정답 위치 변경</span>
                {CHOICE_MARKS.map((mark,i)=><button key={mark} type="button" disabled={movingAnswer||q.answer===i} aria-pressed={q.answer===i} aria-label={`정답 위치 ${mark}로 변경`} onClick={()=>void changeAnswer(i)} className={`h-8 w-8 rounded-md border text-sm font-semibold transition ${q.answer===i?'border-teal-700 bg-teal-700 text-white':'border-slate-300 bg-white text-slate-700 hover:border-teal-500 disabled:opacity-50'}`}>{mark}</button>)}
              </div>}
            </div>
            )}
            {!studentMode && q.format==='mcq' && <div className="mb-2 print:hidden">
            {!studentMode && q.format === "mcq" && !canMoveAnswer(q) && <p className="mt-1 text-xs text-slate-500 print:hidden">{linkedKind ? '정답 위치 변경 시 AI가 지문·선지·해설·해석을 수정합니다. 결과를 확인한 후 적용하세요.' : '이 유형은 정답 위치 자동 변경을 지원하지 않습니다.'}</p>}
            {movingAnswer && <p role="status" className="mt-1 text-xs font-semibold text-teal-700 print:hidden">새 정답 위치에 맞춰 문항 수정 중…</p>}
            {!studentMode && candidate && candidate.original===q && <div className="mt-3 rounded-lg border border-teal-300 bg-white p-4 space-y-3 print:hidden">
              <p className="font-bold text-teal-900">수정 결과 확인 · 정답 {CHOICE_MARKS[q.answer]} → {CHOICE_MARKS[candidate.revised.answer]}</p>
              <p className="text-xs text-slate-600">번호와 지문 구조 검사를 통과했습니다. 정답 유일성과 해석의 정확성을 직접 확인한 후 적용하세요.</p>
              {([['기존 문항',q],['수정 문항',candidate.revised]] as const).map(([label,item])=><div key={label} className="rounded border p-3 text-sm whitespace-pre-wrap"><p className="font-bold mb-2">{label}</p>{item.boxContent && <p className="mb-2">[제시문] {item.boxContent}</p>}<p>{passageParts(item).map((p,i)=>p.underline?<u key={i}>{p.text}</u>:<span key={i}>{p.text}</span>)}</p><p className="mt-2">{item.choices.map((c,i)=>`${CHOICE_MARKS[i]} ${oneLine(stripMark(c))}`).join('\n')}</p><p className="mt-2">[정답] {CHOICE_MARKS[item.answer]}</p><p>[해설] {item.explanation}</p><p>[해석] {item.translation}</p></div>)}
              <div className="flex gap-2"><button type="button" className="rounded bg-teal-700 px-4 py-2 text-white text-sm font-bold" onClick={()=>{onChange(candidate.revised);setGlosses([]);setCandidate(null);onToast('수정 문항을 적용했습니다.');}}>수정 적용</button><button type="button" className="rounded border px-4 py-2 text-sm" onClick={()=>setCandidate(null)}>원본 유지</button></div>
            </div>}
            </div>}

            <p className="mb-1.5 text-sm font-bold text-teal-950 print:text-slate-900">
              [상세 해설]
            </p>
            <EditableText
              value={q.explanation}
              onChange={(v) => update({ explanation: v })}
              multiline
              className="text-sm leading-relaxed text-slate-800"
            />

            {q.answerEvidence && <div className="mt-3 text-sm"><b>[정답 근거]</b><p className="whitespace-pre-wrap">{q.answerEvidence}</p></div>}
            {q.intent && <div className="mt-3 text-sm"><b>[출제 의도]</b><p>{q.intent}</p></div>}
            {!!q.choiceAnalysis?.length && <div className="mt-3 space-y-1 text-sm"><b>[선지별 풀이]</b>{q.choiceAnalysis.map((v,i)=><p key={i}>{CHOICE_MARKS[i]} {cleanChoiceAnalysis(v)}</p>)}</div>}
            </div>
            <div className="studio-translation-content mt-3.5 border-t border-teal-200/60 pt-3">
              <p className="mb-1 text-sm font-bold text-teal-950">[해석]</p>
              <EditableText value={q.translation ?? ""} onChange={v => update({translation:v})} readOnly={studentMode} multiline className="text-sm leading-relaxed text-slate-800 whitespace-pre-line" />
              {!q.translation && <p className="text-xs text-slate-500 print:hidden">기존 문항에는 해석이 없을 수 있습니다. 직접 입력하세요.</p>}
            </div>
            {q.vocabulary && (
              <div className="studio-translation-content mt-3.5 border-t border-teal-200/60 pt-3">
                <p className="text-xs font-bold text-slate-600 mb-1">[주요 어휘]</p>
                <EditableText
                  value={q.vocabulary}
                  onChange={(v) => update({ vocabulary: v })}
                  multiline
                  className="text-xs leading-relaxed text-slate-700"
                />
              </div>
            )}
          </section>
        )}
      </article>

      <div className="studio-editing-content">
      {!studentMode && <EditorialPanel key={q.id} q={q} onChange={onChange}/>}
      {/* 어휘 수준 점검 (출제자 모드) */}
      {!studentMode && (
        <VocabCheckPanel
          text={q.passage}
          level={vocabLevel}
          onLevelChange={(l)=>{setVocabLevel(l);setGlosses([])}}
          glosses={glosses}
          onGlossesChange={setGlosses}
          ignored={ignoredWords}
          onIgnore={(w) => setIgnoredWords((prev) => new Set(prev).add(w))}
          onAddAnnotations={handleAddAnnotations}
          onToast={onToast}
        />
      )}

      {!studentMode && (
        <p className="mt-3 text-center text-xs text-slate-500 print:hidden">
          💡 발문, 지문, 선지, 해설, 어휘를 화면에서 직접 클릭하여 언제든지 자유롭게 수정할 수 있습니다.
        </p>
      )}

      {!studentMode && <section className="mt-6 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm space-y-5 print:hidden">
        <div><h3 className="text-lg font-bold text-slate-900">문항 관리</h3><p className="mt-1 text-sm text-slate-500">개발한 문항을 저장하고 검토하거나 평가 자료로 활용하세요.</p></div>
        <div><p className="mb-2 text-sm font-semibold text-slate-700">검토 상태</p><div className="grid grid-cols-1 gap-1 rounded-xl bg-slate-100 p-1 sm:grid-cols-3" role="group" aria-label="검토 상태">{([['draft','초안'],['reviewing','검토 중'],['approved','개발자 검토 완료']] as const).map(([value,label])=><button key={value} type="button" aria-pressed={(q.reviewStatus??'draft')===value} onClick={()=>onChange({...q,reviewStatus:value})} className={`rounded-lg px-2 py-3 text-sm font-semibold ${(q.reviewStatus??'draft')===value?'bg-white text-teal-800 shadow-sm ring-1 ring-teal-200':'text-slate-600 hover:bg-white/70'}`}>{label}</button>)}</div></div>
        {onGenerateSet&&<div className="border-t border-slate-100 pt-4"><h4 className="mb-3 text-sm font-bold text-slate-700">추가 문항 개발</h4><button disabled={generatingSet} onClick={onGenerateSet} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-left text-sm font-semibold flex items-center gap-3 hover:bg-teal-50 disabled:opacity-50"><StudioIcon name="transform" size={22}/><span>{generatingSet?"생성 중...":"이 지문으로 내신 변형 3종 세트 생성"}</span></button></div>}
        <div className="border-t border-slate-100 pt-4"><h4 className="mb-3 text-sm font-bold text-slate-700">복사 및 내보내기</h4><div className="grid gap-2 sm:grid-cols-2"><button onClick={handleCopyHwp} className="rounded-xl border border-slate-200 px-3 py-4 text-sm font-semibold flex flex-col items-center gap-2 hover:bg-slate-50"><StudioIcon name="transform" size={22}/>한글(HWP) 서식 복사</button><button onClick={()=>window.print()} className="rounded-xl border border-slate-200 px-3 py-4 text-sm font-semibold flex flex-col items-center gap-2 hover:bg-slate-50"><StudioIcon name="paper" size={22}/>인쇄 / PDF 저장</button></div></div>
      </section>}
      </div>

    </div>
  );
}

function EmptyCard() {
  return (
    <div className="mx-auto flex h-full min-h-[540px] w-full max-w-[840px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/70 px-8 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl">
        📖
      </div>
      <h2 className="text-lg font-bold text-slate-900">2022 개정 영어과 문항 출제기</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        왼쪽 패널에서 원하는 영역(독해/듣기), 학교급 난이도, 문항 분류(대의/논리/세부/어법), 주제를 선택한 후
        <br />
        <b className="text-teal-600">[문항 생성하기]</b> 버튼을 누르면 카테고리에 맞는 실제 문항이 출제됩니다.
      </p>
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="mx-auto w-full max-w-[840px]">
      <div className="mb-4 flex items-center gap-2 text-sm font-bold text-teal-700">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-200 border-t-teal-600" />
        2022 개정 교육과정 기준에 맞추어 맞춤형 문항을 출제하고 있습니다...
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-200 bg-white px-10 py-9 shadow-sm">
        <div className="mb-8 h-6 w-1/3 rounded bg-slate-200" />
        <div className="mb-5 h-5 w-3/4 rounded bg-slate-200" />
        <div className="mb-6 space-y-3 rounded border border-slate-200 p-5">
          {[100, 95, 98, 90, 96, 60].map((w, i) => (
            <div key={i} className="h-4 rounded bg-slate-100" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="space-y-3">
          {[40, 35, 45, 30, 38].map((w, i) => (
            <div key={i} className="h-4 rounded bg-slate-100" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
