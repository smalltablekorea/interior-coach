"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { Eye, EyeOff, Trash2, Upload } from "lucide-react";
import { SPACES, STYLES } from "@/lib/platform/taxonomy";

interface Draft {
  key: string;
  file: File;
  preview: string;
  style: string;
  space: string;
  title: string;
  state: "ready" | "uploading" | "done" | "error";
  error?: string;
}

const labelCls = "mb-1 block text-xs font-bold text-[var(--p-muted)]";

function TagSelects({
  style,
  space,
  onChange,
  idPrefix,
}: {
  style: string;
  space: string;
  onChange: (patch: { style?: string; space?: string }) => void;
  idPrefix: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <label htmlFor={`${idPrefix}-style`} className={labelCls}>
          스타일
        </label>
        <select
          id={`${idPrefix}-style`}
          className="p-input !min-h-[44px]"
          value={style}
          onChange={(e) => onChange({ style: e.target.value })}
        >
          <option value="">선택</option>
          {STYLES.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefix}-space`} className={labelCls}>
          공간
        </label>
        <select
          id={`${idPrefix}-space`}
          className="p-input !min-h-[44px]"
          value={space}
          onChange={(e) => onChange({ space: e.target.value })}
        >
          <option value="">선택</option>
          {SPACES.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** 여러 장 올리기 — 사진마다 스타일·공간을 고르고, 출처·작가·허락 여부는 한 번에 같이 적용한다. */
export function PhotoUploader({ disabledReason }: { disabledReason?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [sourceUrl, setSourceUrl] = useState("");
  const [author, setAuthor] = useState("");
  const [permission, setPermission] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const patch = (key: string, p: Partial<Draft>) =>
    setDrafts((cur) => cur.map((d) => (d.key === key ? { ...d, ...p } : d)));

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const next: Draft[] = [...files]
      .filter((f) => f.type.startsWith("image/"))
      .map((file, i) => ({
        key: `${Date.now()}-${i}-${file.name}`,
        file,
        preview: URL.createObjectURL(file),
        style: drafts[drafts.length - 1]?.style ?? "",
        space: "",
        title: "",
        state: "ready",
      }));
    setDrafts((cur) => [...cur, ...next]);
    setNotice("");
    if (input.current) input.current.value = "";
  };

  const pending = drafts.filter((d) => d.state === "ready" || d.state === "error");
  const missingTags = pending.some((d) => !d.style || !d.space);

  async function uploadAll() {
    if (busy || pending.length === 0) return;
    if (missingTags) {
      setNotice("사진마다 스타일과 공간을 선택해 주세요.");
      return;
    }
    setBusy(true);
    setNotice("");
    let ok = 0;
    for (const d of pending) {
      patch(d.key, { state: "uploading", error: undefined });
      try {
        // 휴대폰 원본은 용량이 커서, 보내기 전에 브라우저에서 먼저 줄인다(비율 유지).
        const small = await imageCompression(d.file, {
          maxWidthOrHeight: 2400,
          maxSizeMB: 2.5,
          useWebWorker: true,
          fileType: "image/jpeg",
          initialQuality: 0.88,
        });
        const form = new FormData();
        form.set("file", small, "photo.jpg");
        form.set("style", d.style);
        form.set("space", d.space);
        form.set("title", d.title);
        form.set("sourceUrl", sourceUrl);
        form.set("author", author);
        form.set("permissionConfirmed", String(permission));
        const res = await fetch("/api/public/lead-admin/photos", { method: "POST", body: form });
        const data = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
        if (!res.ok || !data?.success) throw new Error(data?.error || `업로드 실패 (${res.status})`);
        patch(d.key, { state: "done" });
        ok++;
      } catch (e) {
        patch(d.key, { state: "error", error: (e as Error).message });
      }
    }
    setBusy(false);
    setNotice(ok > 0 ? `${ok}장을 올렸습니다.` : "");
    if (ok > 0) {
      setDrafts((cur) => cur.filter((d) => d.state !== "done"));
      router.refresh();
    }
  }

  if (disabledReason) {
    return (
      <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
        {disabledReason}
      </p>
    );
  }

  return (
    <section aria-labelledby="upload-title" className="rounded-3xl border border-[var(--p-line)] p-4 md:p-6">
      <h2 id="upload-title" className="text-lg font-extrabold">
        사진 올리기
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--p-muted)]">
        직접 고른 사진만 올려 주세요. 다른 작가의 작업물(예: Behance)은 작가의 허락을 받은 것만 올리고, 출처 링크와
        작가 이름을 함께 적어 두면 사진 상세와 출처 화면에 표시됩니다.
      </p>

      <input
        ref={input}
        id="photo-files"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        onChange={(e) => addFiles(e.target.files)}
      />
      <label
        htmlFor="photo-files"
        className="mt-4 flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-[var(--p-line)] bg-[var(--p-surface)] px-4 py-5 text-center focus-within:border-[var(--p-primary)]"
      >
        <Upload size={22} aria-hidden className="text-[var(--p-primary)]" />
        <span className="text-sm font-bold">사진 선택 (여러 장 가능)</span>
        <span className="text-xs text-[var(--p-muted)]">JPG · PNG · WebP</span>
      </label>

      {drafts.length > 0 && (
        <>
          <ul className="mt-4 space-y-3">
            {drafts.map((d, i) => (
              <li key={d.key} className="flex gap-3 rounded-2xl border border-[var(--p-line)] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.preview}
                  alt={`올릴 사진 ${i + 1} 미리보기`}
                  className="h-auto w-24 shrink-0 self-start rounded-lg"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <TagSelects
                    idPrefix={`draft-${i}`}
                    style={d.style}
                    space={d.space}
                    onChange={(p) => patch(d.key, p)}
                  />
                  <div>
                    <label htmlFor={`draft-${i}-title`} className={labelCls}>
                      제목 (선택)
                    </label>
                    <input
                      id={`draft-${i}-title`}
                      className="p-input !min-h-[44px]"
                      value={d.title}
                      maxLength={80}
                      onChange={(e) => patch(d.key, { title: e.target.value })}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      role={d.state === "error" ? "alert" : undefined}
                      className={`text-xs font-semibold ${d.state === "error" ? "text-[var(--p-danger)]" : "text-[var(--p-muted)]"}`}
                    >
                      {d.state === "uploading" ? "올리는 중…" : d.state === "error" ? d.error : ""}
                    </span>
                    <button
                      type="button"
                      className="min-h-[44px] px-2 text-xs text-[var(--p-muted)] underline"
                      disabled={busy}
                      onClick={() => setDrafts((cur) => cur.filter((x) => x.key !== d.key))}
                    >
                      빼기
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <fieldset className="mt-4 space-y-3 rounded-2xl bg-[var(--p-surface)] p-4">
            <legend className="sr-only">출처 정보</legend>
            <p className="text-xs font-bold text-[var(--p-muted)]">이번에 올리는 사진 전체에 적용 (선택)</p>
            <div>
              <label htmlFor="photo-source" className={labelCls}>
                출처 링크 (예: Behance 프로젝트 주소)
              </label>
              <input
                id="photo-source"
                type="url"
                inputMode="url"
                className="p-input !min-h-[44px]"
                placeholder="https://www.behance.net/gallery/…"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="photo-author" className={labelCls}>
                작가·저작권자 이름
              </label>
              <input
                id="photo-author"
                className="p-input !min-h-[44px]"
                value={author}
                maxLength={60}
                onChange={(e) => setAuthor(e.target.value)}
              />
            </div>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
              <input type="checkbox" checked={permission} onChange={(e) => setPermission(e.target.checked)} />
              <span className="text-sm">작가에게 사용 허락을 받았습니다 (또는 직접 찍은·우리 회사 사진입니다)</span>
            </label>
          </fieldset>

          <button
            type="button"
            className="p-btn p-btn-primary mt-4 w-full"
            disabled={busy || pending.length === 0}
            onClick={uploadAll}
          >
            {busy ? "올리는 중…" : `${pending.length}장 올리기`}
          </button>
        </>
      )}
      {notice && (
        <p role="status" className="mt-3 text-sm font-semibold text-[var(--p-accent-strong)]">
          {notice}
        </p>
      )}
    </section>
  );
}

export interface AdminPhoto {
  id: string;
  style: string;
  space: string;
  title: string | null;
  sourceUrl: string | null;
  author: string | null;
  permissionConfirmed: boolean;
  status: string;
  thumb: string;
  width: number;
  height: number;
}

/** 올린 사진 한 장 — 공개/숨김, 태그·출처 수정, 삭제 */
export function PhotoAdminItem({ photo }: { photo: AdminPhoto }) {
  const router = useRouter();
  const [form, setForm] = useState({
    style: photo.style,
    space: photo.space,
    title: photo.title ?? "",
    sourceUrl: photo.sourceUrl ?? "",
    author: photo.author ?? "",
    permissionConfirmed: photo.permissionConfirmed,
  });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hidden = photo.status === "hidden";

  async function call(method: "PATCH" | "DELETE", body?: unknown) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/public/lead-admin/photos/${photo.id}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !data?.success) throw new Error(data?.error || "저장하지 못했습니다");
      router.refresh();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const styleName = STYLES.find((s) => s.slug === photo.style)?.name ?? photo.style;
  const spaceName = SPACES.find((s) => s.slug === photo.space)?.name ?? photo.space;

  return (
    <li className={`rounded-2xl border border-[var(--p-line)] p-3 ${hidden ? "bg-[var(--p-surface)]" : "bg-white"}`}>
      <div className="flex gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.thumb}
          alt={`${styleName} ${spaceName} 사진`}
          width={photo.width}
          height={photo.height}
          loading="lazy"
          className={`h-auto w-24 shrink-0 self-start rounded-lg ${hidden ? "opacity-50" : ""}`}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">
            {photo.title || `${styleName} ${spaceName}`}
            {hidden && (
              <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-bold text-gray-700">숨김</span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-[var(--p-muted)]">
            {styleName} · {spaceName}
            {photo.author ? ` · © ${photo.author}` : " · 작가 미입력"}
            {photo.permissionConfirmed ? " · 허락 확인" : ""}
          </p>
          {photo.sourceUrl && <p className="truncate text-xs text-[var(--p-muted)]">{photo.sourceUrl}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="p-chip !min-h-[40px] gap-1 !text-[13px]"
              disabled={busy}
              onClick={() => call("PATCH", { status: hidden ? "published" : "hidden" })}
            >
              {hidden ? <Eye size={15} aria-hidden /> : <EyeOff size={15} aria-hidden />}
              {hidden ? "공개하기" : "숨기기"}
            </button>
            <button
              type="button"
              className="p-chip !min-h-[40px] !text-[13px]"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              수정
            </button>
            <button
              type="button"
              className="p-chip !min-h-[40px] gap-1 !text-[13px] !text-[var(--p-danger)]"
              disabled={busy}
              onClick={() => {
                if (window.confirm("이 사진을 삭제할까요? 되돌릴 수 없습니다.")) void call("DELETE");
              }}
            >
              <Trash2 size={15} aria-hidden />
              삭제
            </button>
          </div>
        </div>
      </div>

      {open && (
        <form
          className="mt-3 space-y-2 border-t border-[var(--p-line)] pt-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await call("PATCH", form)) setOpen(false);
          }}
        >
          <TagSelects
            idPrefix={`edit-${photo.id}`}
            style={form.style}
            space={form.space}
            onChange={(p) => setForm((f) => ({ ...f, ...p }))}
          />
          {(
            [
              ["title", "제목", "text"],
              ["sourceUrl", "출처 링크", "url"],
              ["author", "작가·저작권자 이름", "text"],
            ] as const
          ).map(([key, label, type]) => (
            <div key={key}>
              <label htmlFor={`edit-${photo.id}-${key}`} className={labelCls}>
                {label}
              </label>
              <input
                id={`edit-${photo.id}-${key}`}
                type={type}
                className="p-input !min-h-[44px]"
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            </div>
          ))}
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={form.permissionConfirmed}
              onChange={(e) => setForm((f) => ({ ...f, permissionConfirmed: e.target.checked }))}
            />
            <span className="text-sm">사용 허락을 받았습니다</span>
          </label>
          <button type="submit" className="p-btn p-btn-dark !min-h-[44px] w-full text-sm" disabled={busy}>
            {busy ? "저장 중…" : "저장"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-[var(--p-danger)]">
          {error}
        </p>
      )}
    </li>
  );
}
