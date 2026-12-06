import standards from "./data/standards.json";
import type { Area, GenerateSettings, Level, Question, TransformSettings } from "./types";
import { isConstructedCategory, isGrammarCategory } from "./types";

/** 템플릿 빌더가 반환하는 기본 문항 (난이도·형식·출처는 상위에서 부여) */
type BaseQuestion = Omit<Question, "difficulty" | "format" | "source" | "modelAnswer" | "scoringCriteria"> &
  Partial<Pick<Question, "format" | "modelAnswer" | "scoringCriteria">>;

/**
 * 2022 개정 영어과 교육과정 성취기준 데이터베이스
 */
interface AchievementInfo {
  code: string;
  desc: string;
}

export function getAchievementStandard(area: Area, level: Level, subType: string, isGrammar: boolean): AchievementInfo {
  const t = subType || "";
  const table: Record<string,{code:string;desc:string;page:number}> = standards;
  let code = "";
  if (!isGrammar) {
    const detail=/세부|일치|불일치|도표|정보|숫자|장소|관계 추론/.test(t);
    const main=/주제|제목|요지|주장|중심|요약/.test(t);
    const order=/순서|삽입|흐름|연결|무관/.test(t);
    if (level === "elementary") code=detail?"6영01-04":main?"6영01-05":order?"6영01-06":"";
    if (level === "middle") code=detail?"9영01-02":main?"9영01-03":order?"9영01-04":/심경|감정/.test(t)?"9영01-05":/목적|의도/.test(t)?"9영01-06":/함축/.test(t)?"9영01-07":"";
    if (level === "high") code=detail?"10공영1-01-01":main?"10공영1-01-02":order?"10공영1-01-06":/심경|감정|목적|의도|분위기/.test(t)?"10공영1-01-03":/함축/.test(t)?"10공영1-01-05":"";
  }
  const entry=table[code];
  return entry?{code:`[${entry.code}]`,desc:entry.desc}:{code:"연계 확인 필요",desc:"출제 유형만으로 특정 성취기준을 확정할 수 없습니다."};
}

/**
 * 내장 템플릿 기반 문항 생성기 (AI API 키가 없을 때의 대체 수단)
 * ※ 미리 작성된 예시 지문을 조합하므로 '신규 문항'이 보장되지 않습니다.
 */
export function generateQuestionBySettings(settings: GenerateSettings): Question {
  const base = buildBaseQuestion(settings);
  return {
    ...base,
    difficulty: settings.difficulty,
    format: base.format ?? "mcq",
    source: "template",
  };
}

/**
 * AI API 키가 없을 때 입력 문항을 지정 유형 형식에 맞게 최소 변환하는 대체 생성기
 */
export function transformQuestionBySettings(s: TransformSettings): Question {
  const level: Level = s.level ?? "high";
  const difficulty = s.difficulty ?? "mid";
  const isGrammar = isGrammarCategory(s.area, s.categoryKey);
  const constructed = isConstructedCategory(s.area, s.categoryKey);
  const std = getAchievementStandard(s.area, level, s.subType, isGrammar);
  const passage = s.sourceText.trim();

  const instructionMap: Record<string, string> = {
    "글의 주제": "다음 글의 주제로 가장 적절한 것은?",
    "글의 제목": "다음 글의 제목으로 가장 적절한 것은?",
    "글의 요지": "다음 글의 요지로 가장 적절한 것은?",
    "필자의 주장": "다음 글에서 필자가 주장하는 바로 가장 적절한 것은?",
    "함축 의미 추론": "밑줄 친 부분이 다음 글에서 의미하는 바로 가장 적절한 것은?",
    "빈칸 추론": "다음 빈칸에 들어갈 말로 가장 적절한 것은?",
    "글의 순서 배열(A-B-C)": "주어진 글 다음에 이어질 글의 순서로 가장 적절한 것은?",
    "문장 삽입": "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?",
    "무관한 문장 찾기": "다음 글에서 전체 흐름과 관계 없는 문장은?",
    "요약문 완성": "다음 글의 내용을 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?",
    "내용 일치/불일치": "다음 글의 내용과 일치하지 않는 것은?",
    "실용문/안내문 일치": "다음 안내문의 내용과 일치하는 것은?",
    "도표 정보 파악": "다음 도표의 내용과 일치하지 않는 것은?",
  };

  const instruction = isGrammar
    ? "다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?"
    : constructed
      ? `다음 글을 읽고, [${s.subType || "서술형"}] 물음에 답하시오.`
      : s.area === "listening"
        ? `다음을 듣고, [${s.subType || "듣기"}] 가장 적절한 것을 고르시오.`
        : (instructionMap[s.subType] ?? "다음 글을 읽고 물음에 답하시오.");

  return {
    id: `tr-${Date.now()}`,
    area: s.area,
    level,
    difficulty,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: s.grammarTargets,
    topic: "입력 문항 변형",
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction,
    passage,
    choices: constructed
      ? []
      : [
          "(AI 키 설정 후 1번 선지가 자동 생성됩니다)",
          "(AI 키 설정 후 2번 선지가 자동 생성됩니다)",
          "(AI 키 설정 후 3번 선지가 자동 생성됩니다)",
          "(AI 키 설정 후 4번 선지가 자동 생성됩니다)",
          "(AI 키 설정 후 5번 선지가 자동 생성됩니다)",
        ],
    answer: constructed ? -1 : 0,
    explanation:
      "현재 서버에 GEMINI_API_KEY가 설정되어 있지 않아 입력하신 원문을 그대로 표시한 기본 틀만 생성되었습니다. 실제 지문 기반 변형(빈칸·어법·순서·서술형 등)을 생성하려면 .env.local에 GEMINI_API_KEY를 설정해 주세요.",
    format: constructed ? "constructed" : "mcq",
    modelAnswer: constructed ? "(AI 키 설정 후 모범 답안이 자동 생성됩니다)" : undefined,
    scoringCriteria: constructed ? "(AI 키 설정 후 채점 기준이 자동 생성됩니다)" : undefined,
    source: "template",
  };
}

