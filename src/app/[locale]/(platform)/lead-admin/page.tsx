import { Download } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LeadAdminLogin, LeadAdminLogout, LeadStatusSelect } from "@/components/platform/LeadAdminClient";
import { isLeadAdmin, leadAdminConfigured } from "@/lib/platform/admin-auth";
import { formatPhone } from "@/lib/platform/lead-schema";
import { listLeads, type LeadRow } from "@/lib/platform/leads-query";
import { notifyChannels } from "@/lib/platform/notify";
import { platformMetadata } from "@/lib/platform/seo";
import {
  ENTRY_LABEL,
  budgetLabel,
  propertyLabel,
  scopeLabel,
  styleBySlug,
  timingLabel,
} from "@/lib/platform/taxonomy";

export const metadata = platformMetadata({
  title: "상담 리드 관리",
  description: "상담 신청 목록",
  path: "/lead-admin",
  noindex: true,
});

const kst = (d: Date) =>
  new Date(d).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

function LeadCard({ lead }: { lead: LeadRow }) {
  const style = lead.styleResult ? styleBySlug(lead.styleResult)?.name : null;
  const utm = [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" / ");
  const facts: [string, string][] = [
    ["지역", [lead.regionSido, lead.regionGu].filter(Boolean).join(" ")],
    ["유형·평형", [propertyLabel(lead.propertyType), lead.areaPyeong ? `${lead.areaPyeong}평` : ""].filter(Boolean).join(" · ") || "-"],
    ["공사범위", lead.scope.map(scopeLabel).join(", ") || "-"],
    ["예산·시기", [budgetLabel(lead.budget), timingLabel(lead.timing)].filter(Boolean).join(" · ") || "-"],
    ["유입 화면", ENTRY_LABEL[lead.entryPoint] ?? lead.entryPoint],
  ];
  if (style) facts.push(["스타일", style]);
  if (lead.estimateMin && lead.estimateMax)
    facts.push(["간편 견적", `${lead.estimateMin.toLocaleString()}만~${lead.estimateMax.toLocaleString()}만 원`]);
  if (utm) facts.push(["UTM", utm]);
  if (lead.referrer) facts.push(["Referrer", lead.referrer]);
  if (lead.message) facts.push(["남긴 말", lead.message]);

  const photoIds = [...new Set([lead.sourcePhotoId, ...lead.moodboard].filter((x): x is string => Boolean(x)))];

  return (
    <li className="rounded-2xl border border-[var(--p-line)] bg-white p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-base font-extrabold">{lead.name}</span>
        <a href={`tel:${lead.phone}`} className="font-en text-base font-bold text-[var(--p-primary)] underline">
          {formatPhone(lead.phone)}
        </a>
        {lead.phoneCount > 1 && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
            같은 번호 {lead.phoneCount}건
          </span>
        )}
        {lead.marketingAgreed && (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">마케팅 동의</span>
        )}
        <span className="ml-auto text-xs text-[var(--p-muted)]">{kst(lead.createdAt)}</span>
        <LeadStatusSelect id={lead.id} status={lead.status} name={lead.name} />
      </div>
      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-[72px] shrink-0 text-[var(--p-muted)]">{k}</dt>
            <dd className="min-w-0 break-words text-[var(--p-ink)]">{v}</dd>
          </div>
        ))}
      </dl>
      {photoIds.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-[var(--p-muted)]">
            {lead.moodboard.length > 0 ? `무드보드 ${lead.moodboard.length}장` : "본 사진"}
          </span>
          {photoIds.slice(0, 12).map((pid, i) => (
            <Link
              key={pid}
              href={`/photo/${pid}`}
              target="_blank"
              className="rounded-md bg-[var(--p-surface)] px-2 py-1 text-xs font-semibold text-[var(--p-primary)] underline"
            >
              사진 {i + 1}
            </Link>
          ))}
          {photoIds.length > 12 && <span className="text-xs text-[var(--p-muted)]">외 {photoIds.length - 12}장</span>}
        </p>
      )}
    </li>
  );
}

export default async function LeadAdminPage() {
  if (!leadAdminConfigured()) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-10">
        <h1 className="text-2xl font-extrabold">상담 리드 관리</h1>
        <p className="mt-4 rounded-2xl bg-[var(--p-surface)] p-5 text-sm leading-relaxed text-[var(--p-body)]">
          관리자 비밀번호가 아직 설정되지 않았습니다. 배포 환경변수에 <code className="font-bold">LEAD_ADMIN_PASSWORD</code>
          (8자 이상)를 추가한 뒤 다시 배포하면 이 화면이 열립니다.
        </p>
      </div>
    );
  }

  if (!(await isLeadAdmin())) {
    return (
      <div className="px-4 pt-10">
        <h1 className="mb-6 text-center text-2xl font-extrabold">상담 리드 관리</h1>
        <LeadAdminLogin />
      </div>
    );
  }

  let leads: LeadRow[] = [];
  let loadError = "";
  try {
    leads = await listLeads();
  } catch (e) {
    console.error("[lead-admin] 목록 조회 실패:", e);
    loadError = "리드 목록을 불러오지 못했습니다. consult_leads 테이블 마이그레이션(drizzle/0012)이 적용됐는지 확인해 주세요.";
  }
  const channels = notifyChannels();
  const today = new Date().toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
  const todayCount = leads.filter(
    (l) => new Date(l.createdAt).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" }) === today,
  ).length;
  const newCount = leads.filter((l) => l.status === "new").length;
  const onChannels = [channels.email && "이메일", channels.slack && "Slack", channels.webhook && "웹훅"].filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 md:pt-10">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">상담 리드 관리</h1>
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {/* 파일 다운로드라 클라이언트 라우팅(Link)이 아닌 일반 링크를 쓴다 */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/api/public/lead-admin/export" className="p-btn p-btn-dark !min-h-[44px] text-sm">
            <Download size={16} aria-hidden />
            CSV 내보내기
          </a>
          <Link href="/lead-admin/photos" className="p-btn p-btn-ghost !min-h-[44px] text-sm">
            사진 관리
          </Link>
          <LeadAdminLogout />
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        {[
          ["전체", leads.length],
          ["오늘 접수", todayCount],
          ["신규(미연락)", newCount],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-[var(--p-surface)] p-4">
            <dt className="text-xs font-semibold text-[var(--p-muted)]">{k}</dt>
            <dd className="font-en mt-1 text-2xl font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-[var(--p-muted)]">
        신규 리드 알림: {onChannels.length ? onChannels.join(", ") + " 켜짐" : "설정된 채널 없음 (환경변수 LEAD_NOTIFY_* 참고)"}
      </p>
      {loadError && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-medium text-[var(--p-danger)]">
          {loadError}
        </p>
      )}
      {!loadError && leads.length === 0 && (
        <p className="mt-6 rounded-2xl bg-[var(--p-surface)] p-8 text-center text-sm text-[var(--p-muted)]">
          아직 접수된 상담이 없습니다.
        </p>
      )}
      <ul className="mt-5 space-y-3">
        {leads.map((l) => (
          <LeadCard key={l.id} lead={l} />
        ))}
      </ul>
    </div>
  );
}
