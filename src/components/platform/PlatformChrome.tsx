import { Link } from "@/i18n/navigation";
import { PLATFORM_HOME } from "@/lib/platform/routes";
import { STYLES, SPACES } from "@/lib/platform/taxonomy";
import { MoodboardLink } from "./PlatformShell";

const NAV = [
  { href: "/gallery", label: "갤러리" },
  { href: "/style-test", label: "스타일 테스트" },
  { href: "/quick-estimate", label: "간편 견적" },
];

export function PlatformHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 md:h-16">
        <Link href={PLATFORM_HOME} className="mr-2 flex items-center gap-2">
          <span
            aria-hidden
            className="font-en flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--p-primary)] text-sm font-bold text-white"
          >
            IC
          </span>
          <span className="text-[17px] font-extrabold tracking-tight">인테리어코치</span>
        </Link>
        <nav aria-label="주요 메뉴" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-lg px-3 py-2 text-[15px] font-semibold text-[var(--p-body)] hover:bg-[var(--p-surface)]"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <MoodboardLink />
          <Link href="/consult" className="p-btn p-btn-primary !min-h-[44px] !px-4 text-sm">
            무료 상담
          </Link>
        </div>
      </div>
      <nav aria-label="바로가기" className="p-scroll-x border-t border-[var(--p-line)] md:hidden">
        <div className="flex gap-1 px-2">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex min-h-[44px] items-center whitespace-nowrap px-3 text-sm font-semibold text-[var(--p-body)]"
            >
              {n.label}
            </Link>
          ))}
          <Link
            href="/moodboard"
            className="flex min-h-[44px] items-center whitespace-nowrap px-3 text-sm font-semibold text-[var(--p-body)]"
          >
            무드보드
          </Link>
        </div>
      </nav>
    </header>
  );
}

export function PlatformFooter() {
  return (
    <footer className="mt-16 border-t border-[var(--p-line)] bg-[var(--p-surface)] pb-28 md:pb-10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-base font-extrabold">인테리어코치</p>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--p-muted)]">
            해외 인테리어 사진으로 취향을 찾고, 스몰테이블디자인그룹의 무료 견적 상담으로 이어지는 인테리어 영감
            플랫폼입니다.
          </p>
          <p className="mt-4 text-xs leading-relaxed text-[var(--p-muted)]">
            스몰테이블 · 사업자등록번호 511-27-58367
            <br />
            서울 강남구 언주로138길 13 4층
          </p>
        </div>
        <nav aria-label="스타일">
          <p className="text-sm font-bold">스타일</p>
          <ul className="mt-3 space-y-2 text-sm text-[var(--p-body)]">
            {STYLES.map((s) => (
              <li key={s.slug}>
                <Link href={`/style/${s.slug}`} className="hover:underline">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="공간·안내">
          <p className="text-sm font-bold">공간</p>
          <ul className="mt-3 space-y-2 text-sm text-[var(--p-body)]">
            {SPACES.map((s) => (
              <li key={s.slug}>
                <Link href={`/space/${s.slug}`} className="hover:underline">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-5 space-y-2 text-sm text-[var(--p-body)]">
            <li>
              <Link href="/privacy" className="font-semibold hover:underline">
                개인정보처리방침
              </Link>
            </li>
            <li>
              <Link href="/credits" className="hover:underline">
                사진 출처·라이선스
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl px-4 text-xs text-[var(--p-muted)]">
        갤러리의 사진은 영감을 위한 해외 사례이며 스몰테이블의 시공 사례가 아닙니다. 각 사진의 저작권은 표시된
        작가에게 있고, 표시된 라이선스에 따라 게시합니다.
      </p>
    </footer>
  );
}