function buildBaseQuestion(settings: GenerateSettings): BaseQuestion {
  const { area, level, categoryKey, subType } = settings;
  const isGrammar = area === "reading" && categoryKey === "D";
  const standard = getAchievementStandard(area, level, subType, isGrammar);

  const id = `q-${Date.now()}`;

  // 0. 서술형 (독해 E)
  if (area === "reading" && categoryKey === "E") {
    return buildConstructedFallback(id, settings, standard);
  }

  // 1. 어법 및 문법 유형 처리
  if (isGrammar) {
    return buildGrammarQuestion(id, settings, standard);
  }

  // 2. 독해 영역
  if (area === "reading") {
    switch (subType) {
      case "글의 주제":
      case "글의 제목":
      case "글의 요지":
      case "필자의 주장":
        return buildMainIdeaQuestion(id, settings, standard);

      case "함축 의미 추론":
        return buildImpliedMeaningQuestion(id, settings, standard);

      case "빈칸 추론":
        return buildBlankInferenceQuestion(id, settings, standard);

      case "글의 순서 배열(A-B-C)":
        return buildOrderArrangementQuestion(id, settings, standard);

      case "문장 삽입":
        return buildSentenceInsertionQuestion(id, settings, standard);

      case "무관한 문장 찾기":
        return buildIrrelevantSentenceQuestion(id, settings, standard);

      case "요약문 완성":
        return buildSummaryCompletionQuestion(id, settings, standard);

      case "내용 일치/불일치":
        return buildFactCheckQuestion(id, settings, standard);

      case "실용문/안내문 일치":
        return buildPracticalNoticeQuestion(id, settings, standard);

      case "도표 정보 파악":
        return buildGraphInfoQuestion(id, settings, standard);

      default:
        return buildMainIdeaQuestion(id, settings, standard);
    }
  }

  // 3. 듣기 영역
  return buildListeningQuestion(id, settings, standard);
}

/* ======================================================================
 * 0. 서술형 (독해 E) — 템플릿 대체 버전
 *    대의 파악 지문을 재활용해 서술형 발문·모범답안·채점기준을 구성
 * ====================================================================== */
function buildConstructedFallback(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  const src = buildMainIdeaQuestion(id, { ...s, categoryKey: "A", subType: "글의 요지" }, std);
  const key = src.choices[src.answer]?.replace(/^[①②③④⑤]\s*/, "") ?? "";
  const firstSentence = src.passage.split(/(?<=[.!?])\s+/)[0] ?? "";
  const words = firstSentence.replace(/[.,!?]/g, "").split(/\s+/).filter(Boolean);
  const shuffled = [...words].sort((a, b) => a.localeCompare(b));

  const common = {
    ...src,
    categoryKey: "E",
    categoryLabel: "서술형",
    subType: s.subType,
    format: "constructed" as const,
    choices: [],
    answer: -1,
    boxContent: undefined,
  };

  switch (s.subType) {
    case "주어진 단어 배열 영작":
      return {
        ...common,
        instruction: "다음 글의 첫 문장이 되도록 <보기>의 단어를 바르게 배열하여 쓰시오. (필요시 대·소문자를 바꿀 것)",
        boxContent: `<보기>  ${shuffled.join(" / ")}`,
        passage: src.passage.replace(firstSentence, "(                                        )"),
        modelAnswer: firstSentence,
        scoringCriteria: "· 어순과 철자가 모두 정확하면 만점\n· 단어 1개의 위치 오류: 부분 점수(50%)\n· 2개 이상 오류 또는 단어 누락: 0점",
      };
    case "어법상 틀린 부분 고쳐 쓰기":
    case "본문 내용 기반 영어로 답하기":
    case "지칭 대상/의미 우리말로 쓰기":
    case "요약문 빈칸 완성(서술형)":
    case "주제문/요지 영작":
    default:
      return {
        ...common,
        instruction: `다음 글의 요지를 우리말 또는 영어 한 문장으로 쓰시오. [${s.subType}]`,
        modelAnswer: key,
        scoringCriteria:
          "· 글의 핵심 내용을 정확히 포함하면 만점\n· 핵심 내용 일부만 포함: 부분 점수(50%)\n· 세부 사실만 서술하거나 내용이 틀리면 0점",
        explanation: `${src.explanation}\n\n※ 내장 템플릿으로 만든 대체 문항입니다. 정식 서술형 신규 문항은 AI 연동 후 생성됩니다.`,
      };
  }
}


/* ======================================================================
 * 1. 어법 및 문법 (독해 D)
 * ====================================================================== */
function buildGrammarQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  const targetName = s.grammarTargets.length > 0 ? s.grammarTargets.join(", ") : "시제/일치, 관계사";

  if (s.level === "elementary") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: "어법상 틀린 부분 찾기",
      grammarTargets: s.grammarTargets,
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: `다음 글의 밑줄 친 ①~⑤ 중, 어법상 틀린 것은? [출제 타깃: ${targetName}]`,
      passage: [
        `Today, Minho and his friends ① are playing soccer in the school field. `,
        `Minho runs very fast and he ② kicks the ball toward the goal. `,
        `His dog, Max, ③ is watching them happily by the bench. `,
        `Suddenly, the ball flew over the fence, and Max ④ run to fetch it quickly. `,
        `Everyone smiled and thanked Max because he is so ⑤ smart.`,
      ].join(""),
      choices: [
        "① are playing",
        "② kicks",
        "③ is watching",
        "④ run",
        "⑤ smart",
      ],
      answer: 3,
      explanation: [
        `[정답 풀이] ④`,
        `문맥상 공이 울타리 너머로 날아간 과거 시점(Suddenly, the ball flew...)의 동작이므로, 주어 Max 뒤의 동사도 과거형인 'ran'으로 써야 어법상 자연스럽습니다. 현재형 'run'은 시제 일치에 어긋납니다.`,
        ``,
        `[각 선지 분석]`,
        `① Minho and his friends는 복수 주어이므로 현재진행형 are playing이 맞습니다.`,
        `② 3인칭 단수 주어 he에 맞추어 현재형 kicks가 바르게 쓰였습니다.`,
        `③ 단수 주어 His dog, Max에 현재진행형 is watching이 적절합니다.`,
        `④ 과거 시제 문맥(flew)이므로 run → ran으로 고쳐야 합니다. (정답)`,
        `⑤ be동사 뒤 보어 자리에 형용사 smart가 적절하게 쓰였습니다.`,
        ``,
        `[전문 해석] 오늘 민호와 그의 친구들은 학교 운동장에서 축구를 하고 있습니다. 민호는 매우 빠르게 달려 골대를 향해 공을 찹니다. 그의 개 맥스는 벤치 옆에서 행복하게 그들을 바라보고 있습니다. 갑자기 공이 울타리 너머로 날아갔고, 맥스는 그것을 가져오기 위해 빠르게 달려갔습니다. 모든 이들은 맥스가 너무나 영리했기 때문에 미소를 지으며 고마워했습니다.`,
      ].join("\n"),
      vocabulary: "kick 차다, fence 울타리, fetch 가져오다, suddenly 갑자기",
    };
  } else if (s.level === "middle") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: "어법상 틀린 부분 찾기",
      grammarTargets: s.grammarTargets,
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: `다음 글의 밑줄 친 ①~⑤ 중, 어법상 틀린 것은? [출제 타깃: ${targetName}]`,
      passage: [
        `Many teenagers today spend hours on social media every day. `,
        `According to a recent study, adolescents ① who use smartphones late at night often suffer from poor sleep quality. `,
        `Blue light from screens prevents the brain from ② producing melatonin, a hormone that regulates sleep cycles. `,
        `Consequently, students find it ③ difficult to concentrate during morning classes. `,
        `Educators suggest that phone usage ④ is limited at least one hour before going to bed, `,
        `allowing young people ⑤ to develop healthier resting habits.`,
      ].join(""),
      choices: [
        "① who",
        "② producing",
        "③ difficult",
        "④ is limited",
        "⑤ to develop",
      ].map((c) => c.replace(" ", " ")),
      answer: 3,
      explanation: [
        `[정답 풀이] ④`,
        `'Educators suggest that...' 문장에서 제안·권고를 나타내는 동사 suggest의 목적어인 that절에서는 당위성을 나타내는 '(should) + 동사원형' 형태가 와야 합니다. 또한 주어인 phone usage(스마트폰 사용)는 '제한되는' 수동의 의미이므로, is limited가 아니라 (should) be limited로 고쳐야 어법상 옳습니다.`,
        ``,
        `[각 선지 분석]`,
        `① 선행사 adolescents(청소년들)를 수식하는 주격 관계대명사 who로 올바릅니다.`,
        `② 'prevent A from -ing'(A가 ~하는 것을 막다) 구문에서 전치사 from의 목적어로 동명사 producing이 바르게 사용되었습니다.`,
        `③ 'find + it(가목적어) + 목적격보어(형용사) + to부정사(진목적어)' 구문으로 형용사 difficult가 바릅니다.`,
        `④ 당위 표현으로 suggest that + S + (should) be p.p. 형태가 되어야 하므로 is limited → (should) be limited가 되어야 합니다. (정답)`,
        `⑤ 'allow + 목적어 + to부정사' 구문으로 to develop이 올바르게 연결되었습니다.`,
      ].join("\n"),
      vocabulary: "adolescent 청소년, regulate 조절하다, concentrate 집중하다, usage 사용량",
    };
  } else {
    // High level
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: "어법상 틀린 부분 찾기",
      grammarTargets: s.grammarTargets,
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: `다음 글의 밑줄 친 ①~⑤ 중, 어법상 틀린 것은? [출제 타깃: ${targetName}]`,
      passage: [
        `In contemporary cognitive science, the hypothesis that human decision-making relies exclusively on conscious deliberation ① has been largely dismantled. `,
        `Neuroimaging studies indicate that subconscious neural circuits initiate motor responses fractions of a second before individuals become aware of their intentions. `,
        `This empirical observation, however, does not necessarily imply that free will is entirely illusory; `,
        `rather, it suggests a dynamic feedback loop ② in which conscious reflection can retroactively modulate future automated reactions. `,
        `Furthermore, individuals ③ exposed to cognitively demanding stimuli tend to exhibit heightened reliance on intuitive heuristics. `,
        `Had classical philosophers recognized the brain's computational constraints, they ④ would formulate fundamentally different ethical frameworks. `,
        `Understanding these neurological underpinnings enables researchers ⑤ to devise more effective behavioral interventions.`,
      ].join(""),
      choices: [
        "① has been largely dismantled",
        "② in which",
        "③ exposed",
        "④ would formulate",
        "⑤ to devise",
      ],
      answer: 3,
      explanation: [
        `[정답 풀이] ④`,
        `문장의 조건절 'Had classical philosophers recognized...'(도치된 가정법 과거완료: If classical philosophers had recognized...)는 과거 사실에 반대되는 가정을 나타냅니다. 따라서 주절의 형태는 가정법 과거완료 귀결절인 '조동사 과거형(would) + have p.p.'가 되어야 하므로, would formulate를 'would have formulated'로 고쳐야 어법상 적절합니다.`,
        ``,
        `[각 선지 분석]`,
        `① 주어 the hypothesis에 상응하는 단수 동사이자 현재완료 수동태 has been dismantled로 수일치와 태가 정확합니다.`,
        `② 전치사 + 관계대명사(in which) 뒤에 완전한 절(conscious reflection can... modulate...)이 이어져 구조상 완벽합니다.`,
        `③ individuals를 후치 수식하는 과거분사구로, 수동 관계(노출된)를 나타내는 exposed가 올바릅니다.`,
        `④ 가정법 과거완료 조건절(Had S p.p.)에 호응하는 주절이므로 would formulate → would have formulated로 수정해야 합니다. (정답)`,
        `⑤ enable + 목적어 + to부정사 구조로 to devise가 바르게 사용되었습니다.`,
      ].join("\n"),
      vocabulary: "deliberation 숙고, dismantle 해체하다, illusory 착각의, heuristcs 발견법/휴리스틱, underpinnings 기초/기반",
    };
  }
}

/* ======================================================================
 * 2. 대의 파악 (독해 A: 주제, 제목, 요지, 주장)
 * ====================================================================== */
function buildMainIdeaQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  const instructionMap: Record<string, string> = {
    "글의 주제": "다음 글의 주제로 가장 적절한 것은?",
    "글의 제목": "다음 글의 제목으로 가장 적절한 것은?",
    "글의 요지": "다음 글의 요지로 가장 적절한 것은?",
    "필자의 주장": "다음 글에서 필자가 주장하는 바로 가장 적절한 것은?",
  };
  const inst = instructionMap[s.subType] ?? "다음 글의 주제로 가장 적절한 것은?";

  if (s.level === "elementary") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: inst,
      passage: [
        `Eating breakfast every morning is very important for students. `,
        `When you wake up, your body needs fresh energy to start the day. `,
        `Studies show that children who eat a healthy breakfast can think better and concentrate more in class. `,
        `They also feel happy and have plenty of energy to run and play sports with friends. `,
        `Even a simple meal, such as a banana and a glass of milk, can make a big difference. `,
        `Therefore, make sure you never skip breakfast for your health and school life.`,
      ].join(""),
      choices: [
        "아침 식사를 규칙적으로 챙겨 먹는 것의 중요성",
        "운동 후 충분한 물을 마셔야 하는 이유",
        "친구들과 학교에서 규칙을 지키는 방법",
        "과일과 채소를 올바르게 보관하는 비결",
        "수업 시간에 바른 자세를 유지해야 하는 필요성",
      ],
      answer: 0,
      explanation: [
        `[정답 풀이] ①`,
        `글 전체에서 아침 식사가 학생들의 두뇌 활동과 집중력 향상, 건강에 미치는 긍정적 효과를 설명하며, 바쁜 아침이라도 간단한 식사를 거르지 말아야 한다고 강조하고 있습니다. 따라서 정답은 ① '아침 식사를 규칙적으로 챙겨 먹는 것의 중요성'입니다.`,
        ``,
        `[전문 해석] 매일 아침 아침 식사를 하는 것은 학생들에게 매우 중요합니다. 여러분이 일어났을 때, 몸은 하루를 시작할 신선한 에너지를 필요로 합니다. 연구에 따르면 건강한 아침 식사를 하는 아이들이 수업 시간에 더 잘 생각하고 집중할 수 있습니다. 그들은 또한 기분이 좋고 친구들과 운동하며 뛰어놀 충분한 에너지를 갖게 됩니다. 바나나 한 개와 우유 한 잔 같은 간단한 식사도 큰 차이를 만들 수 있습니다. 그러므로 건강과 학교생활을 위해 아침을 절대 거르지 않도록 하세요.`,
      ].join("\n"),
      vocabulary: "breakfast 아침식사, concentrate 집중하다, skip 거르다/건너뛰다",
    };
  } else if (s.level === "middle") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: inst,
      passage: [
        `Failure is often viewed as something negative that must be avoided at all costs. `,
        `However, in both science and personal growth, setbacks serve as critical stepping stones toward real progress. `,
        `Thomas Edison conducted thousands of unsuccessful experiments before finally creating a durable incandescent light bulb. `,
        `Instead of seeing those attempts as wasted time, he stated that he had successfully identified thousands of ways that did not work. `,
        `When we analyze what went wrong, we obtain invaluable insights that success alone rarely provides. `,
        `Embracing mistakes with resilience transforms apparent defeats into powerful learning opportunities.`,
      ].join(""),
      choices: [
        "the psychological burden of continuous academic competition",
        "the necessity of learning from failure for meaningful growth",
        "the historical impact of scientific inventions on modern society",
        "the danger of repeating careless errors without self-reflection",
        "the importance of setting realistic goals to prevent disappointment",
      ],
      answer: 1,
      explanation: [
        `[정답 풀이] ②`,
        `실패를 피해야 할 부정적 요소가 아니라 성장을 위한 필수적인 디딤돌(stepping stone)로 보아야 하며, 에디슨의 일화처럼 실패를 분석하고 수용할 때 진정한 배움과 통찰을 얻는다는 내용입니다. 따라서 ② '의미 있는 성장을 위해 실패로부터 배우는 것의 필요성'이 글의 주제/제목으로 가장 적절합니다.`,
        ``,
        `[오답 선지 해석]`,
        `① 지속적인 학업 경쟁의 심리적 부담`,
        `③ 과학적 발명이 현대 사회에 미친 역사적 영향`,
        `④ 자기 성찰 없이 부주의한 실수를 반복하는 것의 위험성`,
        `⑤ 실망을 방지하기 위해 현실적인 목표를 설정하는 것의 중요성`,
      ].join("\n"),
      vocabulary: "setback 좌절/실패, durable 내구성 있는, invaluable 매우 귀중한, resilience 회복탄력성",
    };
  } else {
    // High level
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: inst,
      passage: [
        `The paradox of ubiquitous algorithmic personalization lies in its subtle erosion of serendipitous discovery. `,
        `As recommendation engines continuously refine user profiles based on historical preference data, `,
        `they construct cognitive echo chambers that systematically filter out divergent perspectives and unfamiliar genres. `,
        `While this frictionless content curation maximizes short-term engagement and platform retention, `,
        `it inadvertently attenuates intellectual curiosity and conceptual cross-pollination. `,
        `True intellectual breakthroughs historically emerged not from consuming predictable continuations of existing knowledge, `,
        `but from unexpected collisions between disparate fields. `,
        `By insulating individuals from cognitive dissonance, hyper-tailored information architectures risk cultivating a homogenized epistemic horizon.`,
      ].join(""),
      choices: [
        "unintended cognitive limitations imposed by algorithmic personalization",
        "technological breakthroughs enhancing consumer data privacy protection",
        "economic benefits of hyper-targeted advertising in modern e-commerce",
        "strategies for optimizing user engagement across digital media platforms",
        "the historical evolution of information dissemination from print to digital",
      ],
      answer: 0,
      explanation: [
        `[정답 풀이] ①`,
        `글쓴이는 추천 알고리즘의 초개인화가 이용자에게 친숙한 정보만을 제공함으로써 인지적 반향실(echo chamber)을 만들고, 우연한 발견(serendipitous discovery)과 지적 호기심, 융합적 사고를 제한하는 부작용을 비판하고 있습니다. 따라서 ① '알고리즘 개인화에 의해 초래되는 의도치 않은 인지적 한계'가 가장 정확한 주제/제목입니다.`,
        ``,
        `[전문 해석] 만연한 알고리즘 개인화의 역설은 우연한 발견에 대한 미묘한 침식에 있다. 추천 엔진이 과거 선호도 데이터를 기반으로 사용자 프로필을 끊임없이 미세조정함에 따라, 이들은 이질적인 관점과 낯선 장르를 체계적으로 걸러내는 인지적 반향실을 구축한다. 이러한 마찰 없는 콘텐츠 큐레이션은 단기적 몰입과 플랫폼 잔존율을 극대화하지만, 무심코 지적 호기심과 개념적 상호수분을 약화시킨다. 진정한 지적 돌파구는 역사적으로 기존 지식의 예측 가능한 연장을 소비하는 것이 아니라, 이질적 분야 간의 예상치 못한 충돌에서 비롯되었다. 인지적 불협화음으로부터 개인을 차단함으로써, 지나치게 맞춤화된 정보 구조는 균질화된 인식의 지평을 양산할 위험을 초래한다.`,
      ].join("\n"),
      vocabulary: "serendipitous 우연히 발견하는, echo chamber 반향실, attenuate 약화시키다, cognitive dissonance 인지부조화, epistemic 인식론의",
    };
  }
}

/* ======================================================================
 * 3. 함축 의미 추론 (독해 A)
 * ====================================================================== */
function buildImpliedMeaningQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "밑줄 친 부분이 다음 글에서 의미하는 바로 가장 적절한 것은?",
    passage: [
      `In organizational leadership, many executives take pride in keeping an open-door policy, assuming it fosters genuine transparency. `,
      `However, when subordinates observe that unconventional proposals are quietly dismissed or subtly penalized, `,
      `the theoretical open door becomes nothing more than a revolving entrance leading right back to conformity. `,
      `True innovation requires psychological safety, where dissenting voices are actively solicited rather than merely tolerated. `,
      `Without intentional cultural encouragement, employees will continue to `,
      `<u>wear the invisible mask of agreement</u> `,
      `in every strategic meeting, nodding enthusiastically while withholding their most profound insights.`,
    ].join(""),
    choices: [
      "conceal authentic opinions to avoid conflict and conform to the majority",
      "actively participate in team discussions using creative thinking tools",
      "wear protective gear to maintain hygiene in collaborative workspaces",
      "refuse to attend meetings that lack clear strategic objectives",
      "challenge superior authority through anonymous written feedback",
    ],
    answer: 0,
    explanation: [
      `[정답 풀이] ①`,
      `밑줄 친 'wear the invisible mask of agreement'(동의의 보이지 않는 가면을 쓰다)는 반대 의견을 내기 어려운 조직 문화 속에서 직원들이 회의 때 고개를 끄덕이며 진정한 속마음이나 독창적 견해를 숨긴다는 문맥입니다. 따라서 ① '갈등을 피하고 다수에 순응하기 위해 본래의 의견을 숨기다'가 가장 부합합니다.`,
    ].join("\n"),
    vocabulary: "transparency 투명성, conformity 순응, dissenting 반대하는, withhold 보류하다/숨기다",
  };
}

