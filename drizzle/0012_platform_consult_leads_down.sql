-- Rollback for 0012_platform_consult_leads
-- 주의: 접수된 상담 리드(개인정보 포함)가 모두 삭제된다. 실행 전 건수 확인 + CSV 백업.
--   SELECT count(*) FROM consult_leads;
--   관리자 화면(/lead-admin)의 CSV 내보내기로 백업.

DROP INDEX IF EXISTS "idx_consult_leads_phone";
DROP INDEX IF EXISTS "idx_consult_leads_created";
DROP TABLE IF EXISTS "consult_leads";
