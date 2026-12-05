import QuickEstimate from "@/components/platform/QuickEstimate";
import { platformMetadata } from "@/lib/platform/seo";
import { SIDO } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "인테리어 간편 견적 — 평형별 비용 범위",
  description: "평형과 공사범위, 지역만 입력하면 인테리어 공사비의 대략적인 범위를 바로 확인할 수 있습니다. 정확한 견적은 무료 상담으로 안내합니다.",
  path: "/quick-estimate",
  ogTitle: "인테리어 간편 견적",
  ogSub: "평형·공사범위로 보는 비용 범위",
});

export default async function QuickEstimatePage({
  searchParams,
}: {
  searchParams: Promise<{ sido?: string; gu?: string }>;
}) {
  const sp = await searchParams;
  const sido = (SIDO as readonly string[]).includes(sp.sido ?? "") ? sp.sido : undefined;
  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 md:pt-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">인테리어 간편 견적</h1>
      <p className="mb-6 mt-2 text-sm leading-relaxed text-[var(--p-muted)]">
        평형과 공사범위를 입력하면 대략적인 비용 범위를 바로 보여 드립니다. 연락처 없이 확인할 수 있습니다.
      </p>
      <QuickEstimate defaultSido={sido} defaultGu={sido ? sp.gu?.slice(0, 30) : undefined} />
    </div>
  );
}
