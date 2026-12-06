// 플랫폼(영감·스타일 탐색) 분류 체계 — 스타일 8종 × 공간 6종 × 지역 랜딩.

export interface StyleDef {
  slug: string;
  name: string;
  en: string;
  tagline: string;
  description: string;
  /** 스타일 테스트 결과·랜딩에 쓰는 핵심 요소 */
  keys: string[];
  /** 대표 컬러 팔레트 */
  palette: string[];
  /** 이 스타일로 시공할 때 견적에 영향을 주는 포인트 */
  costNote: string;
}

export const STYLES: StyleDef[] = [
  {
    slug: "modern",
    name: "모던",
    en: "Modern",
    tagline: "군더더기 없는 선, 차분한 무채색",
    description:
      "직선 위주의 구성과 무채색 팔레트로 공간을 정돈하는 스타일입니다. 수납을 벽면 안으로 숨기고 간접조명으로 깊이를 만들어, 같은 평형도 넓어 보이게 합니다.",
    keys: ["히든 수납·무몰딩", "간접조명", "그레이·화이트 톤", "대형 타일·포세린"],
    palette: ["#F4F4F2", "#C9CBCC", "#6B6F73", "#1F2327"],
    costNote: "무몰딩·히든도어 같은 디테일은 목공 정밀도가 필요해 목공 비중이 커집니다.",
  },
  {
    slug: "minimal",
    name: "미니멀",
    en: "Minimal",
    tagline: "덜어낼수록 선명해지는 공간",
    description:
      "가구와 장식을 최소로 두고 여백 자체를 디자인 요소로 쓰는 스타일입니다. 마감재 종류를 줄이고 톤을 통일해 시각적 소음을 없애는 것이 핵심입니다.",
    keys: ["여백", "단일 톤 마감", "붙박이 수납", "손잡이 없는 도어"],
    palette: ["#FAFAF8", "#EAE8E3", "#BDB9B1", "#3A3A38"],
    costNote: "마감재 가짓수는 적지만 면이 넓게 드러나 도장·바닥 평활도 작업에 비용이 들어갑니다.",
  },
  {
    slug: "japandi",
    name: "내추럴·재팬디",
    en: "Natural / Japandi",
    tagline: "원목의 온기와 낮은 시선",
    description:
      "일본의 절제미와 북유럽의 실용성을 합친 스타일입니다. 밝은 원목, 린넨, 라탄 같은 자연 소재와 낮은 가구로 편안하고 따뜻한 분위기를 만듭니다.",
    keys: ["오크·애쉬 원목", "린넨·라탄", "낮은 가구", "웜 화이트 벽"],
    palette: ["#F3EEE6", "#D9C7AE", "#A98B6B", "#4B4038"],
    costNote: "원목마루·무늬목 가구 선택 폭이 넓어 자재 등급에 따라 견적 차이가 큽니다.",
  },
  {
    slug: "nordic",
    name: "북유럽",
    en: "Scandinavian",
    tagline: "밝은 빛, 실용적인 가구",
    description:
      "화이트 바탕에 밝은 우드와 패브릭을 더해 채광을 극대화하는 스타일입니다. 장식보다 쓰임새가 분명한 가구를 두고, 포인트 컬러를 소품으로 얹습니다.",
    keys: ["화이트 베이스", "밝은 우드 바닥", "패브릭 소파", "펜던트 조명"],
    palette: ["#FFFFFF", "#E8ECEF", "#C8B79E", "#5E7C8A"],
    costNote: "구조 변경 없이 마감·조명 위주로 완성할 수 있어 예산 조절이 쉬운 편입니다.",
  },
  {
    slug: "midcentury",
    name: "미드센추리",
    en: "Mid-century Modern",
    tagline: "월넛, 곡선, 그리고 컬러 한 점",
    description:
      "1950~60년대 디자인 가구에서 출발한 스타일입니다. 짙은 월넛 우드와 유기적인 곡선, 머스터드·테라코타 같은 포인트 컬러가 특징입니다.",
    keys: ["월넛 우드", "빈티지 디자인 가구", "포인트 컬러", "글로브 조명"],
    palette: ["#EFE6D8", "#C98B3B", "#7A4B2A", "#2F4B46"],
    costNote: "시공보다 가구·조명 선택이 분위기를 좌우해, 시공 범위를 줄이고 가구 예산을 따로 잡는 경우가 많습니다.",
  },
  {
    slug: "classic",
    name: "클래식·프렌치",
    en: "Classic / French",
    tagline: "몰딩과 웨인스코팅의 우아함",
    description:
      "벽면 몰딩, 웨인스코팅, 헤링본 바닥으로 유럽 아파트의 분위기를 재현하는 스타일입니다. 크림·그레이지 톤에 골드나 브라스 포인트를 더합니다.",
    keys: ["웨인스코팅·몰딩", "헤링본 바닥", "크림 톤", "브라스 하드웨어"],
    palette: ["#F5F0E8", "#DDD2C0", "#B79A6B", "#3D3A36"],
    costNote: "몰딩·웨인스코팅은 목공과 도장 공수가 많아 같은 평형에서도 견적이 올라가는 편입니다.",
  },
  {
    slug: "industrial",
    name: "인더스트리얼",
    en: "Industrial",
    tagline: "노출 콘크리트와 블랙 메탈",
    description:
      "노출 천장, 콘크리트, 벽돌, 블랙 철제 프레임처럼 구조와 소재를 그대로 드러내는 스타일입니다. 카페·사무실은 물론 주거에도 포인트로 많이 씁니다.",
    keys: ["노출 천장", "콘크리트·벽돌", "블랙 철제", "레일 조명"],
    palette: ["#D8D5D0", "#8C8A86", "#7A3E2B", "#1C1C1C"],
    costNote: "천장을 노출하면 설비·전기 배관 정리가 필요해 설비·전기 공사 비중이 늘어납니다.",
  },
  {
    slug: "hotel",
    name: "호텔식",
    en: "Hotel Style",
    tagline: "집에서 누리는 호텔 라운지",
    description:
      "대리석·우드 패널·간접조명으로 호텔 객실 같은 분위기를 만드는 스타일입니다. 침실 헤드월, 건식 세면대, 조도 조절 조명이 대표 요소입니다.",
    keys: ["대리석·세라믹 대판", "우드 월 패널", "간접·무드 조명", "건식 세면대"],
    palette: ["#EDE7DE", "#BFAE98", "#6A5C4D", "#22201E"],
    costNote: "대판 타일·조명 회로·욕실 설비 등급이 높아 욕실과 전기 공사 예산을 넉넉히 잡아야 합니다.",
  },
];

