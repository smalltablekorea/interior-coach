import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { platformPhotos } from "@/lib/db/schema";
import { isLeadAdmin } from "@/lib/platform/admin-auth";
import { photoPatchSchema } from "@/lib/platform/photo-schema";
import { removePhotoFiles } from "@/lib/platform/photo-storage";

export const runtime = "nodejs";

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });
type Ctx = { params: Promise<{ id: string }> };

async function guard(ctx: Ctx) {
  if (!(await isLeadAdmin())) return { error: fail("로그인이 필요합니다", 401) };
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return { error: fail("잘못된 ID") };
  return { id };
}

/** PATCH — 태그·제목·출처·작가·허락 여부·공개/숨김 수정 */
export async function PATCH(request: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.error) return g.error;
  const parsed = photoPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "입력값을 확인해 주세요");
  const updated = await db
    .update(platformPhotos)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(platformPhotos.id, g.id))
    .returning({ id: platformPhotos.id });
  if (updated.length === 0) return fail("사진을 찾을 수 없습니다", 404);
  return NextResponse.json({ success: true });
}

/** DELETE — 목록에서 지우고 보관된 이미지 파일도 지운다 */
export async function DELETE(_request: NextRequest, ctx: Ctx) {
  const g = await guard(ctx);
  if (g.error) return g.error;
  const deleted = await db
    .delete(platformPhotos)
    .where(eq(platformPhotos.id, g.id))
    .returning({ variants: platformPhotos.variants });
  if (deleted.length === 0) return fail("사진을 찾을 수 없습니다", 404);
  await removePhotoFiles(deleted[0].variants);
  return NextResponse.json({ success: true });
}
