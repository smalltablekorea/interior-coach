import { z } from "zod";
import { SPACES, STYLES } from "./taxonomy";
import { safeHttpUrl } from "./photo-types";

const strip = (s: string) => s.replace(/<[^>]*>/g, "").replace(/[<>]/g, "").trim();
const optText = (max: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((s) => (s ? strip(s).slice(0, max) || null : null));

const styleSlugs = STYLES.map((s) => s.slug) as [string, ...string[]];
const spaceSlugs = SPACES.map((s) => s.slug) as [string, ...string[]];

/** 사진에 붙는 정보 — 스타일·공간은 필수, 나머지는 선택 */
export const photoMetaSchema = z.object({
  style: z.enum(styleSlugs, { message: "스타일을 선택해 주세요" }),
  space: z.enum(spaceSlugs, { message: "공간을 선택해 주세요" }),
  title: optText(80),
  sourceUrl: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((s) => (s && s.trim() ? s.trim() : null))
    .refine((s) => s === null || safeHttpUrl(s) !== null, "출처 링크는 http(s) 주소여야 합니다")
    .transform((s) => safeHttpUrl(s)),
  author: optText(60),
  permissionConfirmed: z
    .union([z.boolean(), z.string(), z.null(), z.undefined()])
    .transform((v) => v === true || v === "true" || v === "on" || v === "1"),
});

export const photoPatchSchema = photoMetaSchema.partial().extend({
  status: z.enum(["published", "hidden"]).optional(),
});

export type PhotoMeta = z.infer<typeof photoMetaSchema>;
