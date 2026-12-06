-- 플랫폼(영감·스타일 탐색) 소비자 상담 리드
-- 무드보드·스타일 테스트·간편 견적·사진 상세에서 들어오는 상담 신청을 저장한다.
-- 개인정보 수집·이용 동의 시각(privacy_agreed_at)은 필수.

CREATE TABLE IF NOT EXISTS "consult_leads" (
  "id" UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "region_sido" TEXT NOT NULL,
  "region_gu" TEXT,
  "property_type" TEXT,
  "area_pyeong" INTEGER,
  "scope" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "budget" TEXT,
  "timing" TEXT,
  "message" TEXT,
  "entry_point" TEXT NOT NULL DEFAULT 'direct',
  "source_photo_id" TEXT,
  "style_result" TEXT,
  "moodboard" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "estimate_min" INTEGER,
  "estimate_max" INTEGER,
  "utm_source" TEXT,
  "utm_medium" TEXT,
  "utm_campaign" TEXT,
  "utm_term" TEXT,
  "utm_content" TEXT,
  "referrer" TEXT,
  "landing_path" TEXT,
  "privacy_agreed_at" TIMESTAMP NOT NULL,
  "marketing_agreed" BOOLEAN NOT NULL DEFAULT false,
  "marketing_agreed_at" TIMESTAMP,
  "status" TEXT NOT NULL DEFAULT 'new',
  "memo" TEXT,
  "notified_at" TIMESTAMP,
  "created_at" TIMESTAMP NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
  CONSTRAINT "consult_leads_property_type_chk"
    CHECK ("property_type" IS NULL OR "property_type" IN ('residential','commercial')),
  CONSTRAINT "consult_leads_status_chk"
    CHECK ("status" IN ('new','contacted','consulting','contracted','closed'))
);

-- 관리자 목록(최신순)
CREATE INDEX IF NOT EXISTS "idx_consult_leads_created"
  ON "consult_leads"("created_at" DESC);

-- 같은 번호 중복 표시용
CREATE INDEX IF NOT EXISTS "idx_consult_leads_phone"
  ON "consult_leads"("phone");
