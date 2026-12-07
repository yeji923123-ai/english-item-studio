/** Remove only leading choice labels; preserve references inside the rationale. */
export function cleanChoiceAnalysis(value: string): string {
  return value.replace(/^\s*(?:(?:[①②③④⑤⑥⑦⑧⑨⑩ⓐⓑⓒⓓⓔ]|\([1-5]\)|[1-5]\s*[.)번])\s*[:：.-]?\s*)+/u, '').trim();
}
