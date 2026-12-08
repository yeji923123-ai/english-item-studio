// Separate trailing vocabulary glosses without modifying stored passage text.
export function splitPassageNotes(text: string): {body:string; notes:string[]} {
  const match = /(?:\s+)(?=\*{1,3}\s*[^\n:*]+:\s*[^\n]+)/u.exec(text);
  if (!match || match.index === undefined) return {body:text,notes:[]};
  const tail = text.slice(match.index).trim();
  const notes = tail.split(/\s+(?=\*{1,3}\s*[^\n:*]+:\s*)/u).map(v=>v.trim());
  if (!notes.every(v=>/^\*{1,3}\s*[^\n:*]+:\s*[^\n]+$/u.test(v))) return {body:text,notes:[]};
  return {body:text.slice(0,match.index).trimEnd(),notes};
}
