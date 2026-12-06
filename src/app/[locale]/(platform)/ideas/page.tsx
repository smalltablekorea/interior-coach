import { Camera, ClipboardList, Heart, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import CtaBanner from "@/components/platform/CtaBanner";
import GalleryGrid from "@/components/platform/GalleryGrid";
import JsonLd from "@/components/platform/JsonLd";
import EmptyPhotos from "@/components/platform/EmptyPhotos";
import { getPhotos, mixedFeed, toLite } from "@/lib/platform/photos";
import { platformMetadata, siteUrl } from "@/lib/platform/seo";
import { AREAS, SPACES, STYLES } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "인테리어 스타일 찾기 · 무료 견적 상담",
  description:
    "스몰테이블이 제안하는 모던·미니멀·재팬디·호텔식 등 인테리어 스타일 사진을 둘러보고, 마음에 드는 사진을 저장해 그대로 무료 견적 상담을 받아 보세요.",
  path: "/ideas",
  ogTitle: "내 취향의 인테리어, 사진으로 찾고 견적까지",
  ogSub: "스타일 8종 · 공간 6종 · 무료 견적 상담",
});

const STEPS = [
  { icon: Camera, title: "사진 둘러보기", body: "스타일·공간별로 스몰테이블의 스타일 제안을 살펴봅니다." },
  { icon: Heart, title: "무드보드에 저장", body: "회원가입 없이 마음에 드는 사진을 모아 둡니다." },
  { icon: ClipboardList, title: "무료 견적 상담", body: "저장한 사진을 첨부해 원하는 분위기를 그대로 전달합니다." },
];

export default async function IdeasHome() {
  const photos = await getPhotos();
  const feed = mixedFeed(photos).slice(0, 48).map(toLite);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "인테리어코치",
          url: `${siteUrl()}/ideas`,
          publisher: { "@type": "Organization", name: "스몰테이블디자인그룹" },
        }}
      />
      <section className="mx-auto max-w-6xl px-4 pb-6 pt-8 md:pb-10 md:pt-14">
        <p className="font-en text-sm font-bold uppercase tracking-wider text-[var(--p-primary)]">Interior Ideas</p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-[1.25] tracking-tight md:text-5xl md:leading-[1.2]">
          내 취향의 인테리어,
          <br />
          사진으로 찾고 견적까지.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--p-body)] md:text-lg">
          {photos.length > 0
            ? `스몰테이블이 제안하는 인테리어 스타일 ${photos.length}장을 모았습니다. 마음에 드는 사진을 저장하면 그 분위기 그대로 우리 집 견적을 상담받을 수 있습니다.`
            : "8가지 스타일 중 내 취향을 찾고, 평형과 공사범위만 알려 주시면 우리 집 견적을 상담받을 수 있습니다."}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/style-test" className="p-btn p-btn-primary">
            <Sparkles size={18} aria-hidden />
            1분 스타일 테스트
          </Link>
          <Link href="/quick-estimate" className="p-btn p-btn-ghost">
            우리 집 간편 견적 보기
          </Link>
        </div>
      </section>

      <section aria-label="스타일로 찾기" className="mx-auto max-w-6xl">
        <div className="p-scroll-x">
          <div className="flex gap-2 px-4 pb-1">
            {STYLES.map((s) => (
              <Link key={s.slug} href={`/style/${s.slug}`} className="p-chip">
                {s.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="p-scroll-x mt-2">
          <div className="flex gap-2 px-4 pb-1">
            {SPACES.map((s) => (
              <Link key={s.slug} href={`/space/${s.slug}`} className="p-chip">
                {s.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="feed-title" className="mx-auto max-w-6xl px-4 pt-8">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="feed-title" className="text-xl font-extrabold md:text-2xl">
            스몰테이블 스타일 제안
          </h2>
          <Link href="/gallery" className="text-sm font-semibold text-[var(--p-primary)]">
            갤러리 전체 보기
          </Link>
        </div>
        {feed.length > 0 ? <GalleryGrid photos={feed} initial={12} step={16} /> : <EmptyPhotos consultHref="/consult?from=home" />}
      </section>

      <section aria-labelledby="how-title" className="mx-auto max-w-6xl px-4 pt-14">
        <h2 id="how-title" className="text-xl font-extrabold md:text-2xl">
          이렇게 진행됩니다
        </h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-[var(--p-line)] p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--p-primary-soft)] text-[var(--p-primary)]">
                  <s.icon size={20} aria-hidden />
                </span>
                <span className="font-en text-sm font-bold text-[var(--p-muted)]">STEP {i + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--p-body)]">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="style-title" className="mx-auto max-w-6xl px-4 pt-14">
        <h2 id="style-title" className="text-xl font-extrabold md:text-2xl">
          스타일 8가지 한눈에
        </h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STYLES.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/style/${s.slug}`}
                className="block h-full rounded-2xl border border-[var(--p-line)] p-5 hover:border-gray-400"
              >
                <div className="flex gap-1" aria-hidden>
                  {s.palette.map((c) => (
                    <span key={c} className="h-6 w-6 rounded-full border border-black/10" style={{ background: c }} />
                  ))}
                </div>
                <p className="mt-3 text-lg font-bold">{s.name}</p>
                <p className="mt-1 text-sm text-[var(--p-muted)]">{s.tagline}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-14">
        <CtaBanner
          title="마음에 드는 사진이 있다면, 그게 가장 좋은 상담 자료입니다."
          body="말로 설명하기 어려운 분위기도 사진 몇 장이면 충분합니다. 평형과 공사범위를 알려 주시면 스몰테이블디자인그룹이 견적 범위를 안내해 드립니다."
          href="/consult?from=home"
          secondary={{ href: "/quick-estimate", label: "간편 견적 먼저 보기" }}
        />
      </div>

      <section aria-labelledby="area-title" className="mx-auto max-w-6xl px-4 pt-14">
        <h2 id="area-title" className="text-xl font-extrabold md:text-2xl">
          지역별 인테리어 상담
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {AREAS.map((a) => (
            <li key={a.slug}>
              <Link href={`/area/${a.slug}`} className="p-chip !min-h-[36px] !text-[13px]">
                {a.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
