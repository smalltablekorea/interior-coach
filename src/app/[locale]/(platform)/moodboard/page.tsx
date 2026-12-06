import MoodboardView from "@/components/platform/MoodboardView";
import { getPhotos, toLite } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";

export const metadata = platformMetadata({
  title: "내 무드보드",
  description: "저장한 인테리어 사진을 모아 보고, 보드를 첨부해 무료 견적 상담을 신청하세요.",
  path: "/moodboard",
  noindex: true,
});

export default async function MoodboardPage() {
  const photos = await getPhotos();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <h1 className="mb-5 text-2xl font-extrabold md:text-3xl">내 무드보드</h1>
      <MoodboardView photos={photos.map(toLite)} />
    </div>
  );
}
