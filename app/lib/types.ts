export type Area = "reading" | "listening";
export type Level = "elementary" | "middle" | "high";

/* ================================================================
 * 2022 개정 영어과 교육과정 기반 문항 분류 체계
 * 교육부 고시 제2022-33호 [별책 14]
 * 대분류(Area) > 중분류(Category) > 소분류(SubType)
 * ================================================================ */

export interface CategoryDef {
  /** 분류 키 (A, B, C, D) */
  key: string;
  /** 분류명 */
  label: string;
  /** 소분류 목록 (어법 및 문법은 빈 배열 → GRAMMAR_TARGETS 체크박스로 대체) */
  subTypes: string[];
}

/**
 * 대분류별 중분류 · 소분류 계층 구조
 */
export const CATEGORIES: Record<Area, CategoryDef[]> = {
  reading: [
    {
      key: "A",
      label: "대의 파악",
      subTypes: [
        "글의 주제",
        "글의 제목",
        "글의 요지",
        "필자의 주장",
        "함축 의미 추론",
      ],
    },
    {
      key: "B",
      label: "논리적 흐름",
      subTypes: [
        "빈칸 추론",
        "글의 순서 배열(A-B-C)",
        "문장 삽입",
        "무관한 문장 찾기",
        "요약문 완성",
      ],
    },
    {
      key: "C",
      label: "세부 내용 파악",
      subTypes: [
        "내용 일치/불일치",
        "실용문/안내문 일치",
        "도표 정보 파악",
        "문맥상 어휘 적절성",
      ],
    },
    {
      key: "D",
      label: "어법 및 문법",
      subTypes: [], // → GRAMMAR_TARGETS 로 대체
    },
    {
      key: "E",
      label: "서술형",
      subTypes: [
        "요약문 빈칸 완성(서술형)",
        "주제문/요지 영작",
        "주어진 단어 배열 영작",
        "어법상 틀린 부분 고쳐 쓰기",
        "본문 내용 기반 영어로 답하기",
        "지칭 대상/의미 우리말로 쓰기",
      ],
    },
  ],
  listening: [
    {
      key: "A",
      label: "담화/대화의 대의",
      subTypes: [
        "목적 파악",
        "화자의 주장/의견",
        "대화자 관계 및 장소 추론",
      ],
    },
    {
      key: "B",
      label: "세부 정보 파악",
      subTypes: [
        "그림/상황 일치",
        "일정/금액/숫자 계산",
        "내용 불일치",
      ],
    },
    {
      key: "C",
      label: "상호작용 및 응답",
      subTypes: [
        "마지막 말에 이어질 응답",
        "상황에 맞는 표현",
      ],
    },
  ],
};

/**
 * 어법 및 문법(독해 D) 선택 시 출제 타깃으로 체크할 수 있는 세부 문법 항목
 */
export const GRAMMAR_TARGETS = [
  "시제/일치",
  "관계사(관계대명사/부사)",
  "수동태",
  "준동사(to부정사/동명사/분사구문)",
  "가정법",
  "조동사/접속사",
  "대명사/지시어",
  "형용사/부사/수식 관계",
  "병렬/도치/생략/강조",
  "비교/보어/문장 구조",
] as const;

export type GrammarTarget = (typeof GRAMMAR_TARGETS)[number];

/** 어법 및 문법 카테고리인지 판별 */
export function isGrammarCategory(area: Area, categoryKey: string): boolean {
  return area === "reading" && categoryKey === "D";
}

/** 서술형 카테고리인지 판별 */
export function isConstructedCategory(area: Area, categoryKey: string): boolean {
  return area === "reading" && categoryKey === "E";
}

/** 안전하게 카테고리를 찾는 헬퍼 */
export function findCategory(area: Area, key: string): CategoryDef {
  return CATEGORIES[area].find((c) => c.key === key) ?? CATEGORIES[area][0];
}

/* ================================================================
 * 학교급(난이도) — 어휘 수준
 * ================================================================ */

export const AREA_LABELS: Record<Area, string> = {
  reading: "독해",
  listening: "듣기",
};

export const LEVEL_OPTIONS: { value: Level; label: string; desc: string }[] = [
  { value: "elementary", label: "초등", desc: "권장 목록 800개" },
  { value: "middle", label: "중등", desc: "1,500단어" },
  { value: "high", label: "고등", desc: "과목별 상이" },
];

export const LEVEL_LABELS: Record<Level, string> = {
  elementary: "초등 (권장 목록 800개)",
  middle: "중등 (1,500단어)",
  high: "고등 (과목별 상이)",
};

/* ================================================================
 * 문항 난이도 (상 / 중 / 하) — 같은 학교급 안에서의 상대적 난이도
 * ================================================================ */

export type Difficulty = "high" | "mid" | "low";

export const DIFFICULTY_OPTIONS: { value: Difficulty; label: string; desc: string }[] = [
  { value: "high", label: "상", desc: "변별·고난도" },
  { value: "mid", label: "중", desc: "표준" },
  { value: "low", label: "하", desc: "기본·쉬움" },
];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  high: "상",
  mid: "중",
  low: "하",
};

