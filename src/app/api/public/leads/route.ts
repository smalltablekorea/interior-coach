import { NextRequest, NextResponse, after } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { consultLeads } from "@/lib/db/schema";
import { enforceApiRateLimit } from "@/lib/api/rate-limit";
import { err, serverError } from "@/lib/api/response";
import { leadSchema } from "@/lib/platform/lead-schema";
import { getPhotos } from "@/lib/platform/photos";
import { styleBySlug } from "@/lib/platform/taxonomy";
import { notifyNewLead } from "@/lib/platform/notify";

function clientIp(req: NextRequest) {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

/**
 * POST /api/public/leads — 소비자 상담 신청 접수 (로그인 불필요)
 * - 필수 동의(privacyAgreed) 없으면 저장하지 않는다
 * - 스팸 방지: IP당 분당 5회, 허니팟, 너무 빠른 제출
 * - 같은 번호 재신청은 막지 않고 저장한다(관리자 화면에서 중복 표시)
 */
export async function POST(request: NextRequest) {
  const gate = enforceApiRateLimit(`ip:${clientIp(request)}`, {
    bucket: "consult-lead",
    max: 5,
    windowMs: 60_000,
  });
  if (!gate.ok) return gate.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return err("요청을 처리할 수 없습니다");
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { success: false, error: first?.message || "입력값을 확인해 주세요", field: first?.path.join(".") },
      { status: 400 },
    );
  }
  const input = parsed.data;

  // 봇으로 판단되면 저장하지 않고 성공처럼 응답한다(재시도 유도 방지).
  const looksLikeBot =
    Boolean(input.website && input.website.trim() !== "") ||
    (typeof input.elapsedMs === "number" && input.elapsedMs < 1500);
  if (looksLikeBot) {
    return NextResponse.json({ success: true, id: null });
  }

  try {
    const known = new Set((await getPhotos()).map((p) => p.id));
    const moodboard = [...new Set(input.moodboard)].filter((id) => known.has(id));
    const sourcePhotoId = input.sourcePhotoId && known.has(input.sourcePhotoId) ? input.sourcePhotoId : null;
    const styleResult = input.styleResult && styleBySlug(input.styleResult) ? input.styleResult : null;
    const now = new Date();

    const origin = request.nextUrl.origin;
    const notifyPayload = {
      name: input.name,
      phone: input.phone,
      regionSido: input.regionSido,
      regionGu: input.regionGu,
      propertyType: input.propertyType ?? null,
      areaPyeong: input.areaPyeong,
      scope: input.scope,
      budget: input.budget,
      timing: input.timing,
      message: input.message,
      entryPoint: input.entryPoint,
      styleResult,
      moodboardCount: moodboard.length,
      estimateMin: input.estimateMin ?? null,
      estimateMax: input.estimateMax ?? null,
      utmSource: input.utm.source ?? null,
      utmCampaign: input.utm.campaign ?? null,
    };

    let created: { id: string };
    let prior = 0;
    try {
      [{ count: prior }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(consultLeads)
        .where(eq(consultLeads.phone, input.phone));

      [created] = await db
        .insert(consultLeads)
        .values({
          name: input.name,
          phone: input.phone,
          regionSido: input.regionSido,
          regionGu: input.regionGu,
          propertyType: input.propertyType ?? null,
          areaPyeong: input.areaPyeong,
          scope: input.scope,
          budget: input.budget,
          timing: input.timing,
          message: input.message,
          entryPoint: input.entryPoint,
          sourcePhotoId,
          styleResult,
          moodboard,
          estimateMin: input.estimateMin ?? null,
          estimateMax: input.estimateMax ?? null,
          utmSource: input.utm.source ?? null,
          utmMedium: input.utm.medium ?? null,
          utmCampaign: input.utm.campaign ?? null,
          utmTerm: input.utm.term ?? null,
          utmContent: input.utm.content ?? null,
          referrer: input.utm.referrer ?? null,
          landingPath: input.utm.landingPath ?? null,
          privacyAgreedAt: now,
          marketingAgreed: input.marketingAgreed,
          marketingAgreedAt: input.marketingAgreed ? now : null,
        })
        .returning({ id: consultLeads.id });
    } catch (dbError) {
      // DB에 저장하지 못한 경우(연결 불가·테이블 미생성 등): 알림 채널이 있으면 그쪽으로라도 전달해
      // 리드를 잃지 않는다. 그것도 안 되면 오류 화면 대신 안내 문구를 돌려준다.
      console.error("[lead] DB 저장 실패:", dbError);
      const delivered = await notifyNewLead(
        { ...notifyPayload, id: "DB 저장 실패 — 이 알림이 유일한 기록입니다", duplicate: false },
        `${origin}/lead-admin`,
      );
      if (delivered) return NextResponse.json({ success: true, id: null });
      return NextResponse.json(
        {
          success: false,
          error:
            "지금은 온라인 접수가 잠시 어렵습니다. 입력하신 내용은 저장되지 않았으니, 잠시 후 다시 신청해 주세요.",
        },
        { status: 503 },
      );
    }

    after(async () => {
      const sent = await notifyNewLead(
        { ...notifyPayload, id: created.id, duplicate: prior > 0 },
        `${origin}/lead-admin`,
      );
      if (sent) {
        await db
          .update(consultLeads)
          .set({ notifiedAt: new Date() })
          .where(eq(consultLeads.id, created.id))
          .catch((e) => console.error("[lead] notifiedAt 기록 실패:", e));
      }
    });

    return NextResponse.json({ success: true, id: created.id });
  } catch (e) {
    return serverError(e);
  }
}
