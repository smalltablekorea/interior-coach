"use client";

import { Link } from "@/i18n/navigation";
import type { PhotoLite } from "@/lib/platform/photo-types";
import { STYLES } from "@/lib/platform/taxonomy";
import { useMoodboard } from "./moodboard-store";
import PhotoCard from "./PhotoCard";

export default function MoodboardView({ photos }: { photos: PhotoLite[] }) {
  const { ids, clear } = useMoodboard();
  const byId = new Map(photos.map((p) => [p.id, p]));
  const saved = ids.map((id) => byId.get(id)).filter((p): p is PhotoLite => Boolean(p));

  if (saved.length === 0) {
    return (
      <div className="rounded-3xl bg-[var(--p-surface)] px-6 py-14 text-center">
        <p className="text-lg font-bold">아직 저장한 사진이 없습니다</p>
        <p className="mt-2 text-sm text-[var(--p-muted)]">
          갤러리에서 마음에 드는 사진의 하트를 눌러 보세요. 회원가입 없이 이 기기에 저장됩니다.
        </p>
        <Link href="/gallery" className="p-btn p-btn-primary mt-6">
          갤러리 둘러보기
        </Link>
      </div>
    );
  }

  // 저장한 사진에서 가장 많이 고른 스타일
  const tally = new Map<string, number>();
  for (const p of saved) tally.set(p.style, (tally.get(p.style) ?? 0) + 1);
  const top = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
  const topStyle = STYLES.find((s) => s.slug === top[0]);

  return (
    <>
      <div className="mb-6 rounded-2xl bg-[var(--p-primary-soft)] p-5 md:flex md:items-center md:justify-between md:gap-6">
        <div>
          <p className="text-base font-bold">
            사진 {saved.length}장을 저장했습니다
            {topStyle && saved.length >= 2 && (
              <>
                {" "}
                · <span className="text-[var(--p-primary)]">{topStyle.name}</span> 스타일을 가장 많이 골랐어요
              </>
            )}
          </p>
          <p className="mt-1 text-sm text-[var(--p-body)]">
            이 보드를 첨부해 상담을 신청하면 원하는 분위기를 그대로 전달할 수 있습니다.
          </p>
        </div>
        <Link href="/consult?from=moodboard" className="p-btn p-btn-primary mt-4 w-full shrink-0 md:mt-0 md:w-auto">
          이 보드로 무료 견적 상담
        </Link>
      </div>
      <div className="p-masonry">
        {saved.map((p) => (
          <PhotoCard key={p.id} photo={p} />
        ))}
      </div>
      <div className="mt-6 text-center">
        <button
          type="button"
          className="min-h-[44px] px-3 text-sm text-[var(--p-muted)] underline"
          onClick={() => {
            if (window.confirm("저장한 사진을 모두 지울까요?")) clear();
          }}
        >
          보드 비우기
        </button>
      </div>
    </>
  );
}
