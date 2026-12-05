-- 플랫폼 갤러리 사진 — 대표가 관리자 화면에서 직접 올린 사진 목록
-- 이미지 파일은 Vercel Blob 에 두고, 여기에는 태그·출처·작가·공개 상태와 리사이즈본 주소를 둔다.

CREATE TABLE IF NOT EXISTS "platform_photos" (
  "id" UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "style" TEXT NOT NULL,
  "space" TEXT NOT NULL,
  "title" TEXT,
  "source_url" TEXT,
  "author" TEXT,
  "permission_confirmed" BOOLEAN NOT NULL DEFAULT false,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "variants" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'published',
  "created_at" TIMESTAMP NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "platform_photos_status_chk" CHECK ("status" IN ('published','hidden'))
);

-- 공개 사진 최신순 조회
CREATE INDEX IF NOT EXISTS "idx_platform_photos_status_created"
  ON "platform_photos"("status", "created_at" DESC);
