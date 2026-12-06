import { NextResponse } from "next/server";
import { LEAD_ADMIN_COOKIE } from "@/lib/platform/admin-auth";

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(LEAD_ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