/* ================================================================
 * 2022 개정 교육과정 — 학교급별 주제/소재
 * ================================================================ */

// [별표 1] 소재(인쇄 p.236–237)의 9개 범주를 학교급별 출제 예시로 재구성.
// 세부 주제는 공식 학교급별 제한 목록이 아니라 자체 출제용 예시이다.
export interface TopicGroup { label: string; options: string[] }
export const TOPIC_GROUPS_BY_LEVEL: Record<Level, TopicGroup[]> = {
  elementary: [{ label: "초등학교 대표 소재", options: ["가족과 친구", "학교생활", "일상생활", "취미와 운동", "음식과 건강", "동물과 자연", "계절과 날씨", "여행과 문화", "꿈과 장래 희망"] }],
  middle: [{ label: "중학교 대표 소재", options: ["일상생활과 인간관계", "학교생활과 진로", "여가와 문화생활", "건강과 안전", "자연과 환경", "과학과 기술", "사회와 문화", "인물과 역사", "심리와 가치관"] }],
  high: [{ label: "고등학교 주제", options: ["인문/철학", "사회/경제", "뇌과학/인지", "인공지능/미래기술", "예술/미디어"] }],
};

export const TOPIC_OPTIONS_BY_LEVEL: Record<Level, string[]> = {
  elementary: TOPIC_GROUPS_BY_LEVEL.elementary.flatMap((g) => g.options),
  middle: TOPIC_GROUPS_BY_LEVEL.middle.flatMap((g) => g.options),
  high: TOPIC_GROUPS_BY_LEVEL.high.flatMap((g) => g.options),
};

/* ================================================================
 * 출제 설정 및 문항 인터페이스
 * ================================================================ */

export interface GenerateSettings {
  area: Area;
  level: Level;
  difficulty: Difficulty;
  categoryKey: string;
  categoryLabel: string;
  subType: string;
  grammarTargets: string[];
  topic: string;
}

export interface TransformSettings {
  previousVariants?: {instruction:string; passage:string; choices:string[]; modelAnswer?:string}[];
  sourceText: string;
  area: Area;
  difficulty?: Difficulty;
  categoryKey: string;
  categoryLabel: string;
  subType: string;
  grammarTargets: string[];
  /** (내부용) 원 문항 학교급 유지 — 변형 탭 UI에는 노출하지 않음 */
  level?: Level;
  /** (내부용) 지문 문장을 그대로 유지하고 유형 표시만 추가 — 3종 세트 생성용 */
  keepPassage?: boolean;
}

/** 어휘 수준 점검: AI 뜻·주석 추천 결과 */
export interface VocabGloss {
  word: string;
  meaning: string;
  annotation: string;
}

export interface Question {
  id: string;
  area: Area;
  level: Level;
  /** 중분류 키 (A, B, C, D) */
  categoryKey: string;
  /** 중분류명 (e.g. "대의 파악", "논리적 흐름", "어법 및 문법") */
  categoryLabel: string;
  /** 소분류명 (e.g. "빈칸 추론", "글의 순서 배열") */
  subType: string;
  /** 문법 타깃 (어법 문항일 때 선택된 항목들) */
  grammarTargets: string[];
  /** 주제/소재 */
  topic: string;
  /** 2022 개정 교육과정 국가 성취기준 코드 (예: [9영02-02]) */
  achievementStandard: string;
  /** 성취기준 설명 */
  achievementDesc: string;
  /** 문항 발문 */
  instruction: string;
  /** 박스 제시문 (순서배열의 '주어진 글', 문장삽입의 '주어진 문장', 요약문의 '요약 박스' 등) */
  boxContent?: string;
  /** 독해: 지문 / 듣기: 대본 (화자 표기 "M:", "W:" 사용) */
  passage: string;
  /** ①~⑤ 선지 */
  choices: string[];
  /** 정답 인덱스 (0~4) */
  answer: number;
  /** 상세 해설 */
  explanation: string;
  /** 완성 지문 한국어 해석 (기존 저장 문항은 없을 수 있음) */
  translation?: string;
  choiceAnalysis?: string[];
  answerEvidence?: string;
  intent?: string;
  reviewStatus?: "draft" | "reviewing" | "approved";
  /** 어휘 정리 */
  vocabulary?: string;
  /** 난이도 (상/중/하) */
  difficulty: Difficulty;
  /** 문항 형식: 선택형(5지선다) / 서술형 */
  format: "mcq" | "constructed";
  /** 서술형: 모범 답안 */
  modelAnswer?: string;
  /** 서술형: 채점 기준 (부분 점수 포함) */
  scoringCriteria?: string;
  /** 생성 방식: AI 신규 출제 / 내장 템플릿 */
  source: "ai" | "template";
}

export const CHOICE_MARKS = ["①", "②", "③", "④", "⑤"];
