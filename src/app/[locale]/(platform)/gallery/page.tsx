import { Link } from "@/i18n/navigation";
import GalleryGrid from "@/components/platform/GalleryGrid";
import EmptyPhotos from "@/components/platform/EmptyPhotos";
import { filterPhotos, getPhotos, mixedFeed, toLite } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";
import { SPACES, STYLES, spaceBySlug, styleBySlug } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "인테리어 갤러리 — 스타일·공간별 사진",
  description:
    "모던, 미니멀, 재팬디, 북유럽, 미드센추리, 클래식, 인더스트리얼, 호텔식. 거실·주방·욕실·침실·현관·상업공간별 인테리어 사진을 한곳에서 둘러보세요.",
  path: "/gallery",
});

function href(style?: string, space?: string) {
  const q = new URLSearchParams();
  if (style) q.set("style", style);
  if (space) q.set("space", space);
  const s = q.toString();
  return s ? `/gallery?${s}` : "/gallery";
}

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ style?: string; space?: string }>;
}) {
  const sp = await searchParams;
  const style = styleBySlug(sp.style ?? "")?.slug;
  const space = spaceBySlug(sp.space ?? "")?.slug;
  const all = await getPhotos();
  const photos = mixedFeed(filterPhotos(all, style, space)).map(toLite);
  const heading =
    [styleBySlug(style ?? "")?.name, spaceBySlug(space ?? "")?.name].filter(Boolean).join(" · ") || "전체 사진";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">인테리어 갤러리</h1>
      <p className="mt-2 text-sm text-[var(--p-muted)]">
        하트를 눌러 무드보드에 저장하면, 저장한 사진으로 바로 견적 상담을 신청할 수 있습니다.
      </p>

      <nav aria-label="스타일 필터" className="p-scroll-x -mx-4 mt-5">
        <div className="flex gap-2 px-4 pb-1">
          <Link href={href(undefined, space)} className="p-chip" aria-current={!style ? "true" : undefined}>
            전체 스타일
          </Link>
          {STYLES.map((s) => (
            <Link
              key={s.slug}
              href={href(s.slug, space)}
              className="p-chip"
              aria-current={style === s.slug ? "true" : undefined}
            >
              {s.name}
            </Link>
          ))}
        </div>
      </nav>
      <nav aria-label="공간 필터" className="p-scroll-x -mx-4 mt-2">
        <div className="flex gap-2 px-4 pb-1">
          <Link href={href(style, undefined)} className="p-chip" aria-current={!space ? "true" : undefined}>
            전체 공간
          </Link>
          {SPACES.map((s) => (
            <Link
              key={s.slug}
              href={href(style, s.slug)}
              className="p-chip"
              aria-current={space === s.slug ? "true" : undefined}
            >
              {s.name}
            </Link>
          ))}
        </div>
      </nav>

      <h2 className="mb-4 mt-6 text-base font-bold">
        {heading} <span className="font-en font-medium text-[var(--p-muted)]">{photos.length}</span>
      </h2>
      {photos.length > 0 ? (
        <GalleryGrid key={`${style}-${space}`} photos={photos} initial={16} />
      ) : (
        <EmptyPhotos
          title={all.length > 0 ? "이 조합의 사진은 준비 중입니다" : undefined}
          body={all.length > 0 ? "다른 스타일이나 공간을 선택해 보시거나, 원하는 분위기를 말씀해 주시면 상담으로 안내해 드립니다." : undefined}
        />
      )}
    </div>
  );
}
