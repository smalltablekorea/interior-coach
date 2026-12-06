"use client";

import { useEffect } from "react";
import { Heart } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useMoodboard } from "./moodboard-store";
import { captureUtm } from "./tracking";

/** 진입 시 UTM 기록 (화면에는 아무것도 그리지 않음) */
export function UtmCapture() {
  useEffect(() => {
    captureUtm();
  }, []);
  return null;
}

export function MoodboardLink() {
  const { ids } = useMoodboard();
  return (
    <Link
      href="/moodboard"
      aria-label={`무드보드 (저장 ${ids.length}장)`}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-[var(--p-ink)] hover:bg-[var(--p-surface)]"
    >
      <Heart size={22} aria-hidden />
      {ids.length > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--p-primary)] px-1 text-[11px] font-bold text-white">
          {ids.length}
        </span>
      )}
    </Link>
  );
}

const NO_STICKY = ["/consult", "/lead-admin", "/privacy", "/style-test", "/quick-estimate"];

/** 모바일 하단 고정 상담 버튼 — 폼이 있는 화면에서는 숨긴다. */
export function StickyCta() {
  const pathname = usePathname();
  const { ids } = useMoodboard();
  if (NO_STICKY.some((p) => pathname === p || pathname.startsWith(p + "/"))) return null;
  if (pathname.startsWith("/area/")) return null;
  const withBoard = ids.length > 0;
  // 사진 상세에서는 그 사진으로 바로 상담을 시작하게 한다.
  const photoId = pathname.match(/^\/photo\/([A-Za-z0-9_-]+)$/)?.[1];
  const href = photoId
    ? `/consult?from=photo&photo=${photoId}`
    : withBoard
      ? "/consult?from=moodboard"
      : "/consult";
  const label = photoId
    ? "이 스타일로 우리집 견적 받기"
    : withBoard
      ? `저장한 ${ids.length}장으로 무료 견적 상담`
      : "무료 견적 상담 신청";
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--p-line)] bg-white/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
      <Link href={href} className="p-btn p-btn-primary w-full">
        {label}
      </Link>
    </div>
  );
}
