import { NextResponse } from "next/server";
import { isLeadAdmin } from "@/lib/platform/admin-auth";
import { listLeads } from "@/lib/platform/leads-query";
import { formatPhone, leadStatusLabel } from "@/lib/platform/lead-schema";
import {
  ENTRY_LABEL,
  budgetLabel,
  propertyLabel,
  scopeLabel,
  styleBySlug,
  timingLabel,
} from "@/lib/platform/taxonomy";

/** 수식 주입(=,+,-,@ 로 시작하는 셀) 방지 + CSV 이스케이프 */
function cell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const kst = (d: Date | null) =>
  d ? new Date(d).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", hour12: false }) : "";

/** GET /api/public/lead-admin/export — 리드 전체 CSV (관리자 쿠키 필요, Excel 한글 호환 BOM 포함) */
export async function GET() {
  if (!(await isLeadAdmin())) {
    return NextResponse.json({ success: false, error: "로그인이 필요합니다" }, { status: 401 });
  }
  const rows = await listLeads(10_000);
  const header = [
    "접수일시", "상태", "이름", "휴대폰", "같은 번호 접수 수", "시/도", "시/구", "유형", "평형", "공사범위",
    "예산대", "희망 시기", "메모(고객)", "유입 화면", "본 사진", "스타일 테스트 결과", "무드보드 사진 수",
    "무드보드 사진 ID", "간편견적 하한(만원)", "간편견적 상한(만원)", "utm_source", "utm_medium",
    "utm_campaign", "utm_term", "utm_content", "referrer", "첫 방문 경로", "개인정보 동의일시",
    "마케팅 수신 동의", "관리자 메모", "ID",
  ];
  const lines = rows.map((r) =>
    [
      kst(r.createdAt), leadStatusLabel(r.status), r.name, formatPhone(r.phone), r.phoneCount, r.regionSido,
      r.regionGu, propertyLabel(r.propertyType), r.areaPyeong, r.scope.map(scopeLabel).join(", "),
      budgetLabel(r.budget), timingLabel(r.timing), r.message, ENTRY_LABEL[r.entryPoint] ?? r.entryPoint,
      r.sourcePhotoId, r.styleResult ? styleBySlug(r.styleResult)?.name ?? r.styleResult : "",
      r.moodboard.length, r.moodboard.join(" "), r.estimateMin, r.estimateMax, r.utmSource, r.utmMedium,
      r.utmCampaign, r.utmTerm, r.utmContent, r.referrer, r.landingPath, kst(r.privacyAgreedAt),
      r.marketingAgreed ? "동의" : "미동의", r.memo, r.id,
    ]
      .map(cell)
      .join(","),
  );
  const csv = "﻿" + [header.map(cell).join(","), ...lines].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="consult-leads-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
