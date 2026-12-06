import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import CtaBanner from "@/components/platform/CtaBanner";
import GalleryGrid from "@/components/platform/GalleryGrid";
import JsonLd from "@/components/platform/JsonLd";
import EmptyPhotos from "@/components/platform/EmptyPhotos";
import { filterPhotos, getPhotos, mixedFeed, toLite } from "@/lib/platform/photos";
import { breadcrumbJsonLd, platformMetadata } from "@/lib/platform/seo";
import { SPACES, STYLES, spaceBySlug } from "@/lib/platform/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const space = spaceBySlug(slug);
  if (!space) return {};
  return platformMetadata({
    title: `${space.name} 인테리어 — 스타일별 사진 모음`,
    description: `${space.name} 인테리어 사진을 모던·미니멀·재팬디 등 스타일별로 모았습니다. ${space.description}`,
    path: `/space/${space.slug}`,
    ogTitle: `${space.name} 인테리어`,
    ogSub: "스타일별 사진 모음 · 무료 견적 상담",
  });
}

export default async function SpacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const space = spaceBySlug(slug);
  if (!space) notFound();
  const all = filterPhotos(await getPhotos(), undefined, space.slug);
  const photos = mixedFeed(all).map(toLite);
  const styles = STYLES.filter((s) => all.some((p) => p.style === s.slug));
  const isCommercial = space.slug === "commercial";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "갤러리", path: "/gallery" },
          { name: `${space.name} 인테리어`, path: `/space/${space.slug}` },
        ])}
      />
      <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{space.name} 인테리어</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--p-body)]">{space.description}</p>

      {styles.length > 0 && (
      <nav aria-label="스타일별로 보기" className="p-scroll-x -mx-4 mt-6">
        <div className="flex gap-2 px-4 pb-1">
          {styles.map((s) => (
            <Link key={s.slug} href={`/gallery?style=${s.slug}&space=${space.slug}`} className="p-chip">
              {s.name} {space.name}
            </Link>
          ))}
        </div>
      </nav>
      )}

      <section aria-labelledby="photos-title" className="pt-6">
        <h2 id="photos-title" className="mb-4 text-xl font-extrabold">
          {space.name} 사진{" "}
          {photos.length > 0 && <span className="font-en font-medium text-[var(--p-muted)]">{photos.length}</span>}
        </h2>
        {photos.length > 0 ? (
          <GalleryGrid photos={photos} initial={12} />
        ) : (
          <EmptyPhotos
            title={`${space.name} 사진을 준비하고 있습니다`}
            consultHref={`/consult?from=space&space=${space.slug}`}
            showEstimate={!isCommercial}
          />
        )}
      </section>

      <div className="pt-12">
        <CtaBanner
          title={isCommercial ? "매장·사무실 인테리어, 콘셉트부터 상담하세요." : `${space.name}만 바꿔도 집이 달라집니다.`}
          body={
            isCommercial
              ? "업종과 평형, 원하는 분위기를 알려 주시면 현장 조건에 맞는 견적을 안내해 드립니다."
              : `${space.name} 부분 공사부터 전체 리모델링까지, 평형과 범위에 맞는 견적 범위를 안내해 드립니다.`
          }
          href={`/consult?from=space&space=${space.slug}`}
          secondary={isCommercial ? undefined : { href: "/quick-estimate", label: "간편 견적 먼저 보기" }}
        />
      </div>

      <nav aria-label="다른 공간" className="pt-10">
        <h2 className="text-base font-bold">다른 공간 보기</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {SPACES.filter((s) => s.slug !== space.slug).map((s) => (
            <Link key={s.slug} href={`/space/${s.slug}`} className="p-chip">
              {s.name}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
