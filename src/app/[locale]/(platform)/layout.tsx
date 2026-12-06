import type { ReactNode } from "react";
import Script from "next/script";
import { Outfit } from "next/font/google";
import { preconnect } from "react-dom";
import { PlatformHeader, PlatformFooter } from "@/components/platform/PlatformChrome";
import { StickyCta, UtmCapture } from "@/components/platform/PlatformShell";
import { getPhotos } from "@/lib/platform/photos";
import "./platform.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", weight: ["500", "700"], display: "swap" });

// GA4 — ID가 비어 있으면 스크립트를 넣지 않는다. (메타 픽셀은 루트 레이아웃이 NEXT_PUBLIC_META_PIXEL_ID 로 처리)
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export default async function PlatformLayout({ children }: { children: ReactNode }) {
  // 사진은 원본 호스트에서 바로 불러오므로 연결을 미리 열어 첫 사진 표시를 앞당긴다.
  // 사진을 다른 호스트(Vercel Blob)에서 불러올 때 연결을 미리 열어 첫 사진 표시를 앞당긴다.
  const hosts = new Set(
    (await getPhotos())
      .map((p) => p.variants[0]?.url)
      .filter((u): u is string => Boolean(u) && u.startsWith("https://"))
      .map((u) => new URL(u).origin),
  );
  for (const host of hosts) preconnect(host);
  return (
    <div className={`platform ${outfit.variable}`}>
      {GA_ID && /^G-[A-Z0-9]+$/.test(GA_ID) && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      <UtmCapture />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        본문으로 건너뛰기
      </a>
      <PlatformHeader />
      <main id="main">{children}</main>
      <PlatformFooter />
      <StickyCta />
    </div>
  );
}
