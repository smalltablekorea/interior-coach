import StyleTest, { type TestRound } from "@/components/platform/StyleTest";
import EmptyPhotos from "@/components/platform/EmptyPhotos";
import { getPhotos, toLite, type Photo } from "@/lib/platform/photos";
import { platformMetadata } from "@/lib/platform/seo";
import { SPACES, STYLES } from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "1분 인테리어 스타일 테스트",
  description: "사진 몇 장만 고르면 내 인테리어 스타일을 알려 드립니다. 모던·미니멀·재팬디·북유럽 등 8가지 스타일 중 나에게 맞는 분위기를 찾아보세요.",
  path: "/style-test",
  ogTitle: "1분 인테리어 스타일 테스트",
  ogSub: "사진 6장으로 찾는 내 취향",
});

// 6라운드 × 4장. 스타일 8종이 각각 3번씩, 서로 다른 조합으로 나오도록 짠 배치.
const ROUND_STYLES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 2, 4, 6],
  [1, 3, 5, 7],
  [0, 3, 5, 6],
  [1, 2, 4, 7],
];
const ROUND_SPACES = ["living", "kitchen", "bedroom", "bathroom", "living", "entry"];

/** 테스트가 의미 있으려면 최소 이만큼의 질문이 만들어져야 한다. */
const MIN_ROUNDS = 4;

function buildRounds(PHOTOS: Photo[]): TestRound[] {
  const used = new Set<string>();
  return ROUND_STYLES.map((styleIdx, r) => {
    const space = SPACES.find((s) => s.slug === ROUND_SPACES[r])!;
    const options = styleIdx
      .map((i) => {
        const style = STYLES[i].slug;
        const pool = PHOTOS.filter((p) => p.style === style && !used.has(p.id));
        const pick = pool.find((p) => p.space === space.slug) ?? pool[0];
        if (pick) used.add(pick.id);
        return pick;
      })
      .filter((p): p is Photo => Boolean(p))
      .map(toLite);
    return { space: space.slug, spaceName: space.name, options };
  }).filter((r) => r.options.length >= 2);
}

export default async function StyleTestPage() {
  const rounds = buildRounds(await getPhotos());
  const ready = rounds.length >= MIN_ROUNDS;
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 md:pt-10">
      <h1 className="text-2xl font-extrabold md:text-3xl">1분 인테리어 스타일 테스트</h1>
      {ready ? (
        <>
          <p className="mb-6 mt-2 text-sm text-[var(--p-muted)]">
            정답은 없습니다. 고민하지 말고 먼저 눈이 가는 사진을 골라 주세요.
          </p>
          <StyleTest rounds={rounds} />
        </>
      ) : (
        <div className="mt-6">
          <EmptyPhotos
            title="스타일 테스트를 준비하고 있습니다"
            body="테스트에 쓸 사진을 고르는 중입니다. 그동안 8가지 스타일 설명을 살펴보시거나, 원하는 분위기를 말씀해 주시면 상담으로 안내해 드립니다."
            consultHref="/consult?from=style-test"
          />
        </div>
      )}
    </div>
  );
}
