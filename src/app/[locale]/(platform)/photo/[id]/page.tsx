import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import JsonLd from "@/components/platform/JsonLd";
import PhotoCard from "@/components/platform/PhotoCard";
import PhotoImage from "@/components/platform/PhotoImage";
import SaveButton from "@/components/platform/SaveButton";
import { getPhoto, photoAlt, relatedPhotos, toLite } from "@/lib/platform/photos";
import { breadcrumbJsonLd, platformMetadata } from "@/lib/platform/seo";
import { spaceBySlug, styleBySlug } from "@/lib/platform/taxonomy";

const HOST_LABEL: Record<string, string> = {
  flickr: "Flickr",
  wikimedia: "Wikimedia Commons",
  unsplash: "Unsplash",
  pexels: "Pexels",
  stocksnap: "StockSnap",
  rawpixel: "rawpixel",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const photo = getPhoto(id);
  if (!photo) return {};
  const style = styleBySlug(photo.style)!;
  const space = spaceBySlug(photo.space)!;
  return platformMetadata({
    title: `${style.name} ${space.name} 인테리어 사진`,
    description: `${style.name} 스타일 ${space.name} 인테리어 사례. ${style.tagline}. 이 분위기 그대로 우리 집 견적을 무료로 상담받아 보세요.`,
    path: `/photo/${photo.id}`,
    ogTitle: `${style.name} ${space.name} 인테리어`,
    ogSub: style.tagline,
  });
}

export default async function PhotoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = getPhoto(id);
  if (!photo) notFound();
  const style = styleBySlug(photo.style)!;
  const space = spaceBySlug(photo.space)!;
  const related = relatedPhotos(photo, 8).map(toLite);
  const largest = photo.variants[photo.variants.length - 1];
  const portrait = photo.height > photo.width;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 md:pt-8">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "갤러리", path: "/gallery" },
          { name: style.name, path: `/style/${style.slug}` },
          { name: `${style.name} ${space.name}`, path: `/photo/${photo.id}` },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ImageObject",
          contentUrl: largest.url,
          name: `${style.name} ${space.name} 인테리어`,
          creator: { "@type": "Person", name: photo.author, url: photo.authorUrl },
          creditText: photo.author,
          license: photo.licenseUrl,
          acquireLicensePage: photo.sourceUrl,
        }}
      />
      <nav aria-label="경로" className="text-[13px] text-[var(--p-muted)]">
        <Link href="/gallery" className="hover:underline">
          갤러리
        </Link>
        <span aria-hidden> › </span>
        <Link href={`/style/${style.slug}`} className="hover:underline">
          {style.name}
        </Link>
        <span aria-hidden> › </span>
        <Link href={`/space/${space.slug}`} className="hover:underline">
          {space.name}
        </Link>
      </nav>

      <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1fr)_360px] md:gap-10">
        <figure>
          <div
            className="mx-auto overflow-hidden rounded-2xl bg-[var(--p-surface)]"
            style={portrait ? { maxWidth: 560 } : undefined}
          >
            <PhotoImage
              photo={photo}
              alt={photoAlt(photo)}
              sizes={portrait ? "(min-width: 768px) 560px, 100vw" : "(min-width: 1100px) 700px, (min-width: 768px) 55vw, 100vw"}
              priority
            />
          </div>
          <figcaption className="mt-3 rounded-xl bg-[var(--p-surface)] px-4 py-3 text-[13px] leading-relaxed text-[var(--p-body)]">
            <span className="font-semibold">사진</span>{" "}
            <a href={photo.authorUrl} target="_blank" rel="noopener noreferrer" className="underline">
              {photo.author}
            </a>
            {" · "}
            <span className="font-semibold">라이선스</span>{" "}
            <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline">
              {photo.license}
            </a>
            {" · "}
            <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
              원본 보기 ({HOST_LABEL[photo.host] ?? photo.host})
              <ExternalLink size={12} aria-hidden />
            </a>
            <span className="mt-1 block text-[12px] text-[var(--p-muted)]">
              원본을 자르거나 고치지 않고 크기만 줄여 표시합니다. 해외 사례 사진이며 스몰테이블의 시공 사례가 아닙니다.
            </span>
          </figcaption>
        </figure>

        <div className="md:sticky md:top-24 md:self-start">
          <h1 className="text-2xl font-extrabold leading-snug md:text-[28px]">
            {style.name} {space.name} 인테리어
          </h1>
          <p className="mt-2 text-[15px] text-[var(--p-body)]">{style.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/style/${style.slug}`} className="p-chip">
              #{style.name}
            </Link>
            <Link href={`/space/${space.slug}`} className="p-chip">
              #{space.name}
            </Link>
          </div>

          <div className="mt-6 space-y-3">
            <Link
              href={`/consult?from=photo&photo=${photo.id}`}
              className="p-btn p-btn-primary w-full !min-h-[54px] text-base"
            >
              이 스타일로 우리집 견적 받기
            </Link>
            <SaveButton id={photo.id} variant="full" />
          </div>

          <div className="mt-6 rounded-2xl border border-[var(--p-line)] p-5">
            <h2 className="text-sm font-bold">{style.name} 스타일의 핵심 요소</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--p-body)]">
              {style.keys.map((k) => (
                <li key={k} className="flex gap-2">
                  <span aria-hidden className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--p-accent)]" />
                  {k}
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-[var(--p-line)] pt-4 text-[13px] leading-relaxed text-[var(--p-muted)]">
              <strong className="text-[var(--p-body)]">견적 포인트</strong> · {style.costNote}
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="pt-12">
          <h2 id="related-title" className="mb-4 text-xl font-extrabold">
            비슷한 분위기의 사진
          </h2>
          <div className="p-masonry">
            {related.map((p) => (
              <PhotoCard key={p.id} photo={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
