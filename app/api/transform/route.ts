export const maxDuration = 260;
import { aiErrorResponse, isAiEnabled, transformWithAi } from "../../lib/aiGenerator";
import type { TransformSettings } from "../../lib/types";

interface TransformRequest {
  settings: TransformSettings;
}

export async function POST(request: Request) {
  let body: TransformRequest;
  try {
    body = (await request.json()) as TransformRequest;
  } catch {
    return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const s = body.settings;
  if (!s?.sourceText?.trim() || !s.area || !s.categoryKey) {
    return Response.json({ error: "원본 문항과 변형할 유형을 모두 입력·선택해 주세요." }, { status: 400 });
  }

  if (!isAiEnabled()) {
    return Response.json({ error: "AI 연결 설정이 필요합니다. 관리자에게 API 설정을 확인해 주세요." }, { status: 503 });
  }
  try {
    const question = await transformWithAi(s);
    return Response.json({ question });
  } catch (err) {
    return aiErrorResponse(err, "transform");
  }
}
