import { describe, it, expect, beforeEach, vi } from "vitest";
import { leadSchema } from "@/lib/platform/lead-schema";
import { quickEstimate } from "@/lib/platform/quick-estimate";
import { isPlatformPath } from "@/lib/platform/routes";
import { PHOTOS } from "@/lib/platform/photos";
import { STYLES, SPACES, AREAS } from "@/lib/platform/taxonomy";

const base = { name: "홍길동", phone: "010-1234-5678", regionSido: "서울", privacyAgreed: true };

describe("leadSchema (상담 신청 검증)", () => {
  it("필수값만으로 통과하고 휴대폰은 숫자만 남긴다", () => {
    const r = leadSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.phone).toBe("01012345678");
      expect(r.data.marketingAgreed).toBe(false);
      expect(r.data.entryPoint).toBe("direct");
    }
  });

  it("개인정보 동의가 없으면 거부한다", () => {
    expect(leadSchema.safeParse({ ...base, privacyAgreed: false }).success).toBe(false);
    expect(leadSchema.safeParse({ name: base.name, phone: base.phone, regionSido: "서울" }).success).toBe(false);
  });

  it("휴대폰이 아닌 번호는 거부한다", () => {
    expect(leadSchema.safeParse({ ...base, phone: "02-123-4567" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...base, phone: "010-12" }).success).toBe(false);
  });

  it("HTML 태그를 걷어낸다", () => {
    const r = leadSchema.safeParse({ ...base, name: "<b>홍길동</b>", message: "<script>x</script>안녕" });
    expect(r.success && r.data.name).toBe("홍길동");
    expect(r.success && r.data.message).toBe("x안녕");
  });

  it("목록에 없는 지역은 거부한다", () => {
    expect(leadSchema.safeParse({ ...base, regionSido: "평양" }).success).toBe(false);
  });
});

describe("quickEstimate (간편 견적)", () => {
  it("전체 리모델링은 하한 < 상한 범위를 준다", () => {
    const e = quickEstimate(32, ["full"])!;
    expect(e.min).toBeGreaterThan(0);
    expect(e.max).toBeGreaterThan(e.min);
  });

  it("부분 공사는 전체보다 작다", () => {
    const full = quickEstimate(32, ["full"])!;
    const kitchen = quickEstimate(32, ["kitchen"])!;
    expect(kitchen.max).toBeLessThan(full.min);
    expect(kitchen.includes).toEqual(["주방가구"]);
  });

  it("평형이 커지면 전체 견적도 커진다", () => {
    expect(quickEstimate(45, ["full"])!.min).toBeGreaterThan(quickEstimate(25, ["full"])!.min);
  });
});

describe("플랫폼 경로·데이터", () => {
  it("플랫폼 경로만 골라낸다", () => {
    expect(isPlatformPath("/ideas")).toBe(true);
    expect(isPlatformPath("/en/style/modern")).toBe(true);
    expect(isPlatformPath("/styleguide")).toBe(false);
    expect(isPlatformPath("/dashboard")).toBe(false);
    expect(isPlatformPath("/")).toBe(false);
  });

  it("사진은 120장 이상이고 출처·작가·라이선스·분류가 모두 있다", () => {
    expect(PHOTOS.length).toBeGreaterThanOrEqual(120);
    const styles = new Set(STYLES.map((s) => s.slug));
    const spaces = new Set(SPACES.map((s) => s.slug));
    const allowed = /^(CC0 1\.0|Public Domain Mark 1\.0|CC BY( \d\.\d)?|Unsplash License|Pexels License)$/;
    for (const p of PHOTOS) {
      expect(p.sourceUrl).toMatch(/^https:\/\//);
      expect(p.author.length).toBeGreaterThan(0);
      expect(p.license).toMatch(allowed);
      expect(p.licenseUrl).toMatch(/^https:\/\//);
      expect(styles.has(p.style)).toBe(true);
      expect(spaces.has(p.space)).toBe(true);
      expect(p.variants.length).toBeGreaterThan(0);
    }
    expect(new Set(PHOTOS.map((p) => p.id)).size).toBe(PHOTOS.length);
    expect(new Set(PHOTOS.map((p) => p.style)).size).toBe(8);
    expect(new Set(PHOTOS.map((p) => p.space)).size).toBe(6);
  });

  it("지역 슬러그는 겹치지 않는다", () => {
    expect(new Set(AREAS.map((a) => a.slug)).size).toBe(AREAS.length);
  });
});

describe("리드 관리자 인증", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("비밀번호가 없거나 짧으면 열리지 않는다", async () => {
    vi.stubEnv("LEAD_ADMIN_PASSWORD", "short");
    const m = await import("@/lib/platform/admin-auth");
    expect(m.leadAdminConfigured()).toBe(false);
    expect(m.checkLeadAdminPassword("short")).toBe(false);
    expect(m.issueLeadAdminToken()).toBeNull();
  });

  it("맞는 비밀번호로만 토큰이 발급·검증된다", async () => {
    vi.stubEnv("LEAD_ADMIN_PASSWORD", "correct-horse-battery");
    const m = await import("@/lib/platform/admin-auth");
    expect(m.checkLeadAdminPassword("wrong")).toBe(false);
    expect(m.checkLeadAdminPassword("correct-horse-battery")).toBe(true);
    const { token } = m.issueLeadAdminToken()!;
    expect(m.verifyLeadAdminToken(token)).toBe(true);
    expect(m.verifyLeadAdminToken(token + "0")).toBe(false);
    expect(m.verifyLeadAdminToken(`${Date.now() - 1000}.${token.split(".")[1]}`)).toBe(false);
    expect(m.verifyLeadAdminToken(undefined)).toBe(false);
  });
});
