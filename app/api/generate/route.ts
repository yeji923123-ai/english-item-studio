export const maxDuration = 260;
import { aiErrorResponse, generateWithAi, isAiEnabled } from "../../lib/aiGenerator";
import type { GenerateSettings } from "../../lib/types";

interface GenerateRequest {
  settings: GenerateSettings;
  /** 이전에 생성된 지문 첫머리 (중복 방지용) */
  avoid?: string[];
}

export async function POST(request: Request) {
  let body: GenerateRequest;
  try {
    body = (await request.json()) as GenerateRequest;
  } catch {
    return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const s = body.settings;
  if (!s?.area || !s.level || !s.difficulty || !s.categoryKey || !s.topic) {
    return Response.json({ error: "카테고리 선택이 완료되지 않았습니다." }, { status: 400 });
  }
  const avoid = (body.avoid ?? []).filter((a) => typeof a === "string").slice(0, 10).map((a) => a.slice(0, 120));

  if (!isAiEnabled()) {
    return Response.json({ error: "AI 연결 설정이 필요합니다. 관리자에게 API 설정을 확인해 주세요." }, { status: 503 });
  }
  try {
    const question = await generateWithAi(s, avoid);
    return Response.json({ question });
  } catch (err) {
    return aiErrorResponse(err, "generate");
  }
}
