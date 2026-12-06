import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { platformPhotos } from "@/lib/db/schema";
import { isLeadAdmin } from "@/lib/platform/admin-auth";
import { photoMetaSchema } from "@/lib/platform/photo-schema";
import {
  MAX_UPLOAD_BYTES,
  processPhoto,
  removePhotoFiles,
  storageMode,
  storePhotoFiles,
} from "@/lib/platform/photo-storage";

export const runtime = "nodejs";
export const maxDuration = 60;

const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

/**
 * POST /api/public/lead-admin/photos — 사진 한 장 올리기 (관리자 쿠키 필요)
 * multipart/form-data: file, style, space, title?, sourceUrl?, author?, permissionConfirmed?
 * 여러 장은 화면에서 한 장씩 차례로 보낸다(요청 크기 제한 때문).
 */
export async function POST(request: NextRequest) {
  if (!(await isLeadAdmin())) return fail("로그인이 필요합니다", 401);
  if (storageMode() === "none") {
    return fail("사진 저장소(BLOB_READ_WRITE_TOKEN)가 설정되지 않아 올릴 수 없습니다", 503);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("요청을 읽을 수 없습니다. 파일이 너무 크지 않은지 확인해 주세요", 413);
  }

  const file = form.get("file");
  if (!(file instanceof File)) return fail("사진 파일이 없습니다");
  if (file.size > MAX_UPLOAD_BYTES) return fail("파일이 너무 큽니다 (12MB 이하)", 413);
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) {
    return fail("JPG, PNG, WebP 사진만 올릴 수 있습니다");
  }

  const parsed = photoMetaSchema.safeParse({
    style: form.get("style"),
    space: form.get("space"),
    title: form.get("title"),
    sourceUrl: form.get("sourceUrl"),
    author: form.get("author"),
    permissionConfirmed: form.get("permissionConfirmed"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "입력값을 확인해 주세요");
  const meta = parsed.data;

  let processed;
  try {
    processed = await processPhoto(Buffer.from(await file.arrayBuffer()));
  } catch (e) {
    return fail(`이미지를 처리하지 못했습니다: ${(e as Error).message}`);
  }

  const id = randomUUID();
  let variants: { w: number; url: string }[] = [];
  try {
    variants = await storePhotoFiles(id, processed.files);
  } catch (e) {
    console.error("[photos] 저장소 업로드 실패:", e);
    return fail("사진 저장소에 올리지 못했습니다. 잠시 후 다시 시도해 주세요", 502);
  }

  try {
    await db.insert(platformPhotos).values({
      id,
      style: meta.style,
      space: meta.space,
      title: meta.title,
      sourceUrl: meta.sourceUrl,
      author: meta.author,
      permissionConfirmed: meta.permissionConfirmed,
      width: processed.width,
      height: processed.height,
      variants,
    });
  } catch (e) {
    // 목록에 못 넣었으면 방금 올린 파일도 치운다(주인 없는 파일 방지).
    console.error("[photos] DB 등록 실패:", e);
    await removePhotoFiles(variants);
    return fail(
      "사진 목록(DB)에 등록하지 못했습니다. platform_photos 테이블 마이그레이션(drizzle/0013)을 확인해 주세요",
      503,
    );
  }

  return NextResponse.json({ success: true, id, width: processed.width, height: processed.height });
}
