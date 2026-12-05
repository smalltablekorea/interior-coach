import { Link } from "@/i18n/navigation";
import { PHOTOS } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";
import { spaceBySlug, styleBySlug } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "사진 출처·라이선스",
  description: "인테리어코치 갤러리에 게시된 모든 사진의 작가, 원본 출처, 라이선스 목록입니다.",
  path: "/credits",
});

export default function CreditsPage() {
  const counts = new Map<string, number>();
  for (const p of PHOTOS) counts.set(p.license, (counts.get(p.license) ?? 0) + 1);
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 md:pt-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">사진 출처·라이선스</h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--p-body)]">
        갤러리의 사진 {PHOTOS.length}장은 모두 상업적 이용이 허용된 라이선스(CC0, Public Domain Mark, CC BY 등)의
        해외 인테리어 사진입니다. 이미지 파일을 복제해 보관하지 않고 원본 호스트의 파일을 그대로 불러오며, 자르거나
        고치지 않고 크기만 줄여 표시합니다. 저작권은 각 작가에게 있습니다.
      </p>
      <p className="mt-2 text-sm text-[var(--p-muted)]">
        {[...counts.entries()].map(([k, v]) => `${k} ${v}장`).join(" · ")}
      </p>
      <p className="mt-2 text-sm text-[var(--p-muted)]">
        본인의 사진이 잘못 게시되었다면 알려 주세요. 확인 후 바로 내리겠습니다.
      </p>
      <ol className="mt-6 divide-y divide-[var(--p-line)] text-sm">
        {PHOTOS.map((p) => (
          <li key={p.id} className="py-3">
            <Link href={`/photo/${p.id}`} className="font-semibold text-[var(--p-ink)] hover:underline">
              {styleBySlug(p.style)?.name} {spaceBySlug(p.space)?.name}
            </Link>
            {p.title && <span className="text-[var(--p-muted)]"> — “{p.title}”</span>}
            <span className="block text-[13px] text-[var(--p-body)]">
              작가{" "}
              <a href={p.authorUrl} target="_blank" rel="noopener noreferrer" className="underline">
                {p.author}
              </a>
              {" · "}
              <a href={p.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline">
                {p.license}
              </a>
              {" · "}
              <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
                원본
              </a>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
