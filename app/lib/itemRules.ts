import { isGrammarCategory, type Question } from './types';
import { validateMarkedQuestion } from './passageMarkup';

type Kind = Pick<Question,'area'|'categoryKey'|'subType'>;
export const RULES: Record<string,string> = {
 '글의 주제':'글 전체의 대상과 관점을 포괄하는 영어 명사구. 세부 사례만을 정답으로 삼지 않는다. 다섯 선지의 추상성 및 의미 범위를 비교한다.',
 '글의 제목':'중심 논지와 관점을 함축하는 영어 제목. 과장하거나 일부 사례만 강조하지 않는다.',
 '글의 요지':'필자의 핵심 메시지를 한국어 완전한 문장으로 표현한다.',
 '필자의 주장':'필자의 실제 주장이나 권고를 한국어 문장으로 표현한다. 단순 사실을 주장으로 둔갑시키지 않는다.',
 '함축 의미 추론':'본문의 정확한 어구를 표시하고 발문에 그대로 인용한다. 사전적 의미가 아닌 문맥적 함의를 평가한다. 정답은 비유나 함축을 풀어 쓴 내용이어야 한다.',
 '빈칸 추론':'원문의 핵심 논리 부분 하나를 비운다. 단순 동일 어휘 찾기나 배경지식에 의존하지 않는다. 모든 선지는 빈칸에 문법적으로 들어갈 수 있어야 하며 문맥만으로 정답이 유일해야 한다.',
 '글의 순서 배열(A-B-C)':'주어진 글 뒤에 세 단락을 배치한다. 지시어·정보 도입·논리 관계로 유일한 순서를 결정할 수 있어야 한다. 다섯 배열을 실제로 대조하고 정답 이외의 연결이 성립하지 않는 이유를 확인한다. 정답 배열로 원문 전체를 복원한다.',
 '문장 삽입':'원문 문장 하나를 분리하고 본문에는 남기지 않는다. 서로 다른 다섯 내부 문장 경계에 번호를 표시한다. 앞뒤 양쪽 연결 근거로 정답 위치를 확정한다. 모든 후보 위치를 실제로 대조한다.',
 '무관한 문장 찾기':'도입 문장은 번호 없이 두고 이후 다섯 문장에 번호를 붙인다. 무관문은 소재는 비슷하되 중심 논지와 연결되지 않으며 제거하면 원문이 복원된다.',
 '요약문 완성':'영어 요약문에 (A), (B) 두 빈칸을 둔다. 각 선지는 두 어구의 쌍이며 각각 문법적으로 적절해야 한다. 핵심 인과·대조 관계를 보존한다.',
 '내용 일치/불일치':'각 선지의 사실을 본문에서 직접 확인할 수 있어야 한다. 발문의 긍정·부정과 정답 조건을 반드시 일치시킨다. 언급 없음과 사실의 모순을 구별하고 본문 순서에 따라 배열한다.',
 '실용문/안내문 일치':'일시, 장소, 비용, 자격 등 실제 제시 정보만으로 판단한다. 숫자나 조건의 해석이 모호하지 않아야 한다.',
 '도표 정보 파악':'모든 수치, 단위, 비교 기준을 표에 명시하고 번호별 진술을 실제 데이터와 대조한다.',
 '문맥상 어휘 적절성':'다섯 단일 낱말 중 정확히 하나만 문맥상 부적절하고 나머지는 문법과 의미 모두 적절하다. 수정어를 해설에 제시한다.',
 '요약문 빈칸 완성(서술형)':'두 빈칸과 본문에서 찾기 등 발문 조건을 모범 답안 모두 충족한다. 인정 답안과 부분 점수 기준을 명확히 한다.',
 '주제문/요지 영작':'핵심 의미와 단어 수 등 조건을 모범 답안과 인정 답안이 충족한다.',
 '주어진 단어 배열 영작':'모범 답안은 제시 단어를 각각 정확히 한 번 사용한다. 어형 변화나 추가 단어 허용 여부를 명시한다.',
 '어법상 틀린 부분 고쳐 쓰기':'ⓐ~ⓔ 중 발문에 명시된 두 곳만 틀려야 한다. 나머지와 표시 외 문장은 정확하다.',
 '본문 내용 기반 영어로 답하기':'질문에 대한 답이 본문에 있고 완전한 영어 문장 조건을 충족한다.',
 '지칭 대상/의미 우리말로 쓰기':'표시 표현의 지칭 대상이 문맥에서 유일하며 답안 범위를 명확히 한다.',
 '목적 파악':'화자의 실제 의사소통 목적을 평가한다.',
 '화자의 주장/의견':'화자의 핵심 의견을 평가하고 다른 화자의 의견과 구별한다.',
 '대화자 관계 및 장소 추론':'복수의 구체적 대화 단서로 관계 또는 장소를 유일하게 추론한다.',
 '그림/상황 일치':'판단에 필요한 그림 또는 구체적인 상황 자료를 제공한다.',
 '일정/금액/숫자 계산':'수량, 단위, 할인 조건 등 계산 정보를 명시하고 실제 계산을 검산한다.',
 '내용 불일치':'대본의 명시적 정보와 각 선지를 대조한다.',
 '마지막 말에 이어질 응답':'마지막 발화의 의도와 상황에 자연스럽게 이어지는 응답 하나만 정답이다.',
 '상황에 맞는 표현':'상황, 상대방, 의사소통 목적에 모두 적합한 표현 하나를 정답으로 둔다.',
};
export function itemRule(s:Kind):string {return isGrammarCategory(s.area,s.categoryKey)?'다섯 평가 지점 중 정확히 하나만 틀리고 표시 외 오류도 없어야 한다. 밑줄은 한 단어가 원칙이며 반드시 필요한 최소 문법 단위만 예외로 최대 한 곳 허용한다. 선택한 문법 목표는 우선 반영하되 목록 밖 문법 요소도 지문에 맞게 자유롭게 평가한다. 문법 오류를 수정한 전체 지문으로 해석하고 해설에 수정어와 근거를 명시한다.':RULES[s.subType]??'발문과 평가 요소를 일치시킨다.';}
export const COMMON_RULES='정답은 지문 전체의 근거로 입증하고 모든 오답은 지문 근거로 배제할 수 있어야 한다. 오답은 부분 일치, 인과 역전, 범위 왜곡 등으로 설계하되 지문과 무관한 선지, 정답과 동의어인 선지, 정답만 유독 긴 선지, 문법적 단서로 쉽게 소거되는 선지를 피한다. 해설의 정답 번호와 근거, 해석 및 채점 기준은 최종 문항과 일치해야 한다.';
const marks='①②③④⑤';
const norm=(s:string)=>s.normalize('NFC').replace(/\s+/g,' ').trim();
const clean=(s:string)=>norm(s.replace(/<\/?u\s*>/gi,''));
const count=(s:string,r:RegExp)=>(s.match(r)||[]).length;
export function structureIssues(q:Question):string[]{
 const e:string[]=[];const t=q.subType,p=q.passage,b=q.boxContent||'',c=q.choices;
 if(!p.trim()||!q.instruction.trim()||!q.explanation.trim()||!q.translation?.trim())e.push('지문·발문·해설·해석 누락');
 if(q.format==='constructed') {if(c.length||q.answer!==-1||!q.modelAnswer?.trim()||!q.scoringCriteria?.trim())e.push('서술형 답안 또는 채점 기준 누락');}
 else if(c.length!==5||c.some(x=>!x.trim())||(!(isGrammarCategory(q.area,q.categoryKey)||t==='문맥상 어휘 적절성')&&new Set(c.map(x=>norm(x).toLowerCase())).size!==5)||!Number.isInteger(q.answer)||q.answer<0||q.answer>4)e.push('선지 개수·중복·정답 번호 오류');
 if(q.area!=='reading')return e;
 if(isGrammarCategory(q.area,q.categoryKey)||t==='문맥상 어휘 적절성'){if(!validateMarkedQuestion(q))e.push('밑줄 번호·범위 오류: 한 단어 원칙, 필수 최소 어구만 한 곳 허용');if(t==='문맥상 어휘 적절성'&&c.some(x=>!/^\p{L}+(?:[-’']\p{L}+)*$/u.test(x)))e.push('어휘 평가 대상은 낱말이어야 함');}
 if(t==='빈칸 추론'||t==='주어진 단어 배열 영작'){if(count(p,/_{3,}/g)!==1)e.push('본문 빈칸은 정확히 하나');}
 if(t==='글의 순서 배열(A-B-C)'){if(!b.trim()||(p.match(/\([ABC]\)/g)||[]).join('')!=='(A)(B)(C)'||c.map(x=>x.replace(/\s/g,'')).join('|')!=='(A)-(C)-(B)|(B)-(A)-(C)|(B)-(C)-(A)|(C)-(A)-(B)|(C)-(B)-(A)')e.push('순서 배열 제시문·단락·선지 형식 오류');}
 if(['문장 삽입','무관한 문장 찾기','도표 정보 파악'].includes(t)){if((p.match(/[①②③④⑤]/g)||[]).join('')!==marks||c.join('')!==marks)e.push('본문 및 선지 번호 오류');}
 if(t==='문장 삽입'){if(!b.trim()||clean(p).includes(clean(b))||count(p,/\(\s*[①②③④⑤]\s*\)/g)!==5||/^\s*\(\s*①\s*\)|\(\s*⑤\s*\)\s*$|\(\s*[①②③④⑤]\s*\)\s*\(\s*[①②③④⑤]\s*\)/.test(p))e.push('삽입 제시문 중복 또는 위치 표시 오류');}
 if(t==='무관한 문장 찾기'&&/^\s*①/.test(p))e.push('번호 없는 도입 문장 누락');
 if(t==='도표 정보 파악'&&!b.trim())e.push('도표 자료 누락');
 if(t==='요약문 완성'||t==='요약문 빈칸 완성(서술형)'){if(count(b,/\(A\)/g)!==1||count(b,/\(B\)/g)!==1||count(b,/_{3,}/g)!==2)e.push('요약문 (A), (B) 빈칸 형식 오류');if(q.format==='mcq'&&c.some(x=>x.split(/…+|\.{3,}/).filter(y=>y.trim()).length!==2))e.push('요약 선지 쌍 형식 오류');}
 if(t==='함축 의미 추론'||t==='지칭 대상/의미 우리말로 쓰기'){const m=p.match(/\[([^\]\n]+)\]/g);if(m?.length!==1)e.push('평가 표현 표시 누락');else if(t==='함축 의미 추론'&&!q.instruction.includes(m[0].slice(1,-1)))e.push('발문과 평가 표현 불일치');}
 if(t==='어법상 틀린 부분 고쳐 쓰기'&&(p.match(/[ⓐⓑⓒⓓⓔ]/g)||[]).join('')!=='ⓐⓑⓒⓓⓔ')e.push('서술형 어법 기호 오류');
 if(['글의 요지','필자의 주장','내용 일치/불일치','실용문/안내문 일치'].includes(t)&&c.some(x=>!/[가-힣]/.test(x)))e.push('한국어 선지 필요');
 if(['글의 주제','글의 제목','빈칸 추론','함축 의미 추론'].includes(t)&&c.some(x=>/[가-힣]/.test(x)||!/[A-Za-z]/.test(x)))e.push('영어 선지 필요');
 return e;
}
export function restoredPassage(q:Question):string|undefined {
 const p=q.passage,b=q.boxContent||'',a=q.choices[q.answer];
 switch(q.subType){
 case '빈칸 추론':return a?p.replace(/_{3,}/,()=>a):undefined;
 case '문장 삽입':return p.replace(/\(\s*([①②③④⑤])\s*\)/g,(_,m)=>m===a?` ${b} `:' ');
 case '글의 순서 배열(A-B-C)':{const m=[...p.matchAll(/\(([ABC])\)\s*([\s\S]*?)(?=\([ABC]\)|$)/g)];const map=new Map(m.map(x=>[x[1],x[2]]));return a? [b,...(a.match(/[ABC]/g)||[]).map(x=>map.get(x)||'')].join(' '):undefined;}
 case '무관한 문장 찾기':{const parts=p.split(/([①②③④⑤])/);return parts[0]+parts.slice(1).filter((_,i)=>i%2===1&&parts[i]!==a).join(' ');}
 default:return undefined;
 }
}
export const comparablePassage=(s:string)=>clean(s).replace(/\s+([,.!?;:])/g,'$1');

// Source must match everywhere except the single intentional marked error.
export function preservesMarkedSource(q:Question,source:string):boolean {
 if(!validateMarkedQuestion(q))return false;
 const mark=marks[q.answer],at=q.passage.indexOf(mark);
 if(at<0)return false;
 const rest=q.passage.slice(at+1);const lead=rest.match(/^\s*/)?.[0]??'';
 const strip=(v:string)=>comparablePassage(v.replace(/[①②③④⑤]/g,''));
 const before=strip(q.passage.slice(0,at));const after=strip(rest.slice(lead.length+q.choices[q.answer].length));
 const original=comparablePassage(source);
 if(!original.startsWith(before)||!original.endsWith(after)||original.length<=before.length+after.length)return false;
 const missing=original.slice(before.length,original.length-after.length).trim();
 return !!missing&&missing!==q.choices[q.answer]&&missing.split(/\s+/).length<=3;
}
