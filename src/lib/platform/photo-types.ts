// 사진 타입과 순수 함수 — 클라이언트 컴포넌트에서도 가져다 쓸 수 있게 DB 의존이 없다.
import { STYLES, SPACES } from "./taxonomy";

export interface PhotoVariant {
  /** 실제 가로 픽셀 */
  w: number;
  url: string;
}

/** 갤러리에 나오는 사진 한 장. 대표가 직접 올린 사진만 들어온다. */
export interface Photo {
  id: string;
  /** upload: 관리자 화면에서 올림(DB + Blob) / inbox: photos/inbox 스크립트로 등록(저장소 파일) */
  origin: "upload" | "inbox";
  style: string;
  space: string;
  title: string | null;
  /** 출처 링크 (예: Behance 프로젝트 주소) */
  sourceUrl: string | null;
  /** 작가·저작권자 이름 */
  author: string | null;
  /**
   * 사진 아래에 그대로 보여 줄 표기. 값이 있으면 "© 작가" 대신 이 문구가 나온다.
   * 예: "참고 이미지"(시공 사례가 아닌 스타일 참고 사진), "스몰테이블 시공"(직접 시공한 것이 확인된 사진)
   */
  creditLabel?: string | null;
  /** 사용 허락을 받았다고 표시한 사진인지 */
  permissionConfirmed: boolean;
  width: number;
  height: number;
  variants: PhotoVariant[];
}

/** 클라이언트로 넘기는 최소 정보 */
export type PhotoLite = Pick<
  Photo,
  "id" | "style" | "space" | "width" | "height" | "author" | "creditLabel" | "variants"
>;

export function toLite(p: Photo): PhotoLite {
  return {
    id: p.id,
    style: p.style,
    space: p.space,
    width: p.width,
    height: p.height,
    author: p.author,
    creditLabel: p.creditLabel ?? null,
    variants: p.variants,
  };
}

/** 사진 아래 표기 한 줄. creditLabel 이 있으면 그 문구, 없으면 "© 작가", 둘 다 없으면 null. */
export function photoCredit(p: Pick<Photo, "author" | "creditLabel">): string | null {
  if (p.creditLabel) return p.creditLabel;
  return p.author ? `© ${p.author}` : null;
}

export function photoAlt(p: Pick<Photo, "style" | "space">) {
  const style = STYLES.find((s) => s.slug === p.style)?.name ?? "";
  const space = SPACES.find((s) => s.slug === p.space)?.name ?? "";
  return `${style} 스타일 ${space} 인테리어 사진`;
}

export function filterPhotos(list: Photo[], style?: string, space?: string) {
  return list.filter((p) => (!style || p.style === style) && (!space || p.space === space));
}

/** 같은 스타일을 우선으로, 같은 공간을 섞어 관련 사진을 고른다. */
export function relatedPhotos(list: Photo[], photo: Photo, n = 8) {
  const sameStyle = list.filter((p) => p.id !== photo.id && p.style === photo.style);
  const sameSpace = list.filter((p) => p.id !== photo.id && p.space === photo.space && p.style !== photo.style);
  return [...sameStyle, ...sameSpace].slice(0, n);
}

/** 스타일·공간이 고르게 섞이도록 결정적으로 섞은 피드(홈·갤러리 기본 정렬). */
export function mixedFeed(list: Photo[]) {
  const groups = new Map<string, Photo[]>();
  for (const p of list) {
    const k = `${p.style}:${p.space}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  const keys = [...groups.keys()].sort((a, b) => hash(a) - hash(b));
  const out: Photo[] = [];
  let added = true;
  for (let round = 0; added; round++) {
    added = false;
    for (const k of keys) {
      const item = groups.get(k)![round];
      if (item) {
        out.push(item);
        added = true;
      }
    }
  }
  return out;
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 출처 링크에서 사람이 읽을 사이트 이름을 뽑는다. */
export function sourceLabel(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.endsWith("behance.net")) return "Behance";
    return host;
  } catch {
    return "출처";
  }
}

/** http(s) 주소만 링크로 쓴다. */
export function safeHttpUrl(v: string | null | undefined) {
  if (!v) return null;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}
