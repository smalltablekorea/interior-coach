import { Link } from "@/i18n/navigation";

/** 사진이 아직 없을 때 — 화면이 비어 보이지 않게 하고 상담 신청으로 잇는다. */
export default function EmptyPhotos({
  title = "사진을 준비하고 있습니다",
  body = "곧 엄선한 인테리어 사진을 올릴 예정입니다. 원하는 분위기를 말씀해 주시면 사진 없이도 견적 상담을 받을 수 있습니다.",
  consultHref = "/consult",
  showEstimate = true,
}: {
  title?: string;
  body?: string;
  consultHref?: string;
  showEstimate?: boolean;
}) {
  return (
    <div className="rounded-3xl bg-[var(--p-surface)] px-6 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--p-body)]">{body}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href={consultHref} className="p-btn p-btn-primary">
          무료 견적 상담 신청
        </Link>
        {showEstimate && (
          <Link href="/quick-estimate" className="p-btn p-btn-ghost">
            간편 견적 먼저 보기
          </Link>
        )}
      </div>
    </div>
  );
}
