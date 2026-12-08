import type {Draft,Finding} from './review';
const markers='①②③④⑤';
export function isBlankItem(d:Draft){return /빈칸|요약|blank|cloze/i.test(d.type+' '+d.instruction)&&/_{2,}|\(\s*[AB]\s*\)/.test(d.passage+' '+d.box);}
export function reviewContext(d:Draft):string {return `문항 유형: ${d.type}. 의도된 빈칸, 번호, 밑줄, 제시문 분리, 배열, 무관문 및 오답은 교정 오류가 아니다. 빈칸은 지정 정답을 넣어 복원하고 그 상태에서 문법·논리를 검사한다. 순서·삽입·무관문은 지정 답으로 복원한다. 정답이 불명확하면 임의 복원하지 말고 문항 타당성으로만 확인한다. 같은 원인과 위치는 한 건만 보고한다. 빈칸 자체를 채우거나 삭제하라는 교정은 금지한다. 실제 정답의 문법적 부적합 또는 복수 정답은 반드시 보고한다. 어법·어휘의 지정 오류 외 실제 오류는 보고한다.`;}
export function proofreadingDraft(d:Draft):Draft {
 const choices=d.choices.split('\n').map(x=>x.trim().replace(/^[①②③④⑤]\s*|^[1-5][.)]\s*/, '')).filter(Boolean);
 const idx=d.answer.trim().length===1?markers.indexOf(d.answer.trim()):-1;const n=idx>=0?idx:Number(d.answer.trim())-1;const a=choices[n];
 if(isBlankItem(d)&&a&&/빈칸 추론/.test(d.type+' '+d.instruction)&&(d.passage.match(/_{2,}/g)||[]).length===1)return {...d,passage:d.passage.replace(/_{2,}/,()=>a)};
 return d;
}
const norm=(s:string)=>s.toLowerCase().replace(/<[^>]+>/g,'').replace(/[\s\p{P}\p{S}]/gu,'');
function blankArtifact(d:Draft,f:Finding){if(!isBlankItem(d)||f.module!=='item')return false;const t=f.title+' '+f.reason+' '+f.suggestion; if(/복수\s*정답|정답\s*(?:없|부재|불일치)|선지|정답.{0,12}(?:문법|어법|부적합|적절하지)|채점/.test(t))return false;return /_{2,}|빈칸|공란|blank/i.test(f.evidence+' '+t)&&/누락|불완전|미완성|채워|채우|삽입|완성|빠져|비어|missing|fragment|incomplete/i.test(t);}
export function consolidateFindings(d:Draft,input:Finding[]):Finding[]{const out:Finding[]=[];for(const f of input){if(blankArtifact(d,f))continue;const ev=norm(f.evidence),title=norm(f.title),reason=norm(f.reason);const same=out.findIndex(x=>{if(x.module!==f.module||x.severity==='info'||f.severity==='info')return false;const xe=norm(x.evidence);if(ev&&xe&&ev===xe&&(norm(x.title)===title||norm(x.reason)===reason||norm(x.suggestion)===norm(f.suggestion)||(/철자|오탈자/.test(x.title)&&/철자|오탈자/.test(f.title))||(/수 일치|수일치/.test(x.title)&&/수 일치|수일치/.test(f.title))))return true;const close=ev&&xe&&Math.min(ev.length,xe.length)>=5&&(ev.includes(xe)||xe.includes(ev));return !!close&&(norm(x.title)===title||norm(x.reason)===reason||(/철자|오탈자/.test(x.title)&&/철자|오탈자/.test(f.title))||(/수 일치|수일치/.test(x.title)&&/수 일치|수일치/.test(f.title)));});if(same<0)out.push(f);else if(f.severity==='error'&&out[same].severity!=='error')out[same]=f;}return out;}
