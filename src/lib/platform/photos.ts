// 갤러리 사진 읽기 — 대표가 직접 올린 사진만 쓴다. 자동 수집·크롤링 경로는 없다.
//   1) 관리자 화면에서 올린 사진: DB(platform_photos) + Vercel Blob
//   2) photos/inbox 스크립트로 등록한 사진: data/photos.json + public/platform-photos/
// DB를 쓸 수 없으면 2)만으로 동작하고, 둘 다 비어 있으면 화면은 빈 상태를 보여 준다.
import { cache } from "react";
import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { platformPhotos } from "@/lib/db/schema";
import staticPhotos from "../../../data/photos.json";
import type { Photo } from "./photo-types";

export * from "./photo-types";

export type PhotoRow = typeof platformPhotos.$inferSelect;

export function rowToPhoto(r: PhotoRow): Photo {
  return {
    id: r.id,
    origin: "upload",
    style: r.style,
    space: r.space,
    title: r.title,
    sourceUrl: r.sourceUrl,
    author: r.author,
    permissionConfirmed: r.permissionConfirmed,
    width: r.width,
    height: r.height,
    variants: r.variants,
  };
}

const STATIC = (staticPhotos as unknown as Photo[]).map((p) => ({ ...p, origin: "inbox" as const }));

/** 공개 상태인 사진 전부(최신 업로드 먼저). 요청 한 번에 DB는 한 번만 읽는다. */
export const getPhotos = cache(async (): Promise<Photo[]> => {
  let uploaded: Photo[] = [];
  if (process.env.DATABASE_URL) {
    try {
      const rows = await db
        .select()
        .from(platformPhotos)
        .where(eq(platformPhotos.status, "published"))
        .orderBy(desc(platformPhotos.createdAt));
      uploaded = rows.map(rowToPhoto);
    } catch (e) {
      // DB 연결 불가·테이블 미생성이어도 화면은 떠야 한다.
      console.error("[photos] DB 사진 목록을 읽지 못했습니다:", (e as Error).message);
    }
  }
  return [...uploaded, ...STATIC];
});

export async function getPhoto(id: string) {
  return (await getPhotos()).find((p) => p.id === id);
}

/** 관리자 화면용 — 숨김 포함 전체 */
export async function listAllPhotoRows(): Promise<PhotoRow[]> {
  return db.select().from(platformPhotos).orderBy(desc(platformPhotos.createdAt));
}

export function staticPhotoCount() {
  return STATIC.length;
}
