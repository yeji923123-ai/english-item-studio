import type { GenerateSettings, Level, Question, TransformSettings, VocabGloss } from "./types";

const HISTORY_KEY = "exam-builder:passage-history";

function readHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

function pushHistory(passage: string) {
  try {
    const opening = passage.replace(/\s+/g, " ").slice(0, 120);
    const next = [opening, ...readHistory().filter((h) => h !== opening)].slice(0, 10);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* localStorage 사용 불가 시 무시 */
  }
}

/**
 * 서버(/api/generate)에 문항 생성을 요청합니다.
 * - 서버에 GEMINI_API_KEY가 있으면 AI가 신규 문항을 출제하고,
 *   없거나 실패하면 오류를 표시하며 예시 문항을 대신 반환하지 않습니다.
 * - 최근 생성한 지문 첫머리를 함께 보내 소재·표현 중복을 피합니다.
 */
export async function generateQuestion(
  settings: GenerateSettings,
): Promise<{ question: Question; notice?: string }> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings, avoid: readHistory() }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? "문항 생성에 실패했습니다.");
  const question = data.question as Question;
  if (question.source === "ai") pushHistory(question.passage);
  return { question, notice: data.notice };
}

/**
 * 서버(/api/transform)에 입력 문항의 유형 변형을 요청합니다.
 */
export async function transformQuestion(
  settings: TransformSettings,
): Promise<{ question: Question; notice?: string }> {
  const res = await fetch("/api/transform", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ settings }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? "변형문제 생성에 실패했습니다.");
  return { question: data.question as Question, notice: data.notice };
}

/**
 * 지문 1개로 내신 대비 3종 세트(주제 찾기·어법 고치기·요약문 완성)를 요청합니다.
 */
export async function generateQuestionSet(
  question: Question,
): Promise<{ questions: Question[]; notice?: string }> {
  const res = await fetch("/api/set", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? "3종 세트 생성에 실패했습니다.");
  return { questions: data.questions as Question[], notice: data.notice };
}

/**
 * 수준 초과 단어의 문맥상 뜻과 수능식 주석을 AI에게 추천받습니다.
 */
export async function fetchVocabGlosses(text: string, level: Level, words: string[]): Promise<VocabGloss[]> {
  const res = await fetch("/api/vocab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, level, words }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error ?? "주석 추천에 실패했습니다.");
  return data.items as VocabGloss[];
}
