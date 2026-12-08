import { CHOICE_MARKS, type Question } from './types';

// Only independent alternatives can be reordered. Passage-linked numbers are not alternatives.
export function canMoveAnswer(q: Question): boolean {
  if (q.format !== 'mcq' || q.choices.length !== 5 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer >= 5) return false;
  if (q.area !== 'reading' || q.categoryKey === 'D') return false;
  const kind = `${q.subType} ${q.instruction}`;
  if (/어법|문맥상 어휘|낱말|삽입|무관한|순서|위치|도표|그림/.test(kind)) return false;
  if (/[①②③④⑤]/.test(q.passage + (q.boxContent ?? '') + q.instruction)) return false;
  if (q.choices.some(c => /[①②③④⑤]|[1-5]\s*번\s*(선지|선택지|문장)/.test(c))) return false;
  return ['A','B','C'].includes(q.categoryKey);
}
export function moveAnswer(q: Question, next: number): Question {
  if (!canMoveAnswer(q) || !Number.isInteger(next) || next < 0 || next >= q.choices.length || next === q.answer) return q;
  const old = q.answer;
  const choices = [...q.choices];
  [choices[old], choices[next]] = [choices[next], choices[old]];
  const remap = (i: number) => i === old ? next : i === next ? old : i;
  // Single pass avoids replacing a reference twice. Only explicit choice marks / number labels.
  const remapText = (text:string) => text.replace(/[①②③④⑤]|(?:정답|오답|선지|선택지)\s*(?:은|는|이|가|:)?\s*[1-5]\s*번(?!째)|(?<!\d)[1-5]\s*번\s*(?:선지|선택지)/g, m => CHOICE_MARKS.includes(m) ? CHOICE_MARKS[remap(CHOICE_MARKS.indexOf(m))] : m.replace(/[1-5]/, n => String(remap(Number(n)-1)+1)));
  const explanation=remapText(q.explanation);
  const choiceAnalysis=q.choiceAnalysis?.length===5?q.choiceAnalysis.map(remapText):undefined;
  if(choiceAnalysis) [choiceAnalysis[old],choiceAnalysis[next]]=[choiceAnalysis[next],choiceAnalysis[old]];
  return {...q, choices, answer: next, explanation, choiceAnalysis, answerEvidence:q.answerEvidence?remapText(q.answerEvidence):undefined, reviewStatus:"draft"};
}

export function linkedAnswerKind(q: Question): 'insertion' | 'grammar' | 'vocabulary' | null {
  if (q.area !== 'reading' || q.format !== 'mcq' || q.choices.length !== 5 || !Number.isInteger(q.answer) || q.answer < 0 || q.answer > 4) return null;
  if (/문장\s*삽입|문장이\s*들어가/.test(`${q.subType} ${q.instruction}`)) return 'insertion';
  if (/어휘|낱말/.test(`${q.subType} ${q.instruction}`) && /[①②③④⑤]/.test(q.passage)) return 'vocabulary';
  if (q.categoryKey === 'D' || /어법상|어법\s*오류/.test(`${q.subType} ${q.instruction}`)) return 'grammar';
  return null;
}

const normalized = (s: string) => s.replace(/\s+/g, ' ').trim();
function orderedMarks(s: string) { return (s.match(/[①②③④⑤]/g) ?? []).join('') === CHOICE_MARKS.join(''); }
function insertionText(q: Question): string | null {
  if (!q.boxContent?.trim() || !orderedMarks(q.passage)) return null;
  const re = /\(\s*([①②③④⑤])\s*\)/g;
  if ([...q.passage.matchAll(re)].length !== 5) return null;
  return normalized(q.passage.replace(re, (_, mark) => mark === CHOICE_MARKS[q.answer] ? ` ${q.boxContent} ` : ' '));
}
function phraseAt(q: Question, i: number): string {
  return q.choices[i].replace(/^[①②③④⑤]\s*/, '').trim();
}
function segment(q: Question, i: number): string {
  const start = q.passage.indexOf(CHOICE_MARKS[i]);
  const end = i === 4 ? q.passage.length : q.passage.indexOf(CHOICE_MARKS[i+1]);
  return q.passage.slice(start+1, end);
}
function phraseMatches(q: Question, i: number): boolean {
  const phrase = phraseAt(q,i);
  const body = segment(q,i).trimStart();
  return Boolean(phrase && body.startsWith(phrase) && !/^[A-Za-z0-9]/.test(body.slice(phrase.length)));
}
// Structural checks only: language correctness and uniqueness still require editorial review.
export function validateLinkedRevision(old: Question, revised: Question, target: number): string | null {
  const kind = linkedAnswerKind(old);
  if (!kind || !Number.isInteger(target) || target < 0 || target > 4 || target === old.answer) return '정답 위치 변경 요청이 올바르지 않습니다.';
  if (revised.answer !== target || !revised.explanation?.trim() || !revised.translation?.trim() || !revised.passage?.trim() || !orderedMarks(revised.passage) || revised.choices.length !== 5) return '정답, 지문 번호, 해설 또는 해석이 일치하지 않습니다.';
  if (kind === 'insertion') {
    const before = insertionText(old), after = insertionText(revised);
    if (!before || before !== after || normalized(old.boxContent ?? '') === normalized(revised.boxContent ?? '') || old.passage === revised.passage) return '원래 완성 지문을 유지하면서 새로운 삽입 문장을 선정하지 못했습니다.';
    if (/\(\s*[①②③④⑤]\s*\)\s*\(\s*[①②③④⑤]\s*\)/.test(revised.passage) || /^\s*\(\s*①\s*\)|\(\s*⑤\s*\)\s*$/.test(revised.passage)) return '삽입 후보는 지문 내부의 서로 다른 문장 사이에 있어야 합니다.';
    if (revised.choices.some((c,i) => c.trim() !== CHOICE_MARKS[i])) return '삽입 위치 선지가 올바르지 않습니다.';
  } else {
    if (!orderedMarks(old.passage) || !CHOICE_MARKS.every((_,i)=>phraseMatches(old,i)&&phraseMatches(revised,i))) return '지문 속 번호와 선지 어구가 일치하지 않습니다.';
    if (phraseAt(old,old.answer) === phraseAt(revised,old.answer) || phraseAt(old,target) === phraseAt(revised,target)) return '기존 오류 수정과 새 오류 생성이 모두 필요합니다.';
    let expected = old.passage.slice(0,old.passage.indexOf(CHOICE_MARKS[0]));
    for(let i=0;i<5;i++) {
      const part = segment(old,i);
      const lead = part.match(/^\s*/)?.[0] ?? '';
      const phrase = phraseAt(old,i);
      if(i!==old.answer && i!==target && phrase!==phraseAt(revised,i)) return '다른 평가 위치가 변경되었습니다.';
      expected += CHOICE_MARKS[i] + lead + phraseAt(revised,i) + part.slice(lead.length+phrase.length);
    }
    if(normalized(expected)!==normalized(revised.passage)) return '기존 오류와 새 오류 이외의 지문 내용이 변경되었습니다.';
  }
  return null;
}
