import { Link } from "@/i18n/navigation";

export default function CtaBanner({
  title,
  body,
  href,
  label = "무료 견적 상담 신청",
  secondary,
}: {
  title: string;
  body: string;
  href: string;
  label?: string;
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="rounded-3xl bg-[var(--p-ink)] px-6 py-9 text-white md:px-10 md:py-12">
      <h2 className="text-2xl font-extrabold leading-snug md:text-3xl">{title}</h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-gray-200">{body}</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href={href} className="p-btn p-btn-primary">
          {label}
        </Link>
        {secondary && (
          <Link href={secondary.href} className="p-btn border border-white/40 text-white hover:bg-white/10">
            {secondary.label}
          </Link>
        )}
      </div>
    </section>
  );
}