/* ======================================================================
 * 4. 빈칸 추론 (독해 B)
 * ====================================================================== */
function buildBlankInferenceQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  if (s.level === "elementary") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "다음 빈칸에 들어갈 말로 가장 알맞은 것은?",
      passage: [
        `My name is Minji. Every Saturday, I go to the park with my dog, Coco. `,
        `Coco loves to run and play with a ball. But last Saturday, it rained all day. `,
        `We could not go outside, and Coco looked very sad. So I had an idea. `,
        `I made a small ball with my old socks. We played with it in the living room. `,
        `Coco was happy again! Now I know that we can have fun ____________.`,
      ].join(""),
      choices: [
        "only at the park",
        "even at home",
        "with new toys",
        "on sunny days",
        "with my friends",
      ],
      answer: 1,
      explanation: [
        `[정답 풀이] ②`,
        `비가 와서 공원에 나가지 못했지만, 양말로 공을 만들어 집 안 거실에서도 코코와 신나게 놀았다는 경험을 통해 '집에서도(even at home)' 재미있게 놀 수 있음을 깨달았다는 결론이 빈칸에 들어가는 것이 가장 자연스럽습니다.`,
      ].join("\n"),
      vocabulary: "rain 비가 오다, living room 거실, sock 양말",
    };
  } else if (s.level === "middle") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "다음 빈칸에 들어갈 말로 가장 적절한 것을 고르시오.",
      passage: [
        `When people communicate online, they often feel freer to share personal emotions and confidential stories than in face-to-face interactions. `,
        `Psychologists refer to this phenomenon as the "online disinhibition effect." `,
        `Because physical cues such as eye contact, facial expressions, and vocal tone are absent, `,
        `individuals perceive a sense of invisibility behind digital screens. `,
        `However, this lack of immediate feedback can easily blur moral boundaries. `,
        `Words typed in haste without empathetic contemplation can cause severe emotional harm, `,
        `proving that digital anonymity frequently ____________.`,
      ].join(""),
      choices: [
        "encourages active participation in local charitable projects",
        "lowers the threshold for irresponsible verbal behavior",
        "improves deep interpersonal understanding across cultures",
        "guarantees absolute privacy and cybersecurity for every user",
        "prevents misunderstandings between different generations",
      ],
      answer: 1,
      explanation: [
        `[정답 풀이] ②`,
        `온라인 환경에서는 비언어적 단서 부재와 익명성(invisibility)으로 인해 절제력이 약화(disinhibition)되고 무책임한 발언이나 상처 주는 말이 쉽게 나올 수 있다는 내용입니다. 따라서 빈칸에는 ② '무책임한 언어적 행동의 문턱을 낮춘다(lowers the threshold for irresponsible verbal behavior)'가 가장 적절합니다.`,
      ].join("\n"),
      vocabulary: "disinhibition 탈억제, anonymity 익명성, threshold 문턱/한계, contemplation 숙고",
    };
  } else {
    // High level
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "다음 빈칸에 들어갈 말로 가장 적절한 것을 고르시오.",
      passage: [
        `In complex adaptive systems, the pursuit of maximum local efficiency often precipitates systemic fragility. `,
        `Modern global supply chains exemplify this principle: by optimizing inventories through precision "just-in-time" logistics, `,
        `corporations eliminated redundancies and slashed short-term operational expenditures. `,
        `However, when unexpected geopolitical upheavals or natural calamities disrupt a singular critical node, `,
        `the entire interconnected architecture grinds to an immediate halt. `,
        `Nature, by contrast, preserves resilience through biological diversity and metabolic redundancy; `,
        `multiple overlapping pathways ensure that the failure of one component does not collapse the whole organism. `,
        `True sustainability in human design therefore mandates that we recognize ____________.`,
      ].join(""),
      choices: [
        "efficiency and resilience frequently represent reciprocal trade-offs",
        "technological automation permanently eliminates logistical disruptions",
        "centralized governance models invariably outperform distributed networks",
        "reducing operational redundancies is the paramount goal of modern enterprise",
        "natural ecosystems operate exclusively on rigorous cost-benefit equations",
      ],
      answer: 0,
      explanation: [
        `[정답 풀이] ①`,
        `지문은 단기 효율성만을 극대화한 공급망이 예상치 못한 충격에 전체적으로 붕괴하는 취약성을 지니며, 자연 생태계는 중복성(redundancy)을 유지함으로써 회복탄력성을 확보한다는 점을 대비하고 있습니다. 따라서 인간 시스템 설계 시 ① '효율성과 회복탄력성은 상호 절충 관계(trade-off)를 나타낸다'는 점을 인식해야 한다는 결론이 타당합니다.`,
      ].join("\n"),
      vocabulary: "fragility 취약성, redundancy 잉여/중복성, upheaval 격변, reciprocal 상호적인, trade-off 절충",
    };
  }
}

/* ======================================================================
 * 5. 글의 순서 배열 (독해 B)
 * ====================================================================== */
function buildOrderArrangementQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "주어진 글 다음에 이어질 글의 순서로 가장 적절한 것을 고르시오.",
    boxContent:
      "Honeybees communicate the location of distant food sources through a sophisticated choreography known as the 'waggle dance.' When a successful forager returns to the hive, she performs this rhythmic movement on the vertical honeycomb.",
    passage: [
      "(A) Furthermore, the vigor and duration of the dance convey the distance to the floral patch. A longer waggle phase indicates that nectar seekers must fly a greater distance across the landscape.\n\n",
      "(B) The angle of the waggle run relative to gravity directly corresponds to the angle between the sun and the flowers. By interpreting this celestial geometry in total darkness, nestmates decipher exactly which direction to fly.\n\n",
      "(C) Through this astonishing recruitment mechanism, the colony efficiently mobilizes hundreds of workers toward rich pollen reserves before competitors discover them.",
    ].join(""),
    choices: [
      "① (A) - (C) - (B)",
      "② (B) - (A) - (C)",
      "③ (B) - (C) - (A)",
      "④ (C) - (A) - (B)",
      "⑤ (C) - (B) - (A)",
    ],
    answer: 1,
    explanation: [
      `[정답 풀이] ② (B) - (A) - (C)`,
      `주어진 글에서 꿀벌이 8자 춤(waggle dance)으로 먹이 위치를 알린다는 도입부가 제시되었습니다.`,
      `→ (B): 춤의 각도가 태양과 꽃 사이의 각도(방향 정보)에 해당한다는 설명이 이어집니다.`,
      `→ (A): Furthermore(게다가)로 방향에 이어 '거리 정보'(distance)가 춤의 지속 시간으로 전달된다는 추가 정보가 연결됩니다.`,
      `→ (C): Through this astonishing recruitment mechanism(이러한 놀라운 모집 메커니즘을 통해)으로 춤을 통한 군집 동원의 최종 효과를 요약하며 글을 마무리합니다.`,
      `따라서 올바른 순서는 (B) - (A) - (C)입니다.`,
    ].join("\n"),
    vocabulary: "forager 먹이 찾는 벌, celestial 천체의, decipher 해독하다, mobilize 동원하다",
  };
}

