#!/usr/bin/env node
// 플랫폼 갤러리 사진 수집 스크립트 — data/photos.json 생성.
//
// 원칙
//   - 해외 인테리어 사진만. 한국 업체·한국 현장은 텍스트 필터로 제외하고, 이후 육안 검수한다.
//   - 이미지 파일을 저장소·서버에 두지 않는다. 원본 호스트의 URL만 기록한다.
//   - 원본을 자르거나 고치지 않는다. 호스트가 제공하는 비율 유지 리사이즈본만 쓴다.
//   - 상업 사용이 가능한 라이선스만: CC0, Public Domain Mark, CC BY (NC·ND·SA 제외),
//     Unsplash License, Pexels License.
//   - 사진마다 작가·원본 URL·라이선스·라이선스 링크를 남긴다.
//
// 두 단계
//   1) 후보 수집 (스타일×공간 칸마다 넉넉히)
//        node scripts/fetch-photos.mjs collect --provider openverse --per 8 --out /tmp/candidates.json
//        node scripts/fetch-photos.mjs collect --provider unsplash  --per 6 --out /tmp/candidates.json
//        node scripts/fetch-photos.mjs collect --provider pexels    --per 6 --out /tmp/candidates.json
//   2) 검수 결과 반영 + 리사이즈본 확인 → data/photos.json
//        node scripts/fetch-photos.mjs build --in /tmp/candidates.json --picks data/photo-picks.json
//      picks 파일: { "<사진 id>": { "style": "modern", "space": "living" }, ... }
//      (사람이 눈으로 보고 고른 사진과 분류. 여기 없는 후보는 버린다.)
//
// 키는 환경변수 또는 .env.local 에서 읽는다 (UNSPLASH_ACCESS_KEY, PEXELS_API_KEY). 코드·커밋에 넣지 않는다.
// Openverse 는 키 없이 쓸 수 있다(익명 한도: 분당 100회, 하루 1,000회).

import fs from "node:fs";
import path from "node:path";

const [mode, ...rest] = process.argv.slice(2);
const args = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith("--")) {
    const next = rest[i + 1];
    args[rest[i].slice(2)] = next && !next.startsWith("--") ? next : "true";
  }
}

