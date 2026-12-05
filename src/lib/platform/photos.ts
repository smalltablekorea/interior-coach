// 갤러리 사진 데이터 접근 계층 — data/photos.json 이 단일 출처.
// 이미지 파일은 저장소·서버에 두지 않는다. 원본 호스트 URL을 그대로 쓰고(비율 유지 리사이즈만),
// 사진마다 작가·출처·라이선스를 함께 노출한다.
import raw from "../../../data/photos.json";
import { STYLES, SPACES } from "./taxonomy";

export interface PhotoVariant {
  /** 실제 가로 픽셀 */
  w: number;
  url: string;
}

export interface Photo {
  id: string;
  provider: "openverse" | "unsplash" | "pexels";
  host: string;
  sourceUrl: string;
  author: string;
  authorUrl: string;
  license: string;
  licenseUrl: string;
  title: string;
  width: number;
  height: number;
  style: string;
  space: string;
  variants: PhotoVariant[];
}

export const PHOTOS = raw as Photo[];

const byId = new Map(PHOTOS.map((p) => [p.id, p]));

export const getPhoto = (id: string) => byId.get(id);
export const photosByStyle = (style: string) => PHOTOS.filter((p) => p.style === style);
export const photosBySpace = (space: string) => PHOTOS.filter((p) => p.space === space);

export function filterPhotos(style?: string, space?: string) {
  return PHOTOS.filter((p) => (!style || p.style === style) && (!space || p.space === space));
}

/** 같은 스타일을 우선으로, 같은 공간을 섞어 관련 사진을 고른다. */
export function relatedPhotos(photo: Photo, n = 8) {
  const sameStyle = PHOTOS.filter((p) => p.id !== photo.id && p.style === photo.style);
  const sameSpace = PHOTOS.filter(
    (p) => p.id !== photo.id && p.space === photo.space && p.style !== photo.style,
  );
  return [...sameStyle, ...sameSpace].slice(0, n);
}

/** 스타일·공간이 고르게 섞이도록 결정적으로 섞은 피드(홈·갤러리 기본 정렬). */
export function mixedFeed(list: Photo[] = PHOTOS) {
  const groups = new Map<string, Photo[]>();
  for (const p of list) {
    const k = `${p.style}:${p.space}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(p);
  }
  // 칸 순서를 대각선으로 돌려 같은 스타일·공간이 연달아 나오지 않게 한다.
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

export function photoAlt(p: Pick<Photo, "style" | "space">) {
  const style = STYLES.find((s) => s.slug === p.style)?.name ?? "";
  const space = SPACES.find((s) => s.slug === p.space)?.name ?? "";
  return `${style} 스타일 ${space} 인테리어 사진`;
}

export function srcSet(p: Pick<Photo, "variants">) {
  return p.variants.map((v) => `${v.url} ${v.w}w`).join(", ");
}

/** 목표 가로폭 이상인 가장 작은 변형(없으면 가장 큰 것). */
export function pickVariant(p: Pick<Photo, "variants">, minWidth: number) {
  return p.variants.find((v) => v.w >= minWidth) ?? p.variants[p.variants.length - 1];
}

/** 무드보드·상담 폼 등 클라이언트로 넘기는 최소 정보. */
export interface PhotoLite {
  id: string;
  style: string;
  space: string;
  width: number;
  height: number;
  author: string;
  license: string;
  variants: PhotoVariant[];
}

export function toLite(p: Photo): PhotoLite {
  return {
    id: p.id,
    style: p.style,
    space: p.space,
    width: p.width,
    height: p.height,
    author: p.author,
    license: p.license,
    variants: p.variants,
  };
}

/** 한 장에 대한 표시용 크레딧 문구 (CC BY 는 표시 필수). */
export function creditText(p: Pick<Photo, "author" | "license">) {
  return `© ${p.author} · ${p.license}`;
}
