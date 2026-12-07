export type DiffPart={text:string;changed:boolean};
// Preserve whitespace and punctuation; compare words rather than individual letters.
export function reviewDiff(before:string,after:string):{before:DiffPart[];after:DiffPart[]}{
 const tokenize=(s:string)=>s.match(/[\p{L}\p{N}\p{M}]+|\s+|[^\p{L}\p{N}\p{M}\s]/gu)??[];
 const a=tokenize(before),b=tokenize(after),left:DiffPart[]=[],right:DiffPart[]=[];
 const push=(out:DiffPart[],text:string,changed:boolean)=>{if(!text)return;const last=out[out.length-1];if(last&&last.changed===changed)last.text+=text;else out.push({text,changed});};
 let start=0,end=0;while(start<a.length&&start<b.length&&a[start]===b[start])start++;
 while(end<a.length-start&&end<b.length-start&&a[a.length-1-end]===b[b.length-1-end])end++;
 const prefix=a.slice(0,start).join(''),suffix=a.slice(a.length-end).join('');push(left,prefix,false);push(right,prefix,false);
 const x=a.slice(start,a.length-end),y=b.slice(start,b.length-end),n=x.length,m=y.length;
 if((n+1)*(m+1)>2000000){push(left,x.join(''),true);push(right,y.join(''),true);}else{
 const dp=Array.from({length:n+1},()=>new Uint32Array(m+1));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=x[i]===y[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1]);
 let i=0,j=0;while(i<n||j<m){if(i<n&&j<m&&x[i]===y[j]){push(left,x[i++],false);push(right,y[j++],false);}else if(i<n&&(j===m||dp[i+1][j]>=dp[i][j+1]))push(left,x[i++],true);else push(right,y[j++],true);}
 }push(left,suffix,false);push(right,suffix,false);return {before:left,after:right};
}
