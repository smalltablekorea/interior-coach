import { Link } from "@/i18n/navigation";
import { getPhotos, photoCredit, sourceLabel } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";
import { spaceBySlug, styleBySlug } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "사진 출처",
  description: "인테리어코치 갤러리에 게시된 사진의 출처와 작가 목록입니다.",
  path: "/credits",
});

export default async function CreditsPage() {
  const photos = await getPhotos();
  const credited = photos.filter((p) => p.author || p.creditLabel || p.sourceUrl).length;
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 md:pt-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">사진 출처</h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--p-body)]">
        갤러리의 사진은 운영자가 직접 골라 올린 것이며, 자동으로 수집하지 않습니다. 사진의 저작권은 각 작가에게
        있고, 출처와 작가 정보가 있는 사진은 아래에 함께 적습니다.
      </p>
      <p className="mt-2 text-sm text-[var(--p-muted)]">
        본인의 작업물이 원치 않게 게시되었다면 알려 주세요. 확인 후 바로 내리겠습니다.
      </p>

      {photos.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-[var(--p-surface)] p-8 text-center text-sm text-[var(--p-muted)]">
          아직 게시된 사진이 없습니다.
        </p>
      ) : (
        <>
          <p className="mt-6 text-sm font-semibold">
            게시 사진 {photos.length}장 · 출처 또는 작가 표시 {credited}장
          </p>
          <ol className="mt-3 divide-y divide-[var(--p-line)] text-sm">
            {photos.map((p) => (
              <li key={p.id} className="py-3">
                <Link href={`/photo/${p.id}`} className="font-semibold text-[var(--p-ink)] hover:underline">
                  {p.title ?? `${styleBySlug(p.style)?.name} ${spaceBySlug(p.space)?.name}`}
                </Link>
                <span className="block text-[13px] text-[var(--p-body)]">
                  {photoCredit(p) ?? "작가 정보 없음"}
                  {p.sourceUrl && (
                    <>
                      {" · "}
                      <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
                        출처 ({sourceLabel(p.sourceUrl)})
                      </a>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