export interface SpaceDef {
  slug: string;
  name: string;
  description: string;
}

export const SPACES: SpaceDef[] = [
  { slug: "living", name: "거실", description: "가족이 가장 오래 머무는 공간. 수납과 조명 계획이 분위기를 결정합니다." },
  { slug: "kitchen", name: "주방", description: "동선과 수납, 상판 소재가 핵심입니다. 구조에 따라 대면형·아일랜드도 가능합니다." },
  { slug: "bathroom", name: "욕실", description: "방수와 설비가 기본. 타일 크기와 조명만 바꿔도 인상이 달라집니다." },
  { slug: "bedroom", name: "침실", description: "휴식에 맞춘 조도와 톤. 헤드월과 붙박이장 구성이 중요합니다." },
  { slug: "entry", name: "현관", description: "집의 첫인상. 중문, 신발장, 바닥 타일이 포인트입니다." },
  { slug: "commercial", name: "상업공간", description: "카페·매장·사무실. 브랜드 콘셉트와 동선, 설비 조건을 함께 봅니다." },
];

export const styleBySlug = (slug: string) => STYLES.find((s) => s.slug === slug);
export const spaceBySlug = (slug: string) => SPACES.find((s) => s.slug === slug);

// ─── 지역 ───

export const SIDO = [
  "서울", "경기", "인천", "부산", "대구", "광주", "대전", "울산", "세종",
  "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주",
] as const;

/** 시/구 선택지를 제공하는 시도. 그 외 시도는 직접 입력. */
export const GU_BY_SIDO: Record<string, string[]> = {
  서울: [
    "강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구", "노원구",
    "도봉구", "동대문구", "동작구", "마포구", "서대문구", "서초구", "성동구", "성북구", "송파구",
    "양천구", "영등포구", "용산구", "은평구", "종로구", "중구", "중랑구",
  ],
  경기: [
    "가평군", "고양시", "과천시", "광명시", "광주시", "구리시", "군포시", "김포시", "남양주시",
    "동두천시", "부천시", "성남시", "수원시", "시흥시", "안산시", "안성시", "안양시", "양주시",
    "양평군", "여주시", "연천군", "오산시", "용인시", "의왕시", "의정부시", "이천시", "파주시",
    "평택시", "포천시", "하남시", "화성시",
  ],
  인천: ["강화군", "계양구", "남동구", "동구", "미추홀구", "부평구", "서구", "연수구", "옹진군", "중구"],
};

export interface AreaDef {
  slug: string;
  sido: string;
  gu: string;
  /** 랜딩에 쓰는 표시 이름 */
  name: string;
}

