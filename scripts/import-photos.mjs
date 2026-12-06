#!/usr/bin/env node
// photos/inbox 폴더의 사진을 갤러리에 등록한다 — Blob·DB 없이 쓰는 대체 경로.
//
// 사용
//   1) 사진 파일을 photos/inbox/ 에 넣는다 (JPG·PNG·WebP).
//   2) 사진 정보를 정한다. 둘 중 편한 방법:
//        a. 파일 이름:  <스타일>_<공간>_<제목>.jpg      예) japandi_living_우드톤 거실.jpg
//        b. photos/inbox/meta.json:
//             { "*":        { "author": "스몰테이블", "permissionConfirmed": true },
//               "a.jpg":    { "style": "modern", "space": "kitchen", "title": "…", "sourceUrl": "https://…" } }
//           ("*" 는 전체 기본값. 파일별 값이 우선)
//   3) node scripts/import-photos.mjs
//   4) 바뀐 data/photos.json 과 public/platform-photos/ 를 커밋·배포한다.
//
//   --dry   실제로 쓰지 않고 무엇이 등록될지만 보여 준다.
//
// 하는 일: 방향 보정 → 비율 유지 리사이즈(폭 480·960·1600, WebP) → public/platform-photos/ 저장
//          → data/photos.json 에 추가 → 원본은 photos/done/ 으로 이동(저장소에는 올라가지 않음).
// 같은 파일을 다시 넣어도 중복 등록되지 않는다(내용 해시로 id 를 만든다).
//
// 이 스크립트는 로컬 파일만 읽는다. 다른 사이트에서 사진을 가져오지 않는다.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const STYLES = ["modern", "minimal", "japandi", "nordic", "midcentury", "classic", "industrial", "hotel"];
const SPACES = ["living", "kitchen", "bathroom", "bedroom", "entry", "commercial"];
const WIDTHS = [480, 960, 1600];

const root = process.cwd();
const INBOX = path.join(root, "photos/inbox");
const DONE = path.join(root, "photos/done");
const OUT = path.join(root, "public/platform-photos");
const DATA = path.join(root, "data/photos.json");
const dry = process.argv.includes("--dry");

if (!fs.existsSync(INBOX)) {
  console.error("photos/inbox 폴더가 없습니다.");
  process.exit(1);
}
const metaPath = path.join(INBOX, "meta.json");
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, "utf8")) : {};
const defaults = meta["*"] ?? {};
const photos = fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, "utf8")) : [];
const known = new Set(photos.map((p) => p.id));

const httpUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
};
const text = (v, max) => (typeof v === "string" && v.trim() ? v.trim().replace(/[<>]/g, "").slice(0, max) : null);

const files = fs
  .readdirSync(INBOX)
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort();
if (files.length === 0) {
  console.log("photos/inbox 에 등록할 사진이 없습니다.");
  process.exit(0);
}

let added = 0;
const skipped = [];
for (const file of files) {
  const fromName = path.basename(file, path.extname(file)).normalize("NFC").split("_");
  const info = { ...defaults, ...(meta[file] ?? {}) };
  const style = info.style ?? (STYLES.includes(fromName[0]) ? fromName[0] : null);
  const space = info.space ?? (SPACES.includes(fromName[1]) ? fromName[1] : null);
  if (!STYLES.includes(style) || !SPACES.includes(space)) {
    skipped.push(`${file}: 스타일·공간을 알 수 없습니다 (파일 이름 또는 meta.json 확인)`);
    continue;
  }
  const titleFromName = STYLES.includes(fromName[0]) && SPACES.includes(fromName[1]) ? fromName.slice(2).join(" ") : "";
  const input = fs.readFileSync(path.join(INBOX, file));
  const id = "f-" + createHash("sha1").update(input).digest("hex").slice(0, 12);
  if (known.has(id)) {
    skipped.push(`${file}: 이미 등록된 사진입니다`);
    continue;
  }

  let rotated;
  try {
    rotated = await sharp(input, { limitInputPixels: 80_000_000 }).rotate().toBuffer({ resolveWithObject: true });
  } catch (e) {
    skipped.push(`${file}: 이미지를 읽지 못했습니다 (${e.message})`);
    continue;
  }
  const srcW = rotated.info.width;
  if (srcW < 320) {
    skipped.push(`${file}: 너무 작습니다 (가로 ${srcW}px)`);
    continue;
  }
  const widths = [...new Set([...WIDTHS.filter((w) => w < srcW), Math.min(srcW, WIDTHS.at(-1))])].sort((a, b) => a - b);
  const variants = [];
  let width = 0;
  let height = 0;
  for (const w of widths) {
    const out = await sharp(rotated.data)
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    const name = `${id}-${out.info.width}.webp`;
    if (!dry) {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, name), out.data);
    }
    variants.push({ w: out.info.width, url: `/platform-photos/${name}` });
    width = out.info.width;
    height = out.info.height;
  }

  photos.push({
    id,
    style,
    space,
    title: text(info.title, 80) ?? text(titleFromName, 80),
    sourceUrl: httpUrl(info.sourceUrl),
    author: text(info.author, 60),
    ...(text(info.creditLabel, 40) ? { creditLabel: text(info.creditLabel, 40) } : {}),
    permissionConfirmed: info.permissionConfirmed === true,
    width,
    height,
    variants,
  });
  known.add(id);
  added++;
  console.log(`+ ${file} → ${id} (${style}/${space}, ${width}×${height})`);
  if (!dry) {
    fs.mkdirSync(DONE, { recursive: true });
    fs.renameSync(path.join(INBOX, file), path.join(DONE, file));
  }
}

if (!dry && added > 0) fs.writeFileSync(DATA, JSON.stringify(photos, null, 2) + "\n");
console.log(`\n${dry ? "[미리보기] " : ""}${added}장 등록, ${skipped.length}장 건너뜀. 전체 ${photos.length}장.`);
for (const s of skipped) console.log("  - " + s);
if (!dry && added > 0) console.log("\n다음: data/photos.json 과 public/platform-photos/ 를 커밋하고 배포하세요.");
