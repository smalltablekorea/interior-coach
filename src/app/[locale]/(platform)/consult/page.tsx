import LeadForm from "@/components/platform/LeadForm";
import PhotoImage from "@/components/platform/PhotoImage";
import { getPhoto, photoAlt, photoCredit } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";
import { ENTRY_POINTS, spaceBySlug, styleBySlug } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "무료 인테리어 견적 상담 신청",
  description: "평형과 공사범위, 원하는 스타일을 알려 주시면 스몰테이블디자인그룹이 견적 범위를 무료로 안내해 드립니다. 저장한 사진을 첨부할 수 있습니다.",
  path: "/consult",
  ogTitle: "무료 인테리어 견적 상담",
  ogSub: "저장한 사진 그대로, 우리 집 견적",
});

type SP = { from?: string; photo?: string; style?: string; space?: string };

export default async function ConsultPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const photo = sp.photo ? await getPhoto(sp.photo) : undefined;
  const style = styleBySlug(photo?.style ?? sp.style ?? "");
  const space = spaceBySlug(photo?.space ?? sp.space ?? "");
  const entry = (ENTRY_POINTS as readonly string[]).includes(sp.from ?? "") ? sp.from! : photo ? "photo" : "direct";
  const scopeDefault =
    space?.slug === "kitchen" ? ["kitchen"] : space?.slug === "bathroom" ? ["bathroom"] : undefined;

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 md:pt-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">무료 견적 상담 신청</h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--p-muted)]">
        1분이면 됩니다. 영업일 기준 1일 이내에 연락드립니다.
      </p>

      {photo && style && space && (
        <div className="mt-5 flex items-center gap-4 rounded-2xl bg-[var(--p-surface)] p-3">
          <div className="w-24 shrink-0 overflow-hidden rounded-xl">
            <PhotoImage photo={photo} alt={photoAlt(photo)} sizes="96px" />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--p-primary)]">이 사진의 분위기로 상담합니다</p>
            <p className="mt-0.5 font-bold">
              {style.name} {space.name}
            </p>
            {photoCredit(photo) && <p className="truncate text-[11px] text-[var(--p-muted)]">{photoCredit(photo)}</p>}
          </div>
        </div>
      )}
      {!photo && style && (
        <p className="mt-5 rounded-2xl bg-[var(--p-surface)] px-4 py-3 text-sm">
          <span className="font-semibold text-[var(--p-primary)]">{style.name}</span> 스타일로 상담합니다.
        </p>
      )}

      <div className="mt-6">
        <LeadForm
          entryPoint={entry}
          sourcePhotoId={photo?.id}
          styleResult={!photo && style ? style.slug : undefined}
          defaults={{
            propertyType: space?.slug === "commercial" ? "commercial" : undefined,
            scope: scopeDefault,
          }}
        />
      </div>
    </div>
  );
}