const SEOUL_ROMAN: Record<string, string> = {
  강남구: "gangnam", 강동구: "gangdong", 강북구: "gangbuk", 강서구: "gangseo", 관악구: "gwanak",
  광진구: "gwangjin", 구로구: "guro", 금천구: "geumcheon", 노원구: "nowon", 도봉구: "dobong",
  동대문구: "dongdaemun", 동작구: "dongjak", 마포구: "mapo", 서대문구: "seodaemun", 서초구: "seocho",
  성동구: "seongdong", 성북구: "seongbuk", 송파구: "songpa", 양천구: "yangcheon", 영등포구: "yeongdeungpo",
  용산구: "yongsan", 은평구: "eunpyeong", 종로구: "jongno", 중구: "jung", 중랑구: "jungnang",
};

const GYEONGGI_AREAS: [string, string][] = [
  ["성남시", "seongnam"], ["용인시", "yongin"], ["수원시", "suwon"], ["고양시", "goyang"],
  ["하남시", "hanam"], ["과천시", "gwacheon"], ["안양시", "anyang"], ["부천시", "bucheon"],
  ["광명시", "gwangmyeong"], ["남양주시", "namyangju"], ["구리시", "guri"], ["화성시", "hwaseong"],
  ["김포시", "gimpo"], ["의왕시", "uiwang"], ["군포시", "gunpo"],
];

const INCHEON_AREAS: [string, string][] = [
  ["연수구", "yeonsu"], ["서구", "seo"], ["남동구", "namdong"], ["부평구", "bupyeong"],
];

export const AREAS: AreaDef[] = [
  ...Object.entries(SEOUL_ROMAN).map(([gu, roman]) => ({
    slug: `seoul-${roman}`, sido: "서울", gu, name: `서울 ${gu}`,
  })),
  ...GYEONGGI_AREAS.map(([gu, roman]) => ({ slug: `gyeonggi-${roman}`, sido: "경기", gu, name: `경기 ${gu}` })),
  ...INCHEON_AREAS.map(([gu, roman]) => ({ slug: `incheon-${roman}`, sido: "인천", gu, name: `인천 ${gu}` })),
];

export const areaBySlug = (slug: string) => AREAS.find((a) => a.slug === slug);

// ─── 상담 폼 선택지 ───

export const PROPERTY_TYPES = [
  { value: "residential", label: "주거" },
  { value: "commercial", label: "상가" },
] as const;

export const SCOPE_OPTIONS = [
  { value: "full", label: "전체 리모델링" },
  { value: "kitchen", label: "주방" },
  { value: "bathroom", label: "욕실" },
  { value: "wall-floor", label: "도배·바닥" },
  { value: "window", label: "창호(샷시)" },
  { value: "lighting", label: "조명·전기" },
  { value: "carpentry", label: "목공·가구" },
  { value: "undecided", label: "아직 모르겠어요" },
] as const;

export const BUDGET_OPTIONS = [
  { value: "under-2000", label: "2천만 원 미만" },
  { value: "2000-4000", label: "2천만~4천만 원" },
  { value: "4000-7000", label: "4천만~7천만 원" },
  { value: "7000-10000", label: "7천만~1억 원" },
  { value: "over-10000", label: "1억 원 이상" },
  { value: "undecided", label: "상담 후 결정" },
] as const;

export const TIMING_OPTIONS = [
  { value: "within-1m", label: "1개월 이내" },
  { value: "1-3m", label: "1~3개월" },
  { value: "3-6m", label: "3~6개월" },
  { value: "over-6m", label: "6개월 이후" },
  { value: "undecided", label: "미정" },
] as const;

export const ENTRY_POINTS = [
  "photo", "moodboard", "style-test", "quick-estimate", "style", "space", "area", "home", "direct",
] as const;

export const ENTRY_LABEL: Record<string, string> = {
  photo: "사진 상세",
  moodboard: "무드보드",
  "style-test": "스타일 테스트",
  "quick-estimate": "간편 견적",
  style: "스타일 랜딩",
  space: "공간 랜딩",
  area: "지역 랜딩",
  home: "홈",
  direct: "직접",
};

const label = (list: readonly { value: string; label: string }[], v?: string | null) =>
  list.find((o) => o.value === v)?.label ?? v ?? "";

export const propertyLabel = (v?: string | null) => label(PROPERTY_TYPES, v);
export const budgetLabel = (v?: string | null) => label(BUDGET_OPTIONS, v);
export const timingLabel = (v?: string | null) => label(TIMING_OPTIONS, v);
export const scopeLabel = (v: string) => label(SCOPE_OPTIONS, v);
