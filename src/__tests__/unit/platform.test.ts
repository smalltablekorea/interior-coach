import { describe, it, expect, beforeEach, vi } from "vitest";
import { leadSchema } from "@/lib/platform/lead-schema";
import { quickEstimate } from "@/lib/platform/quick-estimate";
import { isPlatformPath } from "@/lib/platform/routes";
import staticPhotos from "../../../data/photos.json";
import { filterPhotos, mixedFeed, safeHttpUrl, sourceLabel, type Photo } from "@/lib/platform/photo-types";
import { photoMetaSchema } from "@/lib/platform/photo-schema";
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

  it("저장소에 등록된 사진(data/photos.json)은 분류·크기·파일 주소가 올바르다", () => {
    const styles = new Set(STYLES.map((s) => s.slug));
    const spaces = new Set(SPACES.map((s) => s.slug));
    for (const p of staticPhotos as unknown as Photo[]) {
      expect(styles.has(p.style)).toBe(true);
      expect(spaces.has(p.space)).toBe(true);
      expect(p.width).toBeGreaterThan(0);
      expect(p.height).toBeGreaterThan(0);
      expect(p.variants.length).toBeGreaterThan(0);
      for (const v of p.variants) expect(v.url).toMatch(/^\/platform-photos\/[a-z0-9-]+\.webp$/);
      if (p.sourceUrl) expect(p.sourceUrl).toMatch(/^https?:\/\//);
    }
    const ids = (staticPhotos as unknown as Photo[]).map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("사진이 한 장도 없어도 피드·필터가 빈 배열을 돌려준다", () => {
    expect(mixedFeed([])).toEqual([]);
    expect(filterPhotos([], "modern", "living")).toEqual([]);
  });

  it("출처 링크는 http(s) 주소만 받는다", () => {
    expect(safeHttpUrl("https://www.behance.net/gallery/1/x")).toBe("https://www.behance.net/gallery/1/x");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("")).toBeNull();
    expect(sourceLabel("https://www.behance.net/gallery/1/x")).toBe("Behance");
    const ok = photoMetaSchema.safeParse({ style: "modern", space: "living", sourceUrl: "javascript:alert(1)" });
    expect(ok.success).toBe(false);
    const min = photoMetaSchema.safeParse({ style: "modern", space: "living" });
    expect(min.success && min.data.permissionConfirmed).toBe(false);
    expect(photoMetaSchema.safeParse({ style: "x", space: "living" }).success).toBe(false);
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
