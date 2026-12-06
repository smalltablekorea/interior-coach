// 신규 상담 리드 알림 — 설정된 채널로만 보낸다. 비밀값은 전부 환경변수.
//
//   LEAD_NOTIFY_EMAIL              받는 이메일(쉼표로 여러 개). RESEND_API_KEY 필요.
//   LEAD_NOTIFY_SLACK_WEBHOOK_URL  Slack Incoming Webhook URL
//   LEAD_NOTIFY_WEBHOOK_URL        임의 웹훅(JSON POST). 카카오워크·Make·Zapier 등 연결용.
//
// 하나도 설정되지 않으면 아무것도 보내지 않는다(리드는 DB에 그대로 저장됨).
import { Resend } from "resend";
import { ENTRY_LABEL, budgetLabel, propertyLabel, scopeLabel, styleBySlug, timingLabel } from "./taxonomy";
import { formatPhone } from "./lead-schema";

export interface LeadForNotify {
  id: string;
  name: string;
  phone: string;
  regionSido: string;
  regionGu: string | null;
  propertyType: string | null;
  areaPyeong: number | null;
  scope: string[];
  budget: string | null;
  timing: string | null;
  message: string | null;
  entryPoint: string;
  styleResult: string | null;
  moodboardCount: number;
  estimateMin: number | null;
  estimateMax: number | null;
  utmSource: string | null;
  utmCampaign: string | null;
  duplicate: boolean;
}

function lines(lead: LeadForNotify): [string, string][] {
  const rows: [string, string][] = [
    ["이름", lead.name],
    ["휴대폰", formatPhone(lead.phone) + (lead.duplicate ? " (같은 번호 재신청)" : "")],
    ["지역", [lead.regionSido, lead.regionGu].filter(Boolean).join(" ")],
    ["유형", propertyLabel(lead.propertyType) || "-"],
    ["평형", lead.areaPyeong ? `${lead.areaPyeong}평` : "-"],
    ["공사범위", lead.scope.map(scopeLabel).join(", ") || "-"],
    ["예산대", budgetLabel(lead.budget) || "-"],
    ["희망 시기", timingLabel(lead.timing) || "-"],
    ["유입 화면", ENTRY_LABEL[lead.entryPoint] ?? lead.entryPoint],
  ];
  if (lead.styleResult) rows.push(["스타일 테스트", styleBySlug(lead.styleResult)?.name ?? lead.styleResult]);
  if (lead.moodboardCount) rows.push(["무드보드", `${lead.moodboardCount}장 저장`]);
  if (lead.estimateMin && lead.estimateMax)
    rows.push(["간편 견적", `${lead.estimateMin.toLocaleString()}만~${lead.estimateMax.toLocaleString()}만 원`]);
  if (lead.utmSource || lead.utmCampaign)
    rows.push(["UTM", [lead.utmSource, lead.utmCampaign].filter(Boolean).join(" / ")]);
  if (lead.message) rows.push(["메모", lead.message]);
  return rows;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function withTimeout<T>(p: Promise<T>, ms = 6000): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ]);
}

export function notifyChannels() {
  return {
    email: Boolean(process.env.LEAD_NOTIFY_EMAIL && process.env.RESEND_API_KEY),
    slack: Boolean(process.env.LEAD_NOTIFY_SLACK_WEBHOOK_URL),
    webhook: Boolean(process.env.LEAD_NOTIFY_WEBHOOK_URL),
  };
}

/** 설정된 채널로 알림을 보낸다. 하나라도 성공하면 true. 실패해도 예외를 던지지 않는다. */
export async function notifyNewLead(lead: LeadForNotify, adminUrl: string): Promise<boolean> {
  const rows = lines(lead);
  const title = `[인테리어코치] 새 상담 신청 — ${lead.name} (${lead.regionSido}${lead.regionGu ? " " + lead.regionGu : ""})`;
  const tasks: Promise<unknown>[] = [];

  const emailTo = process.env.LEAD_NOTIFY_EMAIL;
  if (emailTo && process.env.RESEND_API_KEY) {
    const from = process.env.RESEND_FROM_EMAIL || "noreply@interiorcoach.co.kr";
    const html = `<div style="font-family:sans-serif;font-size:14px;color:#111">
<h2 style="font-size:16px">${esc(title)}</h2>
<table style="border-collapse:collapse">${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 12px 4px 0;color:#666;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`,
      )
      .join("")}</table>
<p><a href="${esc(adminUrl)}">리드 목록 열기</a></p></div>`;
    tasks.push(
      withTimeout(
        new Resend(process.env.RESEND_API_KEY).emails
          .send({
            from: `인테리어코치 <${from}>`,
            to: emailTo.split(",").map((s) => s.trim()).filter(Boolean),
            subject: title,
            html,
          })
          .then((r) => {
            if (r.error) throw new Error(r.error.message);
          }),
      ),
    );
  }

  const slack = process.env.LEAD_NOTIFY_SLACK_WEBHOOK_URL;
  if (slack) {
    const text = `*${title}*\n${rows.map(([k, v]) => `• ${k}: ${v}`).join("\n")}\n<${adminUrl}|리드 목록 열기>`;
    tasks.push(
      withTimeout(
        fetch(slack, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        }).then((r) => {
          if (!r.ok) throw new Error(`slack ${r.status}`);
        }),
      ),
    );
  }

  const webhook = process.env.LEAD_NOTIFY_WEBHOOK_URL;
  if (webhook) {
    tasks.push(
      withTimeout(
        fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "lead.created",
            title,
            text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
            adminUrl,
            lead,
          }),
        }).then((r) => {
          if (!r.ok) throw new Error(`webhook ${r.status}`);
        }),
      ),
    );
  }

  if (tasks.length === 0) return false;
  const results = await Promise.allSettled(tasks);
  for (const r of results) {
    if (r.status === "rejected") console.error("[lead-notify] 알림 실패:", r.reason);
  }
  return results.some((r) => r.status === "fulfilled");
}
