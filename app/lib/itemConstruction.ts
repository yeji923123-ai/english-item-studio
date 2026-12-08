import { isGrammarCategory, type Question } from './types';
import { isMinimalGrammarTarget } from './passageMarkup';
import { comparablePassage } from './itemRules';

type Kind=Pick<Question,'area'|'categoryKey'|'subType'>;
export type ConstructionKind='marked'|'blank'|'order'|'insert'|'irrelevant'|'implied'|'unchanged';
export interface ConstructionPlan {targets:string[]; chunks:string[]; selected:number; replacement:string}
export interface ItemFields {passage:string;boxContent:string;choices:string[];answer:number;instruction:string}
const marks=['①','②','③','④','⑤'];
const arrays=['ACB','BAC','BCA','CAB','CBA'];
const norm=(s:string)=>s.replace(/\s+/g,' ').trim();
const word=/^[A-Za-z]+(?:[-’'][A-Za-z]+)*$/;
const sentenceEnd=/[.!?]["'”’)]?$/;
export function constructionKind(s:Kind):ConstructionKind|undefined {
 if(s.area!=='reading')return;
 if(isGrammarCategory(s.area,s.categoryKey)||s.subType==='문맥상 어휘 적절성')return 'marked';
 switch(s.subType){
 case '빈칸 추론':return 'blank';case '글의 순서 배열(A-B-C)':return 'order';case '문장 삽입':return 'insert';case '무관한 문장 찾기':return 'irrelevant';case '함축 의미 추론':return 'implied';
 case '글의 주제':case '글의 제목':case '글의 요지':case '필자의 주장':case '요약문 완성':case '요약문 빈칸 완성(서술형)':case '주제문/요지 영작':case '본문 내용 기반 영어로 답하기':return 'unchanged';
 }
}
export const PLAN_SCHEMA={type:'OBJECT',properties:{targets:{type:'ARRAY',items:{type:'STRING'}},chunks:{type:'ARRAY',items:{type:'STRING'}},selected:{type:'INTEGER'},replacement:{type:'STRING'}},required:['targets','chunks','selected','replacement']};
export function constructionGuide(k:ConstructionKind):string {
 const guides:Record<ConstructionKind,string>={
 marked:'targets: 정상 원문에 그대로 있는 평가 표현 5개를 등장 순서대로. selected: 오류로 바꿀 0~4 위치. replacement: 그 표현을 대체할 오류 표현 하나. 한 단어 원칙, 문법상 필수인 최소 어구만 예외. choices는 변경된 5개 표현, answer는 selected. 나머지 원문은 절대 수정하지 않는다.',
 blank:'targets: 원문에 정확히 한 번 있는 핵심 영어 어구 하나. 그 어구 자체를 정답 선지로 넣고 answer는 그 위치. 빈칸은 어구만 제거. 문법적으로 들어갈 수 있는 다른 선지 4개.',
 order:'chunks: 원문 순서 그대로 도입부와 후속 3단락, 총 4개 연속 문자열. 각 경계는 완전한 문장 끝. answer에 대응하는 배열 ACB/BAC/BCA/CAB/CBA에 따라 후속 단락의 라벨을 붙인다. 예: answer=0이면 원문 후속 단락의 라벨은 A,C,B 순서. 표준 선지 배열 사용.',
 insert:'chunks: 원문 순서 그대로 이어지는 정확히 7개 연속 구간(각각 완전한 문장, 나머지 구간은 여러 문장 가능). selected: 분리할 내부 구간의 인덱스 1~5, 해당 구간은 정확히 한 문장. 제거 후 6개 구간 사이에 5개 위치 표시. answer=selected-1.',
 irrelevant:'chunks: 원문 순서 그대로 5개 문장. replacement: 원문의 소재와 관련 있지만 논지에서 벗어나는 독립 문장 하나. selected: 삽입할 위치 번호의 0 기반 인덱스 0~4. 첫 문장 뒤부터 번호를 붙이고 answer=selected.',
 implied:'targets: 원문에 정확히 한 번 등장하는 함축 표현 하나. 발문에 그대로 인용하고 choices에 문맥적 의미를 제시한다.',
 unchanged:'원문을 한 글자도 바꾸지 않는다. 발문, 선지, 요약문 또는 답안만 구성한다.'};
 return `[코드 조립용 constructionPlan 필수] ${guides[k]} 사용하지 않는 targets/chunks는 [], selected는 -1, replacement는 빈 문자열. passage/boxContent/choices/answer 및 해설은 이 계획으로 조립한 최종 문항과 일치시킨다. 원문의 대소문자와 문장부호를 그대로 인용한다.`;
}
function fail(reason:string):never{throw new Error(reason);}
function parts(source:string,chunks:string[],n:number):string[]{const c=chunks.map(norm);if(c.length!==n||c.some(x=>!x||!sentenceEnd.test(x))||norm(c.join(' '))!==source)fail('원문 구간 분할 불일치');return c;}
function oneSentence(s:string):boolean{return sentenceEnd.test(s)&&!/[.!?]["'”’)]?\s+[A-Z]/.test(s);}
function uniqueSpan(source:string,target:string):number{const at=source.indexOf(target);if(!target||at<0||source.indexOf(target,at+target.length)>=0||/[A-Za-z0-9]/.test(source[at-1]||'')&&/^[A-Za-z0-9]/.test(target)||/[A-Za-z0-9]/.test(source[at+target.length]||'')&&/[A-Za-z0-9]$/.test(target))fail('평가 표현의 원문 위치 불명확');return at;}
export function assembleItem<T extends ItemFields>(s:Kind,sourceText:string,raw:T,plan:ConstructionPlan):T {
 const k=constructionKind(s);if(!k)return raw;
 const source=norm(sourceText);if(!source||!plan||!Array.isArray(plan.targets)||!Array.isArray(plan.chunks))fail('출제 계획 누락');
 const {selected}=plan;let passage=source,boxContent=raw.boxContent,choices=raw.choices,answer=raw.answer;
 if(k==='marked'){
  const targets=plan.targets.map(norm),replacement=norm(plan.replacement),vocab=s.subType==='문맥상 어휘 적절성';
  if(targets.length!==5||selected<0||selected>4||!Number.isInteger(selected)||answer!==selected||!replacement||replacement.toLowerCase()===targets[selected].toLowerCase())fail('오류 대상 계획 불일치');
  choices=targets.map((x,i)=>i===selected?replacement:x);
  if([...targets,...choices].some(x=>vocab?!word.test(x):!isMinimalGrammarTarget(x))||[targets,choices].some(a=>a.filter(x=>x.includes(' ')).length>1))fail('최소 밑줄 범위 위반');
  let cursor=0;passage='';
  for(let i=0;i<5;i++){const t=targets[i];let at=source.indexOf(t,cursor);while(at>=0&&(/[A-Za-z0-9’'-]/.test(source[at-1]||'')||/[A-Za-z0-9’'-]/.test(source[at+t.length]||'')))at=source.indexOf(t,at+1);if(at<0)fail('평가 표현이 원문에 순서대로 존재하지 않음');passage+=source.slice(cursor,at)+marks[i]+choices[i];cursor=at+t.length;}
  passage+=source.slice(cursor);boxContent='';
 }else if(k==='blank'||k==='implied'){
  if(plan.targets.length!==1)fail('평가 표현 개수 오류');const t=norm(plan.targets[0]),at=uniqueSpan(source,t);
  if(k==='blank'&&norm(choices[answer]||'')!==t)fail('빈칸 정답과 원문 표현 불일치');
  passage=source.slice(0,at)+(k==='blank'?'__________':`[${t}]`)+source.slice(at+t.length);boxContent='';
  if(k==='implied'&&!raw.instruction.includes(t))fail('함축 발문 불일치');
 }else if(k==='order'){
  const c=parts(source,plan.chunks,4),order=arrays[answer];if(!order)fail('배열 정답 오류');const map=new Map([...order].map((x,i)=>[x,c[i+1]]));boxContent=c[0];passage=['A','B','C'].map(x=>`(${x}) ${map.get(x)}`).join('\n\n');choices=arrays.map(x=>[...x].map(y=>`(${y})`).join(' - '));
 }else if(k==='insert'){
  const c=parts(source,plan.chunks,7);if(!Number.isInteger(selected)||selected<1||selected>5||answer!==selected-1||!oneSentence(c[selected]))fail('삽입 대상은 내부의 한 문장이어야 함');boxContent=c[selected];const rest=c.filter((_,i)=>i!==selected);if(norm(rest.join(' ')).includes(boxContent))fail('삽입 문장 중복');passage=rest.map((x,i)=>i===0?x:`( ${marks[i-1]} ) ${x}`).join(' ');choices=marks.slice();
 }else if(k==='irrelevant'){
  const c=parts(source,plan.chunks,5),extra=norm(plan.replacement);if(c.some(x=>!oneSentence(x))||!oneSentence(extra)||source.includes(extra)||selected!==answer||!Number.isInteger(selected)||selected<0||selected>4)fail('무관문 계획 오류');const rest=c.slice(1);rest.splice(selected,0,extra);passage=c[0]+' '+rest.map((x,i)=>marks[i]+' '+x).join(' ');choices=marks.slice();boxContent='';
 }
 // Do not silently alter an AI-generated answer or its rationale's option ordering.
 if(raw.choices.length!==choices.length||raw.choices.some((x,i)=>comparablePassage(x)!==comparablePassage(choices[i])))fail('조립 선지와 해설용 선지 불일치');
 return {...raw,passage,boxContent,choices,answer};
}
// Only treat unmarked English prose as an exact source. Full assessment manuscripts
// require parsing/restoration and are handled by the existing independent audit.
export function plainSource(s:string):string|undefined {
 const t=s.trim();return t&&/[A-Za-z]/.test(t)&&!/[가-힣①②③④⑤ⓐⓑⓒⓓⓔ]|_{3,}|<\/?u>|\([ABC]\)|^\s*[1-5][.)]\s|^\s*[MW]:/m.test(t)?t:undefined;
}
