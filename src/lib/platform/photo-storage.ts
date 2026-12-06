// 업로드 사진 가공·보관.
//   - 가공: 원본 비율을 유지한 채 웹용 폭(480·960·1600)으로 줄여 WebP 로 저장한다. 자르지 않는다.
//   - 보관: Vercel Blob (BLOB_READ_WRITE_TOKEN). 토큰이 없는 로컬 개발에서는 public/ 아래에 둔다.
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { del, put } from "@vercel/blob";

export const PHOTO_WIDTHS = [480, 960, 1600];
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const LOCAL_DIR = "platform-photos/uploads";

export type StorageMode = "blob" | "local" | "none";

/** 운영에서는 Blob 만 쓴다. 로컬 개발에서 토큰이 없을 때만 디스크에 둔다. */
export function storageMode(): StorageMode {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token && token.startsWith("vercel_blob_")) return "blob";
  return process.env.NODE_ENV === "production" ? "none" : "local";
}

export interface ProcessedPhoto {
  width: number;
  height: number;
  files: { w: number; data: Buffer }[];
}

/** 방향(EXIF)을 바로잡고 폭별 WebP 를 만든다. 원본보다 키우지 않는다. */
export async function processPhoto(input: Buffer): Promise<ProcessedPhoto> {
  const base = sharp(input, { failOn: "error", limitInputPixels: 80_000_000 }).rotate();
  const meta = await base.clone().toBuffer({ resolveWithObject: true });
  const srcW = meta.info.width;
  const srcH = meta.info.height;
  if (!srcW || !srcH || srcW < 320) throw new Error("이미지가 너무 작습니다 (가로 320px 이상)");
  const ratio = srcW / srcH;
  if (ratio > 3 || ratio < 1 / 3) throw new Error("가로세로 비율이 너무 길쭉한 이미지입니다");

  const widths = PHOTO_WIDTHS.filter((w) => w < srcW);
  widths.push(Math.min(srcW, PHOTO_WIDTHS[PHOTO_WIDTHS.length - 1]));
  const unique = [...new Set(widths)].sort((a, b) => a - b);

  const files: { w: number; data: Buffer }[] = [];
  let width = srcW;
  let height = srcH;
  for (const w of unique) {
    const out = await sharp(meta.data)
      .resize({ width: w, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    files.push({ w: out.info.width, data: out.data });
    width = out.info.width;
    height = out.info.height;
  }
  return { width, height, files };
}

export async function storePhotoFiles(id: string, files: ProcessedPhoto["files"]) {
  const mode = storageMode();
  if (mode === "none") throw new Error("BLOB_READ_WRITE_TOKEN 이 설정되지 않았습니다");
  const variants: { w: number; url: string }[] = [];
  for (const f of files) {
    const name = `${id}-${f.w}.webp`;
    if (mode === "blob") {
      const blob = await put(`platform-photos/${name}`, f.data, {
        access: "public",
        contentType: "image/webp",
        addRandomSuffix: false,
        cacheControlMaxAge: 60 * 60 * 24 * 365,
      });
      variants.push({ w: f.w, url: blob.url });
    } else {
      const dir = path.join(process.cwd(), "public", LOCAL_DIR);
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, name), f.data);
      variants.push({ w: f.w, url: `/${LOCAL_DIR}/${name}` });
    }
  }
  return variants;
}

/** 보관된 파일을 지운다. 실패해도 예외를 던지지 않는다(목록 삭제가 우선). */
export async function removePhotoFiles(variants: { url: string }[]) {
  const remote = variants.map((v) => v.url).filter((u) => u.startsWith("https://"));
  const local = variants.map((v) => v.url).filter((u) => u.startsWith(`/${LOCAL_DIR}/`));
  try {
    if (remote.length && storageMode() === "blob") await del(remote);
  } catch (e) {
    console.error("[photos] Blob 파일 삭제 실패:", (e as Error).message);
  }
  for (const u of local) {
    await unlink(path.join(process.cwd(), "public", u)).catch(() => {});
  }
}
