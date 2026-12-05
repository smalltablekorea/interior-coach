// 간편 견적 — 기존 견적 엔진(src/lib/estimate-engine.ts, 스몰테이블 견적 시스템 v5)을 그대로 쓴다.
// 주거 기준 데이터이므로 주거에만 범위를 제시하고, 상가는 현장 확인 후 안내한다.
import { CATS, calcCatTotal } from "@/lib/estimate-engine";

/** 공사범위 → 견적 엔진 공종 id */
const SCOPE_CATS: Record<string, string[]> = {
  kitchen: ["kitchen"],
  bathroom: ["bathroom", "tile", "plumbing"],
  "wall-floor": ["wallpaper", "flooring"],
  window: ["window"],
  lighting: ["electrical"],
  carpentry: ["carpentry", "door", "furniture"],
};

/** 범위의 하단·상단으로 쓰는 등급 (실속형 ~ 컴포트) */
const LOW_GRADE = "economy";
const HIGH_GRADE = "comfort";

export const ESTIMATE_MIN_PYEONG = 10;
export const ESTIMATE_MAX_PYEONG = 100;

export interface QuickEstimate {
  /** 만원 단위 */
  min: number;
  max: number;
  /** 포함된 공종 이름 */
  includes: string[];
}

export function quickEstimate(areaPyeong: number, scope: string[]): QuickEstimate | null {
  if (!Number.isFinite(areaPyeong)) return null;
  const area = Math.min(ESTIMATE_MAX_PYEONG, Math.max(ESTIMATE_MIN_PYEONG, Math.round(areaPyeong)));
  const full = scope.includes("full") || scope.includes("undecided") || scope.length === 0;
  const ids = full
    ? CATS.map((c) => c.id)
    : [...new Set(scope.flatMap((s) => SCOPE_CATS[s] ?? []))];
  const cats = CATS.filter((c) => ids.includes(c.id));
  if (cats.length === 0) return null;
  const sum = (grade: string) => cats.reduce((s, c) => s + calcCatTotal(c, area, grade), 0);
  const round = (won: number) => Math.round(won / 10000 / 10) * 10; // 10만원 단위
  return {
    min: round(sum(LOW_GRADE)),
    max: round(sum(HIGH_GRADE)),
    includes: cats.map((c) => c.name),
  };
}

export function formatManwon(m: number) {
  if (m >= 10000) {
    const eok = Math.floor(m / 10000);
    const rest = m % 10000;
    return rest ? `${eok}억 ${rest.toLocaleString()}만` : `${eok}억`;
  }
  return `${m.toLocaleString()}만`;
}
