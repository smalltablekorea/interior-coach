-- Rollback for 0013_platform_photos
-- 주의: 사진 목록(태그·출처·작가)이 모두 삭제된다. Vercel Blob 의 이미지 파일은 지워지지 않으므로
--   필요하면 먼저 관리자 화면(/lead-admin/photos)에서 사진을 삭제하거나 Blob 대시보드에서 정리한다.
--   SELECT count(*) FROM platform_photos;

DROP INDEX IF EXISTS "idx_platform_photos_status_created";
DROP TABLE IF EXISTS "platform_photos";
