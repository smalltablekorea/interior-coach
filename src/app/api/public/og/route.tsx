import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

// 한글 글리프를 위해 Pretendard(OFL) 서브셋을 CDN에서 읽는다. 실패하면 기본 폰트로 그린다.
const FONT_URL =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/alternative/Pretendard-Bold.ttf";

let fontPromise: Promise<ArrayBuffer | null> | null = null;
function loadFont() {
  if (!fontPromise) {
    fontPromise = fetch(FONT_URL)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .catch(() => null);
  }
  return fontPromise;
}

/** GET /api/public/og?title=…&sub=… — 플랫폼 화면 공용 OG 이미지 (1200×630) */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const title = (q.get("title") || "인테리어 스타일 찾기").slice(0, 60);
  const sub = (q.get("sub") || "해외 인테리어 사진 · 무료 견적 상담").slice(0, 60);
  const font = await loadFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#ffffff",
          color: "#111827",
          fontFamily: "Pretendard",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 14,
              background: "#2563EB",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            IC
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>인테리어코치</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.2, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 36, color: "#2563EB", fontWeight: 700 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", height: 14, width: 120, borderRadius: 7, background: "#2563EB" }} />
          <div style={{ display: "flex", height: 14, width: 60, borderRadius: 7, background: "#10B981" }} />
          <div style={{ display: "flex", fontSize: 26, color: "#5b6472", marginLeft: 12 }}>무료 견적 상담</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font ? [{ name: "Pretendard", data: font, weight: 700, style: "normal" }] : undefined,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
    },
  );
}
