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
function blankArtifact(d:Draft,f:Finding){if(!isBlankItem(d))return false;if(f.module==='translation'&&!/_{2,}|빈칸|공란/.test(d.translation))return false;if(f.module!=='item'&&f.module!=='translation')return false;const t=f.title+' '+f.reason+' '+f.suggestion; if(/복수\s*정답|정답\s*(?:없|부재|불일치)|선지|정답.{0,12}(?:문법|어법|부적합|적절하지)|채점/.test(t))return false;return /_{2,}|빈칸|공란|blank/i.test(f.evidence+' '+t)&&/누락|불완전|미완성|채워|채우|삽입|완성|빠져|비어|missing|fragment|incomplete/i.test(t);}
export const reviewFieldLabels:Record<NonNullable<Finding['field']>,string>={passage:'지문',choices:'선지',instruction:'발문',answer:'정답',explanation:'해설',translation:'해석',box:'제시문',rubric:'채점 기준',overall:'문항 전체'};
const fields=['passage','choices','instruction','answer','explanation','translation','box','rubric'] as const;
const choiceLines=(d:Draft)=>d.choices.split(/\n/).map(x=>x.trim()).filter(Boolean);
const category=(f:Finding)=>{const t=f.title+' '+f.reason; if(/수\s*(?:가\s*)?일치|주어.{0,15}동사.{0,15}일치|subject.verb agreement/i.test(t))return 'agreement';if(/철자|오탈자|오타|spelling|typograph/i.test(t))return 'spelling';if(/시제|tense/i.test(t))return 'tense';if(/관사|article/i.test(t))return 'article';if(/전치사|preposition/i.test(t))return 'preposition';return norm(f.title.replace(/^(지문|문단|선지|해설|해석|발문)\s*[·:：-]\s*/,''));};
function located(d:Draft,f:Finding):Finding {
 const evidence=f.evidence.trim();const exact=fields.filter(k=>evidence&&d[k].includes(evidence));
 const named=(Object.entries(reviewFieldLabels).find(([k,v])=>k!=='overall'&&f.title.startsWith(v+' ·'))?.[0]) as Finding['field'];
 let field=f.field&&f.field!=='overall'?f.field:named??(exact.length===1?exact[0]:f.module==='translation'?'translation':f.module==='level'?'passage':'overall');
 if(exact.length===1&&(!f.field||f.field==='overall'||!exact.includes(field as typeof fields[number])))field=exact[0];
 const lines=choiceLines(d);const hits=lines.flatMap((x,i)=>evidence&&x.includes(evidence)?[i+1]:[]);
 const choiceNumber=field==='choices'?(Number.isInteger(f.choiceNumber)&&f.choiceNumber!>=1&&f.choiceNumber!<=lines.length?f.choiceNumber:hits.length===1?hits[0]:undefined):undefined;
 let title=f.title.replace(/^(지문|문단|선지|해설|해석|발문|답안|보기|채점 기준)\s*[·:：-]\s*/,'').trim();
 const korean=title.match(/\(([^()]*[가-힣][^()]*)\)/);if(korean&&/[A-Za-z]/.test(title))title=korean[1];
 if(/[A-Za-z]/.test(title)||/(?:지문|문단).*(?:선지|선택지)|(?:선지|선택지).*(?:지문|문단)/.test(title)){const cat=category(f);const labels:Record<string,string>={agreement:'주어·동사 수 일치 오류',spelling:'철자 및 오탈자',tense:'시제 오류',article:'관사 사용 확인',preposition:'전치사 사용 확인'};if(labels[cat])title=labels[cat];}
 return {...f,field,choiceNumber,title};
}
export function findingLocation(f:Finding){return (reviewFieldLabels[f.field??'overall']??'문항 전체')+(f.field==='choices'?(f.choiceNumber?` ${markers[f.choiceNumber-1]??f.choiceNumber}`:' · 번호 확인'):'');}
function overlaps(a:string,b:string){const x=norm(a),y=norm(b);return !!x&&!!y&&(x===y||Math.min(x.length,y.length)>=3&&(x.includes(y)||y.includes(x)));}
function sameIssue(a:Finding,b:Finding){if(a.severity==='info'||b.severity==='info'||a.field!==b.field||a.choiceNumber!==b.choiceNumber||a.module!==b.module)return false; if(!overlaps(a.evidence,b.evidence))return false;const x=category(a),y=category(b);return x===y||norm(a.suggestion)===norm(b.suggestion)||norm(a.reason)===norm(b.reason);}
export function consolidateFindings(d:Draft,input:Finding[]):Finding[]{const out:Finding[]=[];for(const original of input){const f=located(d,original);if(blankArtifact(d,f))continue;const same=out.findIndex(x=>sameIssue(x,f));if(same<0)out.push(f);else{const old=out[same];const preferred=f.severity==='error'&&old.severity!=='error'?f:old;out[same]={...preferred,severity:old.severity==='error'||f.severity==='error'?'error':'review'};}}return out;}
