import { NextRequest, NextResponse } from "next/server";
import { enforceApiRateLimit } from "@/lib/api/rate-limit";
import {
  LEAD_ADMIN_COOKIE,
  checkLeadAdminPassword,
  issueLeadAdminToken,
  leadAdminConfigured,
} from "@/lib/platform/admin-auth";

/** POST /api/public/lead-admin/login — 비밀번호 확인 후 12시간 세션 쿠키 발급 */
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const gate = enforceApiRateLimit(`ip:${ip}`, { bucket: "lead-admin-login", max: 5, windowMs: 60_000 });
  if (!gate.ok) return gate.response;

  if (!leadAdminConfigured()) {
    return NextResponse.json(
      { success: false, error: "관리자 비밀번호(LEAD_ADMIN_PASSWORD)가 설정되지 않았습니다" },
      { status: 503 },
    );
  }

  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!checkLeadAdminPassword(password)) {
    return NextResponse.json({ success: false, error: "비밀번호가 올바르지 않습니다" }, { status: 401 });
  }

  const issued = issueLeadAdminToken()!;
  const res = NextResponse.json({ success: true });
  res.cookies.set(LEAD_ADMIN_COOKIE, issued.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: issued.maxAge,
  });
  return res;
}
