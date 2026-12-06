import type { Metadata } from "next";

export const PLATFORM_NAME = "인테리어코치";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://www.interiorcoach.co.kr").replace(/\/$/, "");
}

export function ogImageUrl(title: string, sub?: string) {
  const q = new URLSearchParams({ title });
  if (sub) q.set("sub", sub);
  return `/api/public/og?${q.toString()}`;
}

/** 플랫폼 화면 공통 메타데이터. 루트의 "… | 인테리어코치 비즈" 템플릿을 쓰지 않도록 absolute 제목을 준다. */
export function platformMetadata(opts: {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogSub?: string;
  noindex?: boolean;
}): Metadata {
  const fullTitle = `${opts.title} | ${PLATFORM_NAME}`;
  const image = ogImageUrl(opts.ogTitle ?? opts.title, opts.ogSub);
  return {
    title: { absolute: fullTitle },
    description: opts.description,
    alternates: { canonical: opts.path },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      locale: "ko_KR",
      siteName: PLATFORM_NAME,
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      images: [{ url: image, width: 1200, height: 630, alt: opts.title }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: opts.description, images: [image] },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${base}${it.path}`,
    })),
  };
}
