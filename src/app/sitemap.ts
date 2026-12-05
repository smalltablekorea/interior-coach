import type { MetadataRoute } from "next";
import { getPhotos } from "@/lib/platform/photos";
import { AREAS, SPACES, STYLES } from "@/lib/platform/taxonomy";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.interiorcoach.co.kr";

/** 소비자용 플랫폼(영감·스타일 탐색) 화면 */
async function platformEntries(): Promise<MetadataRoute.Sitemap> {
  const PHOTOS = await getPhotos();
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") => ({
    url: `${BASE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });
  return [
    page("/ideas", 0.9, "daily"),
    page("/gallery", 0.8, "daily"),
    page("/style-test", 0.8),
    page("/quick-estimate", 0.8),
    page("/consult", 0.8),
    ...STYLES.map((s) => page(`/style/${s.slug}`, 0.8)),
    ...SPACES.map((s) => page(`/space/${s.slug}`, 0.7)),
    ...AREAS.map((a) => page(`/area/${a.slug}`, 0.6)),
    ...PHOTOS.map((p) => page(`/photo/${p.id}`, 0.4, "monthly")),
    page("/credits", 0.2, "monthly"),
    page("/privacy", 0.2, "monthly"),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    ...(await platformEntries()),
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/pricing`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/demo-request`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/qna`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/refund-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
