export const maxDuration = 260;
import { aiErrorResponse, buildSetWithAi, isAiEnabled } from "../../lib/aiGenerator";
import type { Question } from "../../lib/types";

/** 지문 1개로 내신 대비 3종 세트(주제·어법 고치기·요약문 완성) 생성 */
export async function POST(request: Request) {
  let q: Question;
  try {
    q = ((await request.json()) as { question: Question }).question;
  } catch {
    return Response.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }
  if (!q?.passage?.trim()) {
    return Response.json({ error: "변형할 지문이 없습니다." }, { status: 400 });
  }

  if (!isAiEnabled()) {
    return Response.json({ error: "AI 연결 설정이 필요합니다. 관리자에게 API 설정을 확인해 주세요." }, { status: 503 });
  }
  try {
    const questions = await buildSetWithAi(q);
    return Response.json({ questions });
  } catch (err) {
    return aiErrorResponse(err, "set");
  }
}
