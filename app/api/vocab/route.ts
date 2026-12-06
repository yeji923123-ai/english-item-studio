import { glossWithAi, isAiEnabled } from "../../lib/aiGenerator";
import type { Level } from "../../lib/types";

interface VocabRequest {
  text: string;
  level: Level;
  words: string[];
}

/** 수준 초과 단어의 문맥상 뜻·수능식 주석 추천 */
export async function POST(request: Request) {
  let body: VocabRequest;
  try {
    body = (await request.json()) as VocabRequest;
  } catch {
    return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }
  if (!body?.text?.trim() || !body.level) {
    return Response.json({ error: "분석할 지문이 없습니다." }, { status: 400 });
  }
  if (!isAiEnabled()) {
    return Response.json(
      { error: "AI API 키(GEMINI_API_KEY)가 없어 뜻·주석 추천을 할 수 없습니다." },
      { status: 503 },
    );
  }

  try {
    const items = await glossWithAi(
      body.text.slice(0, 6000),
      body.level,
      (body.words ?? []).filter((w) => typeof w === "string").slice(0, 60),
    );
    return Response.json({ items });
  } catch (err) {
    console.error("[vocab] 주석 추천 실패:", err);
    return Response.json(
      { error: `AI 주석 추천에 실패했습니다. (${err instanceof Error ? err.message.slice(0, 120) : "알 수 없는 오류"})` },
      { status: 502 },
    );
  }
}

