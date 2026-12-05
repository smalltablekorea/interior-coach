import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { consultLeads } from "@/lib/db/schema";
import { isLeadAdmin } from "@/lib/platform/admin-auth";
import { LEAD_STATUSES } from "@/lib/platform/lead-schema";

const patchSchema = z.object({
  status: z.enum(LEAD_STATUSES.map((s) => s.value) as [string, ...string[]]).optional(),
  memo: z.string().max(1000).optional(),
});

/** PATCH /api/public/lead-admin/leads/{id} — 상태·메모 수정 (관리자 쿠키 필요) */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isLeadAdmin())) {
    return NextResponse.json({ success: false, error: "로그인이 필요합니다" }, { status: 401 });
  }
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ success: false, error: "잘못된 ID" }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "입력값을 확인해 주세요" }, { status: 400 });
  }
  const updated = await db
    .update(consultLeads)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(consultLeads.id, id))
    .returning({ id: consultLeads.id });
  if (updated.length === 0) {
    return NextResponse.json({ success: false, error: "리드를 찾을 수 없습니다" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
