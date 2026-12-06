import type { PhotoVariant } from "@/lib/platform/photo-types";

interface Props {
  photo: { width: number; height: number; variants: PhotoVariant[] };
  alt: string;
  /** CSS sizes — 화면에서 차지하는 폭 */
  sizes: string;
  priority?: boolean;
  className?: string;
}

/**
 * 원본 호스트의 이미지를 그대로 쓴다(재호스팅·크롭 없음, 비율 유지 리사이즈본만 srcset 으로 선택).
 * width/height 를 박아 레이아웃 이동(CLS)을 막는다.
 */
export default function PhotoImage({ photo, alt, sizes, priority, className }: Props) {
  const v = photo.variants;
  const fallback = v.find((x) => x.w >= 640) ?? v[v.length - 1];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fallback.url}
      srcSet={v.map((x) => `${x.url} ${x.w}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      width={photo.width}
      height={photo.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      style={{ aspectRatio: `${photo.width} / ${photo.height}`, width: "100%", height: "auto", display: "block" }}
    />
  );
}
