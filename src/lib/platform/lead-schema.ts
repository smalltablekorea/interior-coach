import { z } from "zod";
import { ENTRY_POINTS, SIDO } from "./taxonomy";

const strip = (s: string) => s.replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim();
const text = (max: number) =>
  z
    .string()
    .max(max * 2)
    .transform((s) => strip(s).slice(0, max));
const optText = (max: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((s) => (s ? strip(s).slice(0, max) || null : null));

/** 휴대폰: 010/011/016/017/018/019 + 7~8자리. 숫자만 남겨 저장. */
export const MOBILE_RE = /^01[016789]\d{7,8}$/;
export const normalizePhone = (s: string) => s.replace(/[^0-9]/g, "");

export const leadSchema = z.object({
  name: text(40).refine((s) => s.length >= 2, "이름을 2자 이상 입력해 주세요"),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((s) => MOBILE_RE.test(s), "휴대폰 번호를 확인해 주세요"),
  regionSido: z.enum(SIDO, { message: "지역(시/도)을 선택해 주세요" }),
  regionGu: optText(30),
  propertyType: z.enum(["residential", "commercial"]).nullable().optional(),
  areaPyeong: z
    .union([z.number(), z.null(), z.undefined()])
    .transform((n) => (typeof n === "number" && Number.isFinite(n) ? Math.round(n) : null))
    .refine((n) => n === null || (n >= 1 && n <= 2000), "평형을 확인해 주세요"),
  scope: z.array(z.string().max(30)).max(10).default([]),
  budget: optText(30),
  timing: optText(30),
  message: optText(500),
  entryPoint: z.enum(ENTRY_POINTS).default("direct"),
  sourcePhotoId: optText(40),
  styleResult: optText(30),
  moodboard: z.array(z.string().max(40)).max(60).default([]),
  estimateMin: z.number().int().min(0).max(1_000_000).nullable().optional(),
  estimateMax: z.number().int().min(0).max(1_000_000).nullable().optional(),
  utm: z
    .object({
      source: optText(100),
      medium: optText(100),
      campaign: optText(100),
      term: optText(100),
      content: optText(100),
      referrer: optText(300),
      landingPath: optText(300),
    })
    .partial()
    .default({}),
  /** 필수 동의 — true 가 아니면 저장하지 않는다 */
  privacyAgreed: z.literal(true, { message: "개인정보 수집·이용에 동의해 주세요" }),
  /** 선택 동의 */
  marketingAgreed: z.boolean().default(false),
  /** 스팸 방지: 사람에게 보이지 않는 필드. 값이 있으면 봇. */
  website: z.string().max(200).optional(),
  /** 스팸 방지: 폼이 화면에 뜬 뒤 제출까지 걸린 시간(ms) */
  elapsedMs: z.number().optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;

export const LEAD_STATUSES = [
  { value: "new", label: "신규" },
  { value: "contacted", label: "연락 완료" },
  { value: "consulting", label: "상담 중" },
  { value: "contracted", label: "계약" },
  { value: "closed", label: "종료" },
] as const;

export const leadStatusLabel = (v: string) => LEAD_STATUSES.find((s) => s.value === v)?.label ?? v;

export function formatPhone(p: string) {
  if (p.length === 11) return `${p.slice(0, 3)}-${p.slice(3, 7)}-${p.slice(7)}`;
  if (p.length === 10) return `${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}`;
  return p;
}
