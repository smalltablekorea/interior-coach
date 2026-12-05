"use client";
// 유입경로(UTM) 기록 + 전환 이벤트. 값은 이 브라우저에만 두고, 상담 신청 때 함께 보낸다.

const KEY = "ic_utm";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface UtmRecord {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
  referrer?: string;
  landingPath?: string;
  at: number;
}

/** 페이지 진입 시 호출. UTM이 붙은 방문이면 덮어쓰고, 아니면 첫 방문 정보만 남긴다. */
export function captureUtm() {
  try {
    const url = new URL(window.location.href);
    const q = url.searchParams;
    const hasUtm = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].some((k) => q.get(k));
    const prev = readUtm();
    if (!hasUtm && prev) return;
    const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : "";
    const rec: UtmRecord = {
      source: q.get("utm_source") || undefined,
      medium: q.get("utm_medium") || undefined,
      campaign: q.get("utm_campaign") || undefined,
      term: q.get("utm_term") || undefined,
      content: q.get("utm_content") || undefined,
      referrer: ref || undefined,
      landingPath: (url.pathname + url.search).slice(0, 300),
      at: Date.now(),
    };
    window.localStorage.setItem(KEY, JSON.stringify(rec));
  } catch {
    // ignore
  }
}

export function readUtm(): UtmRecord | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const rec = JSON.parse(raw) as UtmRecord;
    if (!rec.at || Date.now() - rec.at > TTL_MS) return null;
    return rec;
  } catch {
    return null;
  }
}

type Win = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

/** GA4·메타 픽셀이 켜져 있을 때만 전송된다(ID가 비어 있으면 스크립트 자체가 없음). */
export function trackEvent(name: string, params?: Record<string, unknown>) {
  const w = window as Win;
  w.gtag?.("event", name, params);
}

export function trackLeadConversion(entryPoint: string) {
  const w = window as Win;
  w.gtag?.("event", "generate_lead", { entry_point: entryPoint });
  w.fbq?.("track", "Lead", { content_category: entryPoint });
}
