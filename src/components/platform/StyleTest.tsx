"use client";

import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { photoCredit, type PhotoLite } from "@/lib/platform/photo-types";
import { STYLES } from "@/lib/platform/taxonomy";
import LeadForm from "./LeadForm";
import PhotoImage from "./PhotoImage";
import { trackEvent } from "./tracking";

export interface TestRound {
  space: string;
  spaceName: string;
  options: PhotoLite[];
}

export default function StyleTest({ rounds }: { rounds: TestRound[] }) {
  const [picks, setPicks] = useState<PhotoLite[]>([]);
  const [unlocked, setUnlocked] = useState(false);
  const step = picks.length;
  const finished = step >= rounds.length;

  const choose = (p: PhotoLite) => {
    if (step === 0) trackEvent("style_test_start");
    const next = [...picks, p];
    setPicks(next);
    if (next.length >= rounds.length) trackEvent("style_test_complete");
    window.scrollTo({ top: 0 });
  };

  // 가장 많이 고른 스타일. 동률이면 나중에 고른 쪽.
  const tally = new Map<string, number>();
  picks.forEach((p, i) => tally.set(p.style, (tally.get(p.style) ?? 0) + 1 + i * 0.001));
  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1]);
  const result = STYLES.find((s) => s.slug === ranked[0]?.[0]);
  const second = STYLES.find((s) => s.slug === ranked[1]?.[0]);

  if (!finished) {
    const round = rounds[step];
    return (
      <div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={rounds.length}
          aria-valuenow={step}
          aria-label="진행 상황"
          className="h-1.5 overflow-hidden rounded-full bg-[var(--p-line)]"
        >
          <div className="h-full bg-[var(--p-primary)] transition-all" style={{ width: `${(step / rounds.length) * 100}%` }} />
        </div>
        <p className="font-en mt-4 text-sm font-bold text-[var(--p-muted)]">
          {step + 1} / {rounds.length}
        </p>
        <h2 className="mt-1 text-xl font-extrabold md:text-2xl">
          가장 끌리는 <span className="text-[var(--p-primary)]">{round.spaceName}</span> 사진을 골라 주세요
        </h2>
        <ul className="mt-5 columns-2 gap-3 md:columns-4 md:gap-4">
          {round.options.map((p, i) => (
            <li key={p.id} className="mb-3 break-inside-avoid md:mb-4">
              <button
                type="button"
                onClick={() => choose(p)}
                aria-label={`${round.spaceName} 사진 ${i + 1} 선택`}
                className="block w-full overflow-hidden rounded-2xl border-2 border-transparent bg-[var(--p-surface)] hover:border-[var(--p-primary)]"
              >
                <PhotoImage photo={p} alt={`${round.spaceName} 인테리어 사진 ${i + 1}`} sizes="(min-width: 768px) 25vw, 50vw" priority={step === 0} />
              </button>
              {photoCredit(p) && (
                <p className="mt-1 truncate px-0.5 text-[11px] text-[var(--p-muted)]">{photoCredit(p)}</p>
              )}
            </li>
          ))}
        </ul>
        {step > 0 && (
          <button type="button" className="mt-2 min-h-[44px] text-sm text-[var(--p-muted)] underline" onClick={() => setPicks(picks.slice(0, -1))}>
            이전 질문으로
          </button>
        )}
      </div>
    );
  }

  if (!result) return null;

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl bg-[var(--p-primary-soft)] p-6 text-center">
          <p className="text-sm font-bold text-[var(--p-primary)]">분석 완료</p>
          <h2 className="mt-1 text-2xl font-extrabold">내 스타일 결과가 준비됐어요</h2>
          <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
            {result.palette.map((c) => (
              <span key={c} className="h-8 w-8 rounded-full border border-black/10" style={{ background: c }} />
            ))}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--p-body)]">
            연락처를 남기시면 결과를 바로 보여 드리고, 이 스타일에 맞는 견적 범위를 무료로 상담해 드립니다.
          </p>
        </div>
        <div className="mt-6">
          <LeadForm
            entryPoint="style-test"
            styleResult={result.slug}
            compact
            submitLabel="결과 보고 무료 상담 받기"
            onSuccess={() => {
              setUnlocked(true);
              window.scrollTo({ top: 0 });
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm font-bold text-[var(--p-accent-strong)]">상담 신청이 접수되었습니다 · 영업일 기준 1일 이내 연락드립니다</p>
      <p className="mt-5 text-sm font-semibold text-[var(--p-muted)]">내 인테리어 스타일은</p>
      <h2 className="mt-1 text-3xl font-extrabold md:text-4xl">{result.name}</h2>
      <p className="mt-2 text-lg font-semibold text-[var(--p-body)]">{result.tagline}</p>
      <div className="mt-4 flex gap-2" aria-hidden>
        {result.palette.map((c) => (
          <span key={c} className="h-10 flex-1 rounded-lg border border-black/10" style={{ background: c }} />
        ))}
      </div>
      <p className="mt-5 text-[15px] leading-relaxed text-[var(--p-body)]">{result.description}</p>
      <h3 className="mt-6 text-sm font-bold">핵심 요소</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {result.keys.map((k) => (
          <li key={k} className="rounded-full bg-[var(--p-surface)] px-3 py-1.5 text-sm text-[var(--p-body)]">
            {k}
          </li>
        ))}
      </ul>
      <p className="mt-5 rounded-xl border border-[var(--p-line)] p-4 text-sm leading-relaxed text-[var(--p-body)]">
        <strong>견적 포인트</strong> · {result.costNote}
      </p>
      {second && second.slug !== result.slug && (
        <p className="mt-4 text-sm text-[var(--p-muted)]">
          두 번째로 많이 고른 스타일은{" "}
          <Link href={`/style/${second.slug}`} className="font-semibold text-[var(--p-primary)] underline">
            {second.name}
          </Link>
          입니다. 두 스타일을 섞는 방법도 상담에서 안내해 드립니다.
        </p>
      )}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href={`/style/${result.slug}`} className="p-btn p-btn-primary">
          {result.name} 사진 더 보기
        </Link>
        <Link href="/quick-estimate" className="p-btn p-btn-ghost">
          간편 견적 보기
        </Link>
      </div>
    </div>
  );
}