/* ======================================================================
 * 6. 문장 삽입 (독해 B)
 * ====================================================================== */
function buildSentenceInsertionQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳을 고르시오.",
    boxContent:
      "However, when ambient temperatures drop below freezing, trees alter their internal biochemistry to prevent water inside cells from turning into destructive ice crystals.",
    passage: [
      `Deciduous trees in temperate regions undergo dramatic adaptations to endure severe winter conditions. `,
      `[ ① ] During autumn, shortening day lengths trigger the withdrawal of precious nutrients from leaves back into the trunk and roots. `,
      `[ ② ] After shedding foliage, the dormant tree enters a metabolic slowdown that conserves vital energy reserves. `,
      `[ ③ ] They accumulate concentrated sugars and special antifreeze proteins within cellular fluids, effectively lowering the freezing point. `,
      `[ ④ ] In this supercooled state, harmless ice can form harmlessly in the extracellular spaces between cells rather than within the delicate cellular membranes. `,
      `[ ⑤ ] Thanks to this multi-tiered survival strategy, ancient forests withstand sub-zero blasts season after season.`,
    ].join(""),
    choices: [
      "①",
      "②",
      "③",
      "④",
      "⑤",
    ],
    answer: 2,
    explanation: [
      `[정답 풀이] ③`,
      `주어진 문장은 '그러나 기온이 영하로 떨어질 때 나무는 세포 내 결빙을 막기 위해 체내 생화학적 조성을 변화시킨다'는 내용입니다.`,
      `[ ③ ] 바로 뒤의 문장에서 'They accumulate concentrated sugars and special antifreeze proteins...'(그들은 농축된 당분과 특수 항동결 단백질을 축적한다)의 'They'가 주어진 문장의 'trees'를 가리키며, 생화학적 변화의 구체적 방법이 시작되므로 [ ③ ] 자리가 가장 적절합니다.`,
    ].join("\n"),
    vocabulary: "deciduous 낙엽성의, dormant 휴면 상태의, extracellular 세포 외의, antifreeze 부동액",
  };
}

/* ======================================================================
 * 7. 무관한 문장 찾기 (독해 B)
 * ====================================================================== */
function buildIrrelevantSentenceQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "다음 글에서 전체 흐름과 관계 없는 문장은?",
    passage: [
      `Urban green spaces play an indispensable role in mitigating the urban heat island effect caused by dense concrete structures. `,
      `① Parks and roadside vegetation absorb solar radiation and cool surrounding neighborhoods through the process of evapotranspiration. `,
      `② In addition, urban foliage filters airborne particulate matter, thereby contributing to tangible improvements in civic respiratory health. `,
      `③ Real estate developers, however, frequently lobby municipal authorities to convert historical urban parks into luxury commercial complexes. `,
      `④ Furthermore, permeable soils in natural green areas reduce flood risks by absorbing torrential stormwater runoff. `,
      `⑤ Consequently, progressive city planners prioritize equitable access to green infrastructure as a vital public utility.`,
    ].join(""),
    choices: ["①", "②", "③", "④", "⑤"],
    answer: 2,
    explanation: [
      `[정답 풀이] ③`,
      `이 글은 도시 녹지 공간이 열섬 현상 완화(①), 대기 오염 정화(②), 빗물 흡수를 통한 홍수 예방(④) 등 도시 생태와 시민 건강에 제공하는 다각적 환경 혜택을 다루고 있습니다.`,
      `반면 ③번 문장은 부동산 개발업자들의 상업 복합단지 전환 로비에 관한 내용으로, 전체적인 녹지의 환경 생태적 기능이라는 글의 흐름에서 벗어납니다.`,
    ].join("\n"),
    vocabulary: "mitigate 완화하다, evapotranspiration 증발산, permeable 투과성의, runoff 유출수",
  };
}

/* ======================================================================
 * 8. 요약문 완성 (독해 B)
 * ====================================================================== */
function buildSummaryCompletionQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "다음 글의 내용을 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 가장 적절한 것은?",
    passage: [
      `A classic social psychology experiment divided students into two groups tasked with learning identical material. `,
      `Group 1 was told they would be tested on the content, whereas Group 2 was instructed that they would have to teach the material to fellow peers. `,
      `The results revealed that students who prepared with the expectation of teaching organized information more cohesively and retained core concepts significantly longer. `,
      `When individuals assume the role of an instructor, they proactively identify logical gaps and engage in deeper conceptual synthesis.`,
    ].join(""),
    boxContent:
      "[요약문]\nPreparing to __(A)__ material to others motivates learners to engage in deeper cognitive processing, resulting in more __(B)__ knowledge retention.",
    choices: [
      "① explain ···· durable",
      "② explain ···· selective",
      "③ criticize ···· temporary",
      "④ memorize ···· flexible",
      "⑤ memorize ···· biased",
    ],
    answer: 0,
    explanation: [
      `[정답 풀이] ① explain ···· durable`,
      `남에게 '가르칠(explain/teach)' 목적으로 학습을 준비할 때 더 깊은 인지적 종합이 일어나며, 지식이 훨씬 더 오래 지속(durable/retained significantly longer)된다는 내용입니다.`,
      `따라서 (A)에는 explain, (B)에는 durable이 가장 적절합니다.`,
    ].join("\n"),
    vocabulary: "cohesively 응집력 있게, synthesis 종합, retention 파지/보유, durable 지속적인",
  };
}

/* ======================================================================
 * 9. 내용 일치/불일치 (독해 C)
 * ====================================================================== */
function buildFactCheckQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "다음 글의 내용과 일치하지 않는 것은?",
    passage: [
      `The Arctic fox is an extraordinary mammal superbly adapted to frigid polar environments. `,
      `Its thick fur coat changes color seasonally: pristine white in winter for camouflage against snow, `,
      `and grayish-brown in summer to blend with rocky tundra terrain. `,
      `To conserve body warmth, the fox features compact rounded ears, a short muzzle, and furry foot pads that prevent slipping on ice. `,
      `Remarkably, their metabolic rate does not drop even when temperatures plunge to minus fifty degrees Celsius. `,
      `Although lemmings constitute their primary food supply, Arctic foxes also scavenge leftover seal meat abandoned by polar bears during harsh winter months.`,
    ].join(""),
    choices: [
      "① 털의 색깔이 겨울에는 흰색, 여름에는 회갈색으로 계절에 따라 변한다.",
      "② 열 보존을 위해 둥근 귀, 짧은 주둥이, 털로 덮인 발바닥을 지니고 있다.",
      "③ 기온이 영하 50도까지 떨어지면 물질대사율이 급격히 저하된다.",
      "④ 레밍(lemming)이 이들의 주된 먹이이다.",
      "⑤ 혹독한 겨울철에는 북극곰이 남긴 바다표범 고기를 먹기도 한다.",
    ],
    answer: 2,
    explanation: [
      `[정답 풀이] ③`,
      `본문 다섯 번째 문장에서 'Remarkably, their metabolic rate does not drop even when temperatures plunge to minus fifty degrees Celsius.'(주목할 만하게도, 기온이 영하 50도까지 곤두박질칠 때도 이들의 신진대사율은 떨어지지 않는다)라고 명시되어 있습니다.`,
      `따라서 ③번 '물질대사율이 급격히 저하된다'는 내용과 일치하지 않습니다.`,
    ].join("\n"),
    vocabulary: "frigid 몹시 추운, camouflage 위장, muzzle 주둥이, scavenge (시체/찌꺼기를) 찾아 먹다",
  };
}

/* ======================================================================
 * 10. 실용문/안내문 일치 (독해 C)
 * ====================================================================== */
function buildPracticalNoticeQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "Green Valley Youth Science Camp에 관한 다음 안내문의 내용과 일치하는 것은?",
    passage: [
      `★ 2026 Green Valley Youth Science Camp ★\n\n`,
      `Join us for an exciting 3-day exploration of robotics and renewable energy!\n\n`,
      `• Target: Middle school students aged 13-15\n`,
      `• Date: August 10 (Mon) - August 12 (Wed), 2026\n`,
      `• Venue: Green Valley Science Museum Auditorium\n`,
      `• Participation Fee: $80 per person (Includes lunch and robot kit)\n`,
      `• Registration:\n`,
      `  - Online registration opens on July 1 at www.greenvalleyscience.org\n`,
      `  - Limited to the first 40 applicants on a first-come, first-served basis\n\n`,
      `• Notice:\n`,
      `  - Participants must bring their own personal laptops.\n`,
      `  - Full refund is available up to 7 days prior to camp start.`,
    ].join(""),
    choices: [
      "① 고등학생을 대상으로 진행된다.",
      "② 참가비에는 로봇 키트 비용이 포함되어 있지 않다.",
      "③ 현장 접수로만 신청을 받는다.",
      "④ 개인 노트북을 참가자가 직접 지참해야 한다.",
      "⑤ 캠프 시작 전날까지 취소하면 전액 환불받을 수 있다.",
    ],
    answer: 3,
    explanation: [
      `[정답 풀이] ④`,
      `안내문의 Notice 항목 첫 번째 줄에 'Participants must bring their own personal laptops.'(참가자는 개인 노트북을 반드시 지참해야 한다)라고 안내되어 있으므로 ④번이 내용과 일치합니다.`,
      `[오답 분석]`,
      `① 중학생(Middle school students aged 13-15) 대상`,
      `② 참가비 $80에 점심과 로봇 키트가 포함되어 있음 (Includes lunch and robot kit)`,
      `③ 온라인 웹사이트로 신청 (Online registration opens...)`,
      `⑤ 캠프 시작 7일 전까지만 전액 환불 가능 (up to 7 days prior to camp start)`,
    ].join("\n"),
    vocabulary: "renewable energy 재생에너지, auditorium 강당, first-come first-served 선착순, refund 환불",
  };
}

/* ======================================================================
 * 11. 도표 정보 파악 (독해 C)
 * ====================================================================== */
function buildGraphInfoQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  return {
    id,
    area: s.area,
    level: s.level,
    categoryKey: s.categoryKey,
    categoryLabel: s.categoryLabel,
    subType: s.subType,
    grammarTargets: [],
    topic: s.topic,
    achievementStandard: std.code,
    achievementDesc: std.desc,
    instruction: "다음 도표의 내용과 일치하지 않는 것은?",
    boxContent:
      "[Global Clean Energy Investment by Sector (2020 vs. 2025)]\n• Solar Power: $140B (2020) → $280B (2025)\n• Wind Power: $110B (2020) → $180B (2025)\n• Electric Vehicles & Batteries: $70B (2020) → $210B (2025)\n• Green Hydrogen: $15B (2020) → $35B (2025)",
    passage: [
      `The graph above illustrates global investment in clean energy sectors in 2020 and 2025. `,
      `① Across all four surveyed categories, investments exhibited remarkable growth over the five-year period. `,
      `② Solar power captured the highest investment in both 2020 and 2025, exactly doubling from 140 billion dollars to 280 billion dollars. `,
      `③ In 2020, investment in wind power was higher than that in electric vehicles and batteries. `,
      `④ However, by 2025, electric vehicles and batteries surged to 210 billion dollars, tripling its 2020 figure and surpassing wind power. `,
      `⑤ Meanwhile, investment in green hydrogen remained under 30 billion dollars in 2025, representing the slowest growth rate among all sectors.`,
    ].join(""),
    choices: ["①", "②", "③", "④", "⑤"],
    answer: 4,
    explanation: [
      `[정답 풀이] ⑤`,
      `도표 데이터에서 그린 수소(Green Hydrogen) 분야는 2025년에 350억 달러($35B)로 300억 달러를 초과하였으며, 성장률 또한 2배 이상($15B → $35B, 약 133% 증가)으로 풍력 발전($110B → $180B, 약 63% 증가)보다 높았습니다. 따라서 'under 30 billion dollars'와 'slowest growth rate'라고 기술한 ⑤번이 도표와 일치하지 않습니다.`,
    ].join("\n"),
    vocabulary: "illustrate 보여주다, surge 급증하다, surpass 능가하다",
  };
}

/* ======================================================================
 * 12. 듣기 영역 (담화/대화의 대의, 세부 정보, 상호작용 및 응답)
 * ====================================================================== */
