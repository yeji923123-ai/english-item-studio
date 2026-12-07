import {emptyDraft,type Draft} from './review';
export const blankDraft:Draft={...emptyDraft,type:'미분류'};
export function draftText(d:Draft){return [d.instruction,d.passage,d.box&&`[보기]\n${d.box}`,d.choices&&d.choices.split('\n').filter(Boolean).map((s,i)=>`${i+1}) ${s}`).join('\n'),d.answer&&`[정답] ${d.answer}`,d.explanation&&`[해설] ${d.explanation}`,d.translation&&`[해석] ${d.translation}`,d.rubric&&`[채점 기준] ${d.rubric}`].filter(Boolean).join('\n\n')}
export function available(d:Draft){return {item:!!(d.passage.trim()||d.box.trim()||d.rubric.trim()||d.instruction.trim()||d.choices.trim()||d.answer.trim()||d.explanation.trim()),level:!!d.passage.trim(),translation:!!(d.passage.trim()&&d.translation.trim())};}
export function parseDraft(raw:string):Draft{
 const d={...blankDraft}; let section:keyof Draft='passage'; const choices:string[]=[];
 const append=(k:keyof Draft,s:string)=>{if(k==='format'||k==='level')return;d[k]=[d[k],s].filter(Boolean).join('\n')};
 for(const line of raw.split(/\r?\n/)){const s=line.trim();if(!s)continue;
 const tag=s.match(/^\s*(?:\[|【|\()?\s*(정답|모범\s*답안|해설|해석|번역|채점\s*기준|보기|지문|발문|문항\s*유형)\s*(?:\]|】|\)|:|：)\s*(.*)$/);
 if(tag){const map:Record<string,keyof Draft>={'정답':'answer','모범답안':'answer','해설':'explanation','해석':'translation','번역':'translation','채점기준':'rubric','보기':'box','지문':'passage','발문':'instruction','문항유형':'type'};section=map[tag[1].replace(/\s/g,'')];if(section==='type')d.type='';if(tag[2])append(section,tag[2]);continue;}
 if(['passage','instruction','choices','box'].includes(section)){const c=s.match(/^(?:([①②③④⑤])|([1-5])[.)])\s*(.+)$/);if(c){choices.push(c[3]);section='choices';continue;}if(/[가-힣]/.test(s)&&/(?:[?？]|것은\s*[?？]?|쓰시오\.?|고르시오\.?|하시오\.?)$/.test(s)){append('instruction',s);continue;}if(section==='choices'&&choices.length){choices[choices.length-1]+=' '+s;continue;}if(section==='instruction')section='passage';}
 append(section,s);
 }
 d.choices=choices.join('\n');const circ='①②③④⑤'.indexOf(d.answer.trim());if(circ>=0&&d.answer.trim())d.answer=String(circ+1);if(!d.choices&&d.instruction)d.format='constructed';
 if(d.type==='미분류'){const rules:[RegExp,string][]=[[/주제/,'글의 주제'],[/제목/,'글의 제목'],[/요지/,'글의 요지'],[/빈칸/,'빈칸 추론'],[/순서/,'글의 순서 배열'],[/삽입|들어갈 위치/,'문장 삽입'],[/어법/,'어법'],[/어휘|낱말/,'어휘'],[/일치/,'내용 일치'],[/요약/,'요약문 완성']];d.type=rules.find(([r])=>r.test(d.instruction))?.[1]??(d.instruction?'미분류':'지문 분석');}
 return d;
}
