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
  elementary: [
    { label: "개인생활 관련", options: ["자기소개와 관심사", "하루 일과와 시간", "취미와 놀이", "운동과 스포츠", "옷과 쇼핑", "음식과 건강한 식습관", "건강과 위생", "생일과 소원"] },
    { label: "가정생활 관련", options: ["가족과 가족 소개", "우리 집과 방", "집안일과 역할", "가족 나들이와 여행", "가족 행사와 명절", "반려동물 돌보기"] },
    { label: "학교생활 관련", options: ["학교 시설과 위치", "교과목과 시간표", "학교 규칙과 약속", "친구 소개와 우정", "동아리와 방과 후 활동", "학교 행사와 체험학습", "장래 희망"] },
    { label: "사회생활 관련", options: ["우리 동네와 장소", "길 안내와 대중교통", "가게와 물건 사기", "전화와 메시지", "초대와 약속", "지역 행사와 축제", "다양한 직업"] },
    { label: "문화 관련", options: ["우리나라 명절과 전통", "세계의 인사말과 예절", "세계의 음식과 의복", "다른 나라의 학교생활", "여행과 관광지", "음악과 미술", "세계의 축제와 놀이"] },
    { label: "민주시민 관련", options: ["친절과 배려", "협동과 나눔", "공공장소 예절", "친구와의 갈등 해결", "봉사와 이웃 돕기", "차이 존중과 공평함"] },
    { label: "생태전환 관련", options: ["쓰레기 분리배출", "물과 전기 절약", "동식물과 서식지 보호", "음식물 쓰레기 줄이기", "자연 관찰과 생태 체험", "재사용과 친환경 생활"] },
    { label: "디지털·인공지능 관련", options: ["컴퓨터와 인터넷 사용", "온라인 예절", "개인정보와 비밀번호 보호", "디지털 기기로 함께 배우기", "생활 속 인공지능", "안전한 게임과 미디어 사용"] },
    { label: "일반교양 관련", options: ["날씨와 계절", "동물과 식물의 특징", "생활 안전과 교통안전", "재난 대비와 안전 수칙", "우주와 태양계", "바다와 지구", "간단한 과학 실험", "지도와 장소", "이야기와 상상력", "우리나라의 역사와 지리"] },
  ],
  middle: [
    { label: "개인생활 관련", options: ["청소년의 자아와 정체성", "감정과 스트레스 관리", "시간 관리와 생활 습관", "운동과 건강", "영양과 수면", "취미와 여가", "소비 습관과 용돈 관리", "목표 설정과 자기계발"] },
    { label: "가정생활 관련", options: ["가족 간 의사소통", "세대 차이와 이해", "가사 분담과 책임", "가족 문화와 생활 방식", "가정에서의 친환경 실천", "가족 여행과 추억"] },
    { label: "학교생활 관련", options: ["학교 규칙과 학생 자치", "효과적인 학습 방법", "친구 관계와 갈등", "동아리와 협동 프로젝트", "학교 행사와 안내문", "진로 탐색과 직업 체험", "진학과 미래 설계", "독서와 학교생활"] },
    { label: "사회생활 관련", options: ["지역 사회와 공공시설", "지역 축제와 행사", "직업과 직업 윤리", "대인 관계와 의사소통", "SNS와 온라인 관계", "교통수단과 이동", "편지·이메일과 공지", "소비자와 서비스"] },
    { label: "문화 관련", options: ["한국 문화 소개", "세계의 명절과 축제", "문화별 의식주와 생활 방식", "문화 차이와 의사소통", "다문화 교류와 협력", "세계의 역사와 인물", "문학과 이야기", "음악·미술·공연", "스포츠와 세계 문화", "여행과 문화유산"] },
    { label: "민주시민 관련", options: ["인권과 평등", "다양성 존중과 포용", "봉사와 사회 참여", "공정함과 책임감", "갈등 해결과 민주적 의사 결정", "미디어 리터러시와 가짜 정보", "책임 있는 소비와 생산", "빈곤과 기아 문제", "청소년 문제와 사회적 공감", "세계시민과 국제 협력"] },
    { label: "생태전환 관련", options: ["기후 변화와 생활", "생물 다양성과 멸종 위기", "생태계와 인간의 관계", "해양 오염과 플라스틱", "재활용과 자원 순환", "재생 에너지와 에너지 절약", "지속가능한 도시와 교통", "친환경 식생활과 소비", "환경 보호 프로젝트"] },
    { label: "디지털·인공지능 관련", options: ["인공지능과 일상생활", "디지털 정보 검색과 활용", "온라인 협업과 정보 공유", "개인정보와 사이버 보안", "디지털 시민성과 저작권", "추천 알고리즘과 미디어", "스마트폰 사용 습관", "로봇과 미래 기술", "데이터와 정보의 시각화"] },
    { label: "일반교양 관련", options: ["생활·교통·재난 안전", "동식물의 생존 전략", "날씨와 자연 현상", "과학 실험과 발견", "우주 탐사와 천문학", "해양과 지구 과학", "발명과 기술의 역사", "경제·금융과 합리적 선택", "지리와 세계 탐험", "역사와 문화유산", "평화와 통일", "독도와 우리나라 지리", "심리와 인간 행동", "예술과 창의적 사고", "언어와 의사소통"] },
  ],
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