function loadEnvLocal() {
  const p = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnvLocal();

const STYLES = ["modern", "minimal", "japandi", "nordic", "midcentury", "classic", "industrial", "hotel"];
const SPACES = ["living", "kitchen", "bathroom", "bedroom", "entry", "commercial"];

const STYLE_Q = {
  modern: ["modern", "contemporary"],
  minimal: ["minimalist", "minimal white"],
  japandi: ["japandi", "natural wood", "japanese style"],
  nordic: ["scandinavian", "nordic"],
  midcentury: ["mid century modern", "retro vintage"],
  classic: ["classic elegant", "french", "traditional"],
  industrial: ["industrial", "loft brick"],
  hotel: ["luxury hotel", "hotel"],
};
const SPACE_Q = {
  living: ["living room"],
  kitchen: ["kitchen"],
  bathroom: ["bathroom"],
  bedroom: ["bedroom"],
  entry: ["hallway", "entrance interior"],
  commercial: ["cafe interior", "office interior", "restaurant interior"],
};
// 스타일 수식어가 공간어와 겹치는 칸은 검색어를 따로 준다.
const OVERRIDES = {
  "hotel:living": ["hotel suite living room", "hotel lounge"],
  "hotel:bedroom": ["hotel room bed", "hotel bedroom"],
  "hotel:bathroom": ["hotel bathroom", "luxury bathroom marble"],
  "hotel:entry": ["hotel corridor", "hotel hallway"],
  "hotel:commercial": ["hotel lobby", "hotel bar"],
  "hotel:kitchen": ["luxury kitchen marble", "luxury kitchen"],
};

// 한국 현장·업체 제외용 텍스트 필터 (제목·태그·작가).
const KOREA_RE = /korea|seoul|busan|incheon|jeju|daegu|gangnam|hanok|[가-힣]/i;
// 사람·로고·도면·렌더·목업 등 갤러리에 맞지 않는 것.
const NOISE_RE =
  /portrait|selfie|wedding|\b(wo)?man\b|\bgirl\b|logo|floor ?plan|blueprint|diagram|sketch|drawing|\brender|\b3d\b|sims ?[234]|minecraft|dollhouse|miniature|lego|exterior|facade|construction site|mockup|\bpsd\b|\bpng\b|vector|illustration|template|\bposter\b|wallpaper background|generated/i;
// 태그는 단어 단위로만 본다(부분 일치로 멀쩡한 사진이 빠지지 않게).
const NOISE_TAGS = new Set([
  "portrait", "selfie", "wedding", "woman", "girl", "man", "model", "nude", "erotic", "glamour", "people",
  "sims", "sims4", "render", "3d", "cgi", "dollhouse", "miniature", "lego", "logo", "mockup", "ai", "aigenerated",
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, headers = {}) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": "interior-platform-photo-index/1.0", ...headers } });
    if (res.status === 429) {
      await sleep(15_000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.json();
  }
  throw new Error(`rate limited: ${url}`);
}

// ─── Openverse (키 불필요) — CC0 / Public Domain Mark / CC BY 만 ───
const OV_LICENSE_NAME = { cc0: "CC0 1.0", pdm: "Public Domain Mark 1.0" };
const OV_SOURCES = args.sources || "stocksnap,rawpixel";
const OV_HOSTS = [
  ["flickr", /^https:\/\/live\.staticflickr\.com\//],
  ["wikimedia", /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+\.jpe?g$/i],
  ["stocksnap", /^https:\/\/cdn\.stocksnap\.io\/img-thumbs\/960w\/[A-Z0-9]+\.jpg$/],
  ["rawpixel", /^https:\/\/images\.rawpixel\.com\/editor_1024\/[A-Za-z0-9_-]+\.jpe?g$/],
];

async function searchOpenverse(query, page = 1) {
  const u = new URL("https://api.openverse.org/v1/images/");
  u.searchParams.set("q", query);
  u.searchParams.set("license", "cc0,pdm,by");
  u.searchParams.set("license_type", "commercial");
  u.searchParams.set("source", OV_SOURCES);
  if (args.creator) u.searchParams.set("creator", args.creator);
  u.searchParams.set("mature", "false");
  u.searchParams.set("page_size", "20");
  u.searchParams.set("page", String(page));
  const data = await getJson(u.toString());
  await sleep(1500);
  return (data.results || [])
    .filter((r) => ["cc0", "pdm", "by"].includes(r.license))
    .filter((r) => r.width && r.height && r.width >= 800)
    .map((r) => {
      const host = OV_HOSTS.find(([, re]) => re.test(r.url))?.[0];
      if (!host) return null;
      return {
        id: `ov-${r.id.slice(0, 8)}`,
        provider: "openverse",
        host,
        sourceUrl: r.foreign_landing_url,
        imageUrl: r.url,
        width: r.width,
        height: r.height,
        title: (r.title || "").slice(0, 120),
        author: r.creator || (host === "rawpixel" ? "rawpixel.com" : "Unknown"),
        authorUrl: r.creator_url || r.foreign_landing_url,
        license: r.license === "by" ? `CC BY ${r.license_version || ""}`.trim() : OV_LICENSE_NAME[r.license],
        licenseUrl: r.license_url,
        _text: [r.title, r.creator].filter(Boolean).join(" "),
        _tags: (r.tags || []).map((t) => String(t.name).toLowerCase()),
      };
    })
    .filter(Boolean);
}

// ─── Unsplash 공식 API ───
async function searchUnsplash(query, page = 1) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) throw new Error("UNSPLASH_ACCESS_KEY 가 없습니다 (.env.local)");
  const u = new URL("https://api.unsplash.com/search/photos");
  u.searchParams.set("query", query);
  u.searchParams.set("per_page", "30");
  u.searchParams.set("page", String(page));
  u.searchParams.set("content_filter", "high");
  const data = await getJson(u.toString(), { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" });
  await sleep(1200);
  return (data.results || [])
    .filter((r) => !r.premium && !r.plus)
    .map((r) => ({
      id: `us-${r.id}`,
      provider: "unsplash",
      host: "unsplash",
      sourceUrl: `${r.links.html}?utm_source=interiorcoach&utm_medium=referral`,
      imageUrl: r.urls.raw,
      width: r.width,
      height: r.height,
      title: (r.alt_description || r.description || "").slice(0, 120),
      author: r.user.name,
      authorUrl: `${r.user.links.html}?utm_source=interiorcoach&utm_medium=referral`,
      license: "Unsplash License",
      licenseUrl: "https://unsplash.com/license",
      _text: [r.alt_description, r.description, r.user.name, r.user.location].filter(Boolean).join(" "),
      _tags: [],
    }));
}

// ─── Pexels 공식 API ───
async function searchPexels(query, page = 1) {
  const key = process.env.PEXELS_API_KEY;
  if (!key) throw new Error("PEXELS_API_KEY 가 없습니다 (.env.local)");
  const u = new URL("https://api.pexels.com/v1/search");
  u.searchParams.set("query", query);
  u.searchParams.set("per_page", "40");
  u.searchParams.set("page", String(page));
  const data = await getJson(u.toString(), { Authorization: key });
  await sleep(600);
  return (data.photos || []).map((r) => ({
    id: `px-${r.id}`,
    provider: "pexels",
    host: "pexels",
    sourceUrl: r.url,
    imageUrl: r.src.original,
    width: r.width,
    height: r.height,
    title: (r.alt || "").slice(0, 120),
    author: r.photographer,
    authorUrl: r.photographer_url,
    license: "Pexels License",
    licenseUrl: "https://www.pexels.com/license/",
    _text: [r.alt, r.photographer].filter(Boolean).join(" "),
    _tags: [],
  }));
}

// ─── 후보 수집 ───
async function collect() {
  const provider = args.provider || "openverse";
  const search = { openverse: searchOpenverse, unsplash: searchUnsplash, pexels: searchPexels }[provider];
  if (!search) throw new Error(`알 수 없는 provider: ${provider}`);
  const per = Number(args.per || 8);
  const pages = Number(args.pages || 1);
  const outPath = path.resolve(process.cwd(), args.out || "data/photos.candidates.json");
  const maxPerAuthor = Number(args["max-per-author"] || 40);

  // --append 면 기존 후보를 유지하고 새 것만 더한다.
  const out = args.append && fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : [];
  const seen = new Set(out.map((p) => p.id));
  const perAuthor = new Map();
  const onlyStyles = args.styles ? args.styles.split(",") : STYLES;
  const onlySpaces = args.spaces ? args.spaces.split(",") : SPACES;
  // --queries "a|b|c" 를 주면 칸별 기본 검색어 대신 쓴다(스타일·공간은 --styles/--spaces 한 칸으로 고정).
  const customQueries = args.queries ? args.queries.split("|") : null;

  for (const style of onlyStyles) {
    for (const space of onlySpaces) {
      const key = `${style}:${space}`;
      const queries =
        customQueries || OVERRIDES[key] || STYLE_Q[style].flatMap((s) => SPACE_Q[space].map((sp) => `${s} ${sp}`));
      let picked = 0;
      for (const q of queries) {
        for (let page = 1; page <= pages && picked < per; page++) {
          let results = [];
          try {
            results = await search(q, page);
          } catch (e) {
            console.error(`[${key}] "${q}" 실패: ${e.message}`);
            break;
          }
          if (results.length === 0) break;
          for (const r of results) {
            if (picked >= per) break;
            if (seen.has(r.id)) continue;
            if (KOREA_RE.test(r._text) || NOISE_RE.test(r._text)) continue;
            if (r._tags.some((t) => NOISE_TAGS.has(t) || KOREA_RE.test(t))) continue;
            const ratio = r.width / r.height;
            if (ratio > 2 || ratio < 0.5) continue; // 파노라마·배너 제외
            const n = perAuthor.get(r.author) || 0;
            if (n >= maxPerAuthor) continue;
            perAuthor.set(r.author, n + 1);
            seen.add(r.id);
            const { _text, _tags, ...photo } = r;
            void _text;
            void _tags;
            out.push({ ...photo, style, space });
            picked++;
          }
        }
        if (picked >= per) break;
      }
      console.error(`[${key}] ${picked}/${per}`);
    }
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.error(`\n후보 ${out.length}장 → ${outPath}`);
}

// ─── 리사이즈본(비율 유지) 목록 ───

/** JPEG 바이트에서 실제 픽셀 크기를 읽는다(SOF 마커). */
function jpegSize(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

async function measure(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "interior-platform-photo-index/1.0" } });
    if (!res.ok || !(res.headers.get("content-type") || "").startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const size = jpegSize(buf);
    return size ? { ...size, bytes: buf.length } : null;
  } catch {
    return null;
  }
}

/** 호스트별로 쓸 수 있는 리사이즈 URL 후보. 실제 크기는 measure 로 확인한다. */
function variantUrls(p) {
  const u = p.imageUrl;
  switch (p.host) {
    case "flickr": {
      const m = u.match(/^(https:\/\/live\.staticflickr\.com\/\d+\/\d+_[0-9a-f]+)(?:_[a-z0-9])?\.jpg$/i);
      return m ? ["_n", "_z", "_c", "_b"].map((s) => `${m[1]}${s}.jpg`) : [u];
    }
    case "wikimedia": {
      const m = u.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/(.+)\/([^/]+)$/);
      return m
        ? [330, 500, 960, 1280].filter((w) => w < p.width).map((w) => `${m[1]}/thumb/${m[2]}/${m[3]}/${w}px-${m[3]}`)
        : [u];
    }
    case "stocksnap":
      return [u.replace("/960w/", "/280h/"), u];
    case "rawpixel":
      // editor_1024 는 WebP 한 가지뿐이라, 같은 원본의 JPEG 리사이즈본(폭 400·800·1000)을 쓴다.
      return ["image_400", "image_800", "image_1000"].map((v) => u.replace("/editor_1024/", `/${v}/`));
    default:
      return [u];
  }
}

/** Unsplash·Pexels 는 CDN 파라미터로 폭을 지정하므로 확인 없이 계산한다. */
function paramVariants(p) {
  const widths = [400, 800, 1200].filter((w) => w <= p.width);
  if (widths.length === 0) widths.push(p.width);
  if (p.host === "unsplash") {
    const sep = p.imageUrl.includes("?") ? "&" : "?";
    return widths.map((w) => ({ w, url: `${p.imageUrl}${sep}w=${w}&q=75&auto=format&fit=max` }));
  }
  if (p.host === "pexels") {
    return widths.map((w) => ({ w, url: `${p.imageUrl}?auto=compress&cs=tinysrgb&w=${w}` }));
  }
  return null;
}

async function build() {
  const inPath = path.resolve(process.cwd(), args.in || "data/photos.candidates.json");
  const picksPath = path.resolve(process.cwd(), args.picks || "data/photo-picks.json");
  const outPath = path.resolve(process.cwd(), args.out || "data/photos.json");
  const candidates = JSON.parse(fs.readFileSync(inPath, "utf8"));
  const picks = JSON.parse(fs.readFileSync(picksPath, "utf8"));
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const out = [];
  const dropped = [];

  for (const [id, tag] of Object.entries(picks)) {
    const c = byId.get(id);
    if (!c) {
      dropped.push(`${id}: 후보에 없음`);
      continue;
    }
    if (!STYLES.includes(tag.style) || !SPACES.includes(tag.space)) {
      dropped.push(`${id}: 분류 오류 ${tag.style}/${tag.space}`);
      continue;
    }
    let variants = paramVariants(c);
    let width = c.width;
    let height = c.height;
    if (!variants) {
      variants = [];
      for (const url of variantUrls(c)) {
        const size = await measure(url);
        if (!size) continue;
        if (!variants.some((v) => v.w === size.w)) variants.push({ w: size.w, url });
        if (size.w >= width || variants.length === 1 || size.w > variants[0].w) {
          // 가장 큰 리사이즈본의 크기를 기준으로 쓴다(레이아웃 자리 확보용 비율).
          width = size.w;
          height = size.h;
        }
      }
      variants.sort((a, b) => a.w - b.w);
    }
    if (variants.length === 0) {
      dropped.push(`${id}: 이미지 확인 실패`);
      continue;
    }
    const { imageUrl, style: _s, space: _sp, ...meta } = c;
    void imageUrl;
    void _s;
    void _sp;
    out.push({ ...meta, width, height, style: tag.style, space: tag.space, variants });
    process.stderr.write(".");
  }

  // 스타일 → 공간 순으로 정렬해 diff 를 읽기 쉽게 한다.
  out.sort(
    (a, b) =>
      STYLES.indexOf(a.style) - STYLES.indexOf(b.style) ||
      SPACES.indexOf(a.space) - SPACES.indexOf(b.space) ||
      a.id.localeCompare(b.id),
  );
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.error(`\n${out.length}장 → ${path.relative(process.cwd(), outPath)}`);
  if (dropped.length) console.error(`제외 ${dropped.length}건:\n  ${dropped.join("\n  ")}`);
}

if (mode === "collect") await collect();
else if (mode === "build") await build();
else {
  console.error("사용법: node scripts/fetch-photos.mjs <collect|build> [옵션]  (파일 상단 주석 참고)");
  process.exit(1);
}