function buildListeningQuestion(id: string, s: GenerateSettings, std: AchievementInfo): BaseQuestion {
  const { subType } = s;

  if (subType === "목적 파악" || subType === "화자의 주장/의견") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "대화를 듣고, 남자가 여자에게 부탁한 일로 가장 적절한 것을 고르시오.",
      passage: [
        "M: Good morning, Ms. Baker. Do you have a moment to talk about tomorrow's campus career fair?",
        "W: Sure, Mr. Davis. Are the guest speakers all confirmed?",
        "M: Yes, all four lecturers are set. But our student volunteer who was assigned to welcome the speakers at the entrance called in sick today.",
        "W: Oh no, that's a crucial role. Who will guide them to the seminar rooms?",
        "M: That's why I came to see you. Could you please welcome the guest speakers at the main lobby tomorrow morning?",
        "W: Of course! I'll be there by 8:30 a.m. to escort them.",
        "M: Thank you so much, Ms. Baker. That really takes a load off my mind.",
      ].join("\n"),
      choices: [
        "① 세미나실 음향 장비를 점검해 줄 것",
        "② 진로의 날 안내 책자를 인쇄해 줄 것",
        "③ 내일 아침 로비에서 초청 강사를 맞이해 줄 것",
        "④ 특강 불참 학생 명단을 확인해 줄 것",
        "⑤ 자원봉사자들에게 감사 편지를 보낼 것",
      ],
      answer: 2,
      explanation: [
        `[정답 풀이] ③`,
        `남자는 초청 강사를 맞이하기로 한 학생 자원봉사자가 아파서 나오지 못하게 되자, 여자에게 "Could you please welcome the guest speakers at the main lobby tomorrow morning?"(내일 아침 본관 로비에서 초청 강사들을 맞아주실 수 있나요?)라고 부탁하고 있습니다.`,
        `여자가 "Of course! I'll be there by 8:30 a.m."라고 수락하므로, 남자가 부탁한 일은 ③ '내일 아침 로비에서 초청 강사를 맞이해 줄 것'입니다.`,
      ].join("\n"),
      vocabulary: "career fair 진로 박람회, assign 배정하다, escort 안내하다, take a load off 마음의 짐을 덜다",
    };
  } else if (subType === "일정/금액/숫자 계산") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "대화를 듣고, 남자가 지불할 금액을 고르시오.",
      passage: [
        "W: Welcome to Sunny Bakery! How can I help you today?",
        "M: Hi. I'd like to buy some chocolate croissants and apple pies.",
        "W: The croissants are $4 each, and the apple pies are $5 each.",
        "M: Great. I'll take three chocolate croissants and two apple pies, please.",
        "W: All right. Do you have our membership discount coupon?",
        "M: Yes, I have a coupon on my smartphone that offers 10% off the total price.",
        "W: Perfect. That coupon is applicable right now. How would you like to pay?",
        "M: I'll pay with credit card, please.",
      ].join("\n"),
      choices: [
        "① $18",
        "② $19.80",
        "③ $20",
        "④ $22",
        "⑤ $24.20",
      ],
      answer: 1,
      explanation: [
        `[정답 풀이] ② $19.80`,
        `1. 크루아상 3개: $4 × 3 = $12`,
        `2. 애플파이 2개: $5 × 2 = $10`,
        `3. 총합: $12 + $10 = $22`,
        `4. 멤버십 10% 할인 쿠폰 적용: $22의 10% = $2.20 할인`,
        `5. 남자가 지불할 최종 금액: $22 - $2.20 = $19.80`,
        `따라서 정답은 ②번입니다.`,
      ].join("\n"),
      vocabulary: "croissant 크루아상, applicable 적용 가능한, discount 할인",
    };
  } else if (subType === "대화자 관계 및 장소 추론") {
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "대화를 듣고, 두 사람의 관계를 가장 잘 나타낸 것을 고르시오.",
      passage: [
        "W: Hello, Mr. Collins. Thanks for making time for this interview today.",
        "M: My pleasure. I'm glad readers of your magazine are interested in my architectural work.",
        "W: Your latest sustainable library building in Seoul has gained immense global attention. What inspired the eco-friendly roof design?",
        "M: I wanted to harmonize natural sunlight with rainwater harvesting systems so the building could generate its own water and power.",
        "W: That's brilliant. Could I take a few photographs of your blueprint sketches to accompany my article?",
        "M: Sure, feel free. I'll lay them out on the drafting table.",
      ].join("\n"),
      choices: [
        "① 도서관 사서 - 이용자",
        "② 잡지 기자 - 건축가",
        "③ 사진작가 - 모델",
        "④ 시청 공무원 - 민원인",
        "⑤ 대학교수 - 대학원생",
      ],
      answer: 1,
      explanation: [
        `[정답 풀이] ②`,
        `여자는 "readers of your magazine"(잡지 독자들)과 "accompany my article"(기사에 싣기 위해) 등의 표현을 쓰고 있고, 남자는 "my architectural work"(나의 건축 작업)과 "blueprint sketches"(청사진 스케치)를 언급하고 있습니다. 따라서 두 사람의 관계는 ② '잡지 기자 - 건축가'입니다.`,
      ].join("\n"),
      vocabulary: "architectural 건축의, sustainable 지속가능한, blueprint 청사진, drafting table 제도대",
    };
  } else {
    // 마지막 말에 이어질 응답 (상호작용)
    return {
      id,
      area: s.area,
      level: s.level,
      categoryKey: s.categoryKey,
      categoryLabel: s.categoryLabel,
      subType: s.subType,
      grammarTargets: [],
      topic: s.topic,
      achievementStandard: std.code,
      achievementDesc: std.desc,
      instruction: "대화를 듣고, 남자의 마지막 말에 대한 여자의 응답으로 가장 적절한 것을 고르시오.",
      passage: [
        "M: Sarah, did you hear that our school astronomy club is organizing an overnight stargazing trip next Friday?",
        "W: Really? That sounds exciting! Where are you going?",
        "M: We rented observatory cabins on Mount Sobaek to view the meteor shower clearly.",
        "W: Wow, seeing shooting stars in the dark mountain sky must be breathtaking. Can non-club members join?",
        "M: Definitely! There are still two spots remaining. We need to submit the final roster by 5 p.m. today.",
        "W: __________________________________________________",
      ].join("\n"),
      choices: [
        "① Count me in! I'll complete my application right away.",
        "② The astronomy exam was postponed until next semester.",
        "③ I already returned the telescope to the science lab.",
        "④ You should have checked the weather forecast yesterday.",
        "⑤ I prefer watching science fiction movies on weekends.",
      ],
      answer: 0,
      explanation: [
        `[정답 풀이] ①`,
        `남자가 비동아리 회원도 참여할 수 있고 자리가 2자리 남아있으며 오늘 오후 5시까지 최종 명단을 제출해야 한다고 말했습니다. 별똥별을 보고 싶어 했던 여자의 자연스러운 응답으로는 ① "Count me in! I'll complete my application right away."(나도 끼워줘! 바로 신청서를 작성할게.)가 가장 적절합니다.`,
      ].join("\n"),
      vocabulary: "stargazing 별 관측, meteor shower 유성우, shooting star 별똥별, roster 명부",
    };
  }
}

