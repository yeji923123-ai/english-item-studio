import type { Question } from './types';
export const stripUnderlineTags=(s:string)=>s.replace(/<\/?u\s*>/gi,'');
export function passageParts(q:Question):{text:string;underline:boolean}[]{
 const text=q.passage; const linked=q.format==='mcq'&&(/어법|낱말|문맥상 어휘/.test(q.instruction+' '+q.subType)||q.categoryKey==='D');
 if(linked){const clean=stripUnderlineTags(text); const re=/[①②③④⑤ⓐⓑⓒⓓⓔ]/g;const marks=[...clean.matchAll(re)]; if(marks.length===5&&q.choices.length===5){let end=0;const out:{text:string;underline:boolean}[]=[];for(let i=0;i<5;i++){const pos=marks[i].index!+1;const lead=clean.slice(pos).match(/^\s*/)?.[0]??'';const start=pos+lead.length;const phrase=stripUnderlineTags(q.choices[i]).replace(/^[①②③④⑤ⓐⓑⓒⓓⓔ]\s*/,'').trim();if(!phrase||!clean.startsWith(phrase,start)||/^[A-Za-z0-9]|^[-’'][A-Za-z]/.test(clean.slice(start+phrase.length))||start+phrase.length>(marks[i+1]?.index??clean.length))break;out.push({text:clean.slice(end,start),underline:false},{text:phrase,underline:true});end=start+phrase.length;if(i===4)return [...out,{text:clean.slice(end),underline:false}];}}}
 const bracketed=/함축|지칭|밑줄/.test(q.subType+q.instruction)&&!linked;
 const out:{text:string;underline:boolean}[]=[];let last=0;for(const m of text.matchAll(bracketed?/<u\s*>([\s\S]*?)<\/u\s*>|\[([^\]\n]+)\]/gi:/<u\s*>([\s\S]*?)<\/u\s*>/gi)){out.push({text:stripUnderlineTags(text.slice(last,m.index)),underline:false},{text:m[1]??m[2],underline:true});last=m.index!+m[0].length;}out.push({text:stripUnderlineTags(text.slice(last)),underline:false});return out;
}
// A single lexical token is the default. Allow only minimal grammatical units,
// never a noun phrase or an entire clause. Semantic necessity is audited by AI.
export function isMinimalGrammarTarget(value:string):boolean {
 const words=value.trim().toLowerCase().split(/\s+/);
 const token=/^[a-z]+(?:[-’'][a-z]+)*$/i;
 if(!words.every(w=>token.test(w)))return false;
 if(words.length===1)return true;
 if(words.length===2)return /^(?:in|on|at|for|from|with|by|of|to|about|through|under|over|without|upon) (?:which|whom|whose)$/.test(words.join(' ')) || /^(?:to|not|no|rather|had|has|have|is|are|was|were|be|been|being|can|could|may|might|must|should|would|will|do|does|did) [a-z]+$/.test(words.join(' '));
 if(words.length===3)return /^(?:to (?:have|be)|(?:has|have|had) been|(?:can|could|may|might|must|should|would|will) (?:have|be)) [a-z]+$/.test(words.join(' '));
 return false;
}
export function validateMarkedQuestion(q:Question):boolean{
 const marks=q.passage.match(/[①②③④⑤ⓐⓑⓒⓓⓔ]/g)??[];
 if(marks.join('')!=='①②③④⑤'||q.choices.length!==5||/<\/?u\s*>/i.test(q.passage))return false;
 const parts=passageParts(q).filter(p=>p.underline);
 if(parts.length!==5||parts.some((p,i)=>p.text!==q.choices[i].trim()))return false;
 const vocab=q.subType.includes('문맥상 어휘');
 return q.choices.every(c=>vocab?/^\p{L}+(?:[-’']\p{L}+)*$/u.test(c.trim()):isMinimalGrammarTarget(c)) && (vocab||q.choices.filter(c=>c.trim().split(/\s+/).length>1).length<=1);
}
