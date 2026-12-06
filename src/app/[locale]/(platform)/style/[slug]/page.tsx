import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import CtaBanner from "@/components/platform/CtaBanner";
import GalleryGrid from "@/components/platform/GalleryGrid";
import JsonLd from "@/components/platform/JsonLd";
import EmptyPhotos from "@/components/platform/EmptyPhotos";
import { filterPhotos, getPhotos, mixedFeed, toLite } from "@/lib/platform/photos";
import { breadcrumbJsonLd, platformMetadata } from "@/lib/platform/seo";
import { SPACES, STYLES, styleBySlug } from "@/lib/platform/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const style = styleBySlug(slug);
  if (!style) return {};
  return platformMetadata({
    title: `${style.name} 인테리어 — 사진·특징·견적 포인트`,
    description: `${style.name}(${style.en}) 인테리어 사진 모음. ${style.tagline}. 핵심 요소와 견적 포인트를 확인하고 무료 견적 상담을 받아 보세요.`,
    path: `/style/${style.slug}`,
    ogTitle: `${style.name} 인테리어`,
    ogSub: style.tagline,
  });
}

export default async function StylePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const style = styleBySlug(slug);
  if (!style) notFound();
  const all = filterPhotos(await getPhotos(), style.slug);
  const photos = mixedFeed(all).map(toLite);
  const spaces = SPACES.filter((s) => all.some((p) => p.space === s.slug));

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "갤러리", path: "/gallery" },
          { name: `${style.name} 인테리어`, path: `/style/${style.slug}` },
        ])}
      />
      <p className="font-en text-sm font-bold uppercase tracking-wider text-[var(--p-primary)]">{style.en}</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">{style.name} 인테리어</h1>
      <p className="mt-2 text-lg font-semibold text-[var(--p-body)]">{style.tagline}</p>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[var(--p-body)]">{style.description}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--p-line)] p-5">
          <h2 className="text-sm font-bold">컬러 팔레트</h2>
          <div className="mt-3 flex gap-2">
            {style.palette.map((c) => (
              <div key={c} className="flex-1">
                <div className="h-12 rounded-lg border border-black/10" style={{ background: c }} />
                <p className="font-en mt-1 text-center text-[11px] text-[var(--p-muted)]">{c}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--p-line)] p-5">
          <h2 className="text-sm font-bold">핵심 요소</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-[var(--p-body)]">
            {style.keys.map((k) => (
              <li key={k} className="flex gap-2">
                <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--p-accent)]" />
                {k}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-[var(--p-line)] p-5">
          <h2 className="text-sm font-bold">견적 포인트</h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--p-body)]">{style.costNote}</p>
          <Link href={`/consult?from=style&style=${style.slug}`} className="mt-3 inline-block text-sm font-bold text-[var(--p-primary)] underline">
            {style.name} 스타일 견적 상담받기
          </Link>
        </div>
      </div>

      {spaces.length > 0 && (
      <nav aria-label="공간별로 보기" className="p-scroll-x -mx-4 mt-8">
        <div className="flex gap-2 px-4 pb-1">
          {spaces.map((s) => (
            <Link key={s.slug} href={`/gallery?style=${style.slug}&space=${s.slug}`} className="p-chip">
              {style.name} {s.name}
            </Link>
          ))}
        </div>
      </nav>
      )}

      <section aria-labelledby="photos-title" className="pt-6">
        <h2 id="photos-title" className="mb-4 text-xl font-extrabold">
          {style.name} 인테리어 사진{" "}
          {photos.length > 0 && <span className="font-en font-medium text-[var(--p-muted)]">{photos.length}</span>}
        </h2>
        {photos.length > 0 ? (
          <GalleryGrid photos={photos} initial={12} />
        ) : (
          <EmptyPhotos
            title={`${style.name} 스타일 사진을 준비하고 있습니다`}
            consultHref={`/consult?from=style&style=${style.slug}`}
          />
        )}
      </section>

      <div className="pt-12">
        <CtaBanner
          title={`${style.name} 스타일, 우리 집에는 얼마가 들까요?`}
          body="평형과 공사범위를 알려 주시면 이 스타일에 맞는 자재 등급으로 견적 범위를 안내해 드립니다."
          href={`/consult?from=style&style=${style.slug}`}
          label={`${style.name} 스타일 무료 견적 상담`}
          secondary={{ href: "/quick-estimate", label: "간편 견적 먼저 보기" }}
        />
      </div>

      <nav aria-label="다른 스타일" className="pt-10">
        <h2 className="text-base font-bold">다른 스타일 보기</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {STYLES.filter((s) => s.slug !== style.slug).map((s) => (
            <Link key={s.slug} href={`/style/${s.slug}`} className="p-chip">
              {s.name}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
