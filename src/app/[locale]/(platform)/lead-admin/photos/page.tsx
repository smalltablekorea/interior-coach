import { Link } from "@/i18n/navigation";
import { LeadAdminLogin, LeadAdminLogout } from "@/components/platform/LeadAdminClient";
import { PhotoAdminItem, PhotoUploader, type AdminPhoto } from "@/components/platform/PhotoAdminClient";
import { isLeadAdmin, leadAdminConfigured } from "@/lib/platform/admin-auth";
import { storageMode } from "@/lib/platform/photo-storage";
import { listAllPhotoRows, staticPhotoCount, type PhotoRow } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";

export const metadata = platformMetadata({
  title: "사진 관리",
  description: "갤러리 사진 올리기·관리",
  path: "/lead-admin/photos",
  noindex: true,
});

export default async function PhotoAdminPage() {
  if (!leadAdminConfigured()) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-10">
        <h1 className="text-2xl font-extrabold">사진 관리</h1>
        <p className="mt-4 rounded-2xl bg-[var(--p-surface)] p-5 text-sm leading-relaxed text-[var(--p-body)]">
          관리자 비밀번호가 아직 설정되지 않았습니다. 배포 환경변수에 <code className="font-bold">LEAD_ADMIN_PASSWORD</code>
          (8자 이상)를 추가한 뒤 다시 배포하면 이 화면이 열립니다.
        </p>
      </div>
    );
  }
  if (!(await isLeadAdmin())) {
    return (
      <div className="px-4 pt-10">
        <h1 className="mb-6 text-center text-2xl font-extrabold">사진 관리</h1>
        <LeadAdminLogin />
      </div>
    );
  }

  let rows: PhotoRow[] = [];
  let dbError = "";
  try {
    rows = await listAllPhotoRows();
  } catch (e) {
    console.error("[photo-admin] 목록 조회 실패:", e);
    dbError =
      "사진 목록(DB)을 불러오지 못했습니다. DATABASE_URL 과 platform_photos 테이블 마이그레이션(drizzle/0013)을 확인해 주세요. DB 없이 사진을 넣으려면 저장소의 photos/inbox 폴더를 쓰면 됩니다(photos/README.md).";
  }
  const mode = storageMode();
  const disabledReason = dbError
    ? dbError
    : mode === "none"
      ? "사진 저장소가 설정되지 않아 올릴 수 없습니다. Vercel 프로젝트에 Blob 저장소를 연결해 BLOB_READ_WRITE_TOKEN 을 넣어 주세요. 그 전에는 저장소의 photos/inbox 폴더로 사진을 넣을 수 있습니다(photos/README.md)."
      : undefined;

  const photos: AdminPhoto[] = rows.map((r) => ({
    id: r.id,
    style: r.style,
    space: r.space,
    title: r.title,
    sourceUrl: r.sourceUrl,
    author: r.author,
    permissionConfirmed: r.permissionConfirmed,
    status: r.status,
    thumb: r.variants[0]?.url ?? "",
    width: r.width,
    height: r.height,
  }));
  const published = photos.filter((p) => p.status === "published").length;
  const fileCount = staticPhotoCount();

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 md:pt-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">사진 관리</h1>
        <div className="ml-auto flex gap-2">
          <Link href="/lead-admin" className="p-btn p-btn-ghost !min-h-[44px] text-sm">
            상담 리드
          </Link>
          <LeadAdminLogout />
        </div>
      </div>
      <p className="mt-2 text-[13px] text-[var(--p-muted)]">
        올린 사진 {photos.length}장 (공개 {published} · 숨김 {photos.length - published})
        {fileCount > 0 && ` · 저장소 파일로 등록된 사진 ${fileCount}장(이 화면에서 수정 불가)`}
        {mode === "local" && " · 로컬 개발 모드: 파일을 public/ 아래에 저장"}
      </p>

      <div className="mt-5">
        <PhotoUploader disabledReason={disabledReason} />
      </div>

      {!dbError && (
        <section aria-labelledby="list-title" className="mt-8">
          <h2 id="list-title" className="text-lg font-extrabold">
            올린 사진
          </h2>
          {photos.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-[var(--p-surface)] p-8 text-center text-sm text-[var(--p-muted)]">
              아직 올린 사진이 없습니다.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {photos.map((p) => (
                <PhotoAdminItem key={p.id} photo={p} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
