// 플랫폼(소비자용 영감·스타일 탐색) 공개 경로 — 미들웨어·배너·사이트맵이 함께 쓰는 단일 출처.
export const PLATFORM_HOME = "/ideas";

export const PLATFORM_PREFIXES = [
  "/ideas",
  "/gallery",
  "/photo",
  "/style",
  "/space",
  "/area",
  "/moodboard",
  "/style-test",
  "/quick-estimate",
  "/consult",
  "/privacy",
  "/credits",
  "/lead-admin",
] as const;

/** locale prefix(/en)를 뗀 경로가 플랫폼 화면인지 */
export function isPlatformPath(pathname: string) {
  const p = pathname.replace(/^\/(en|ko)(?=\/|$)/, "") || "/";
  return PLATFORM_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix + "/"));
}
