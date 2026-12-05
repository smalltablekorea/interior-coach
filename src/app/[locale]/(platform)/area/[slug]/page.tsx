import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import JsonLd from "@/components/platform/JsonLd";
import LeadForm from "@/components/platform/LeadForm";
import PhotoCard from "@/components/platform/PhotoCard";
import { getPhotos, mixedFeed, toLite } from "@/lib/platform/photos";
import { breadcrumbJsonLd, platformMetadata } from "@/lib/platform/seo";
import { AREAS, STYLES, areaBySlug } from "@/lib/platform/taxonomy";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const area = areaBySlug(slug);
  if (!area) return {};
  return platformMetadata({
    title: `${area.name} 인테리어 — 스타일 찾기·무료 견적 상담`,
    description: `${area.name} 아파트·주택·상가 인테리어를 준비 중이라면, 사진으로 원하는 스타일을 고르고 평형별 견적 범위를 무료로 상담받아 보세요.`,
    path: `/area/${area.slug}`,
    ogTitle: `${area.name} 인테리어`,
    ogSub: "스타일 찾기 · 무료 견적 상담",
  });
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = areaBySlug(slug);
  if (!area) notFound();
  // 지역마다 다른 사진이 먼저 보이도록 시작 위치만 돌린다(결정적).
  const feed = mixedFeed(await getPhotos());
  const offset = feed.length ? (AREAS.findIndex((a) => a.slug === area.slug) * 7) % feed.length : 0;
  const photos = [...feed.slice(offset), ...feed.slice(0, offset)].slice(0, 8).map(toLite);
  const nearby = AREAS.filter((a) => a.sido === area.sido && a.slug !== area.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <JsonLd data={breadcrumbJsonLd([{ name: `${area.name} 인테리어`, path: `/area/${area.slug}` }])} />
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_420px] md:gap-12">
        <div>
          <p className="text-sm font-bold text-[var(--p-primary)]">{area.name}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">
            {area.gu} 인테리어,
            <br />
            스타일부터 견적까지 한 번에.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--p-body)]">
            {area.name}에서 아파트·주택·상가 인테리어를 준비하고 계신가요? 사진으로 원하는 분위기를 고르고, 평형과
            공사범위를 남겨 주시면 스몰테이블디자인그룹이 견적 범위를 안내해 드립니다.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-[var(--p-body)]">
            <li className="flex gap-2">
              <span aria-hidden className="font-bold text-[var(--p-accent-strong)]">✓</span>
              공종별 견적 범위를 근거와 함께 안내
            </li>
            <li className="flex gap-2">
              <span aria-hidden className="font-bold text-[var(--p-accent-strong)]">✓</span>
              저장한 사진을 기준으로 스타일·자재 등급 제안
            </li>
            <li className="flex gap-2">
              <span aria-hidden className="font-bold text-[var(--p-accent-strong)]">✓</span>
              상담은 무료, 부분 공사도 가능
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/style-test" className="p-btn p-btn-ghost">
              1분 스타일 테스트
            </Link>
            <Link href={`/quick-estimate?sido=${encodeURIComponent(area.sido)}&gu=${encodeURIComponent(area.gu)}`} className="p-btn p-btn-ghost">
              간편 견적 보기
            </Link>
          </div>
        </div>
        <section aria-labelledby="form-title" className="rounded-3xl border border-[var(--p-line)] p-5 shadow-sm md:p-6">
          <h2 id="form-title" className="mb-4 text-xl font-extrabold">
            {area.gu} 무료 견적 상담
          </h2>
          <LeadForm entryPoint="area" compact defaults={{ sido: area.sido, gu: area.gu }} />
        </section>
      </div>

      {photos.length > 0 && (
      <section aria-labelledby="photos-title" className="pt-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="photos-title" className="text-xl font-extrabold">
            어떤 분위기를 원하세요?
          </h2>
          <Link href="/gallery" className="text-sm font-semibold text-[var(--p-primary)]">
            갤러리 전체 보기
          </Link>
        </div>
        <div className="p-masonry">
          {photos.map((p) => (
            <PhotoCard key={p.id} photo={p} />
          ))}
        </div>
      </section>
      )}

      <nav aria-label="스타일" className="pt-10">
        <h2 className="text-base font-bold">스타일별로 보기</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Link key={s.slug} href={`/style/${s.slug}`} className="p-chip">
              {s.name}
            </Link>
          ))}
        </div>
      </nav>
      {nearby.length > 0 && (
        <nav aria-label="다른 지역" className="pt-8">
          <h2 className="text-base font-bold">{area.sido} 다른 지역</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {nearby.map((a) => (
              <Link key={a.slug} href={`/area/${a.slug}`} className="p-chip !min-h-[36px] !text-[13px]">
                {a.gu}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
