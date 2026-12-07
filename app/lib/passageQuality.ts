import type { GenerateSettings } from './types';

export function needsLogicalPassage(s: Pick<GenerateSettings,'area'|'subType'>): boolean {
  return s.area === 'reading' && !['내용 일치/불일치','실용문/안내문 일치','도표 정보 파악'].includes(s.subType);
}

export const LOGIC_GUIDE = `[지문 내용 및 논리 품질 기준]
- 먼저 소재를 좁혀 하나의 구체적 개념, 현상, 원리 또는 논쟁점을 정한다. 소재의 사전식 정의나 장점 나열에 그치지 않는다.
- 글 전체가 하나의 중심 논지를 발전시켜야 한다. 각 문장은 앞 문장의 개념을 받아 설명, 근거, 예시, 반론 또는 함의를 추가한다. 문장 간 지시 대상과 인과·대조 관계가 명확해야 한다.
- 소재에 적합한 전개를 선택한다: 통념과 실제의 대조, 원인과 작동 기제 및 결과, 조건에 따른 차이, 문제와 해결 원리, 구체 사례에서 일반 원리 도출. 모든 글에 동일한 틀이나 접속사를 강제하지 않는다.
- 일반 독해에서는 가상 교사·학생·이름 붙인 인물의 일화나 교훈적 상황극을 도입하지 않는다. 사례가 필요하면 논지를 설명하는 구체적 현상으로 사용한다. 교육 소재도 교육 현상의 원리를 설명한다.
- 고등학교는 추상적 개념과 구체적 근거를 연결하여 추론할 여지를 만들고, 중학교는 친숙한 현상과 명료한 인과·비교, 초등학교는 구체적인 상황과 쉬운 문장으로 논리를 구현한다. 난이도를 높이기 위해 생소한 어휘만 늘리지 않는다.
- 근거 없는 연구 결과, 학자 이름, 인용문, 정확한 통계, 역사적 사실을 지어내지 않는다. 사실 확인이 불가능한 구체적 주장은 피하고 가정 사례는 가정임을 드러낸다.
- 문항을 제거해도 독립적인 자연스러운 영어 글이어야 한다. 기계적인 도입, 같은 주장 반복, 주제 이탈, 갑작스러운 결론, 상투적인 교훈을 피한다. 설명문/논설문에 적합한 자연스러운 문체를 사용한다.`;

export function normalizedPassage(s:string):string {
 return s.replace(/<\/?u>/gi,'').replace(/[①②③④⑤ⓐⓑⓒⓓⓔ]/g,'').replace(/\s+/g,' ').trim();
}

export function passageMustStayExact(subType:string,categoryKey:string):boolean {
 return categoryKey!=='D' && ['글의 주제','글의 제목','글의 요지','필자의 주장','요약문 완성','요약문 빈칸 완성(서술형)','주제문/요지 영작','본문 내용 기반 영어로 답하기'].includes(subType);
}
