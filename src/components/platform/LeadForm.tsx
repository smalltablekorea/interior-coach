"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  BUDGET_OPTIONS,
  GU_BY_SIDO,
  PROPERTY_TYPES,
  SCOPE_OPTIONS,
  SIDO,
  TIMING_OPTIONS,
} from "@/lib/platform/taxonomy";
import { getMoodboardIds, useMoodboard } from "./moodboard-store";
import { readUtm, trackLeadConversion } from "./tracking";

export interface LeadFormDefaults {
  sido?: string;
  gu?: string;
  propertyType?: string;
  areaPyeong?: number;
  scope?: string[];
}

interface Props {
  entryPoint: string;
  sourcePhotoId?: string;
  styleResult?: string;
  estimate?: { min: number; max: number };
  defaults?: LeadFormDefaults;
  /** 연락처·지역·동의만 필수로 받는 짧은 폼 (스타일 테스트 결과 등) */
  compact?: boolean;
  submitLabel?: string;
  /** 접수 성공 시 기본 완료 화면 대신 실행 */
  onSuccess?: () => void;
}

type Errors = Partial<Record<"name" | "phone" | "regionSido" | "propertyType" | "areaPyeong" | "scope" | "privacy" | "form", string>>;

function formatPhoneInput(v: string) {
  const d = v.replace(/[^0-9]/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length < 11) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

export default function LeadForm({
  entryPoint,
  sourcePhotoId,
  styleResult,
  estimate,
  defaults,
  compact = false,
  submitLabel = "무료 견적 상담 신청",
  onSuccess,
}: Props) {
  const uid = useId();
  const startedAt = useRef(0);
  const { ids: boardIds } = useMoodboard();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sido, setSido] = useState(defaults?.sido ?? "");
  const [gu, setGu] = useState(defaults?.gu ?? "");
  const [propertyType, setPropertyType] = useState(defaults?.propertyType ?? "");
  const [area, setArea] = useState(defaults?.areaPyeong ? String(defaults.areaPyeong) : "");
  const [scope, setScope] = useState<string[]>(defaults?.scope ?? []);
  const [budget, setBudget] = useState("");
  const [timing, setTiming] = useState("");
  const [message, setMessage] = useState("");
  const [attachBoard, setAttachBoard] = useState(true);
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [website, setWebsite] = useState(""); // 허니팟
  // 한 번 제출을 시도한 뒤에는 입력을 고칠 때마다 오류 표시를 바로 갱신한다.
  const [attempted, setAttempted] = useState(false);
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const guOptions = GU_BY_SIDO[sido];
  const id = (k: string) => `${uid}-${k}`;

  const toggleScope = (v: string) =>
    setScope((cur) => {
      if (v === "full" || v === "undecided") return cur.includes(v) ? [] : [v];
      const base = cur.filter((x) => x !== "full" && x !== "undecided");
      return base.includes(v) ? base.filter((x) => x !== v) : [...base, v];
    });

  function validate(): Errors {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "이름을 2자 이상 입력해 주세요";
    if (!/^01[016789]\d{7,8}$/.test(phone.replace(/[^0-9]/g, ""))) e.phone = "휴대폰 번호를 확인해 주세요";
    if (!sido) e.regionSido = "지역을 선택해 주세요";
    if (!compact) {
      if (!propertyType) e.propertyType = "주거/상가를 선택해 주세요";
      const n = Number(area);
      if (!area || !Number.isFinite(n) || n < 1 || n > 2000) e.areaPyeong = "평형을 숫자로 입력해 주세요";
      if (scope.length === 0) e.scope = "공사범위를 하나 이상 선택해 주세요";
    }
    if (!privacy) e.privacy = "개인정보 수집·이용에 동의해 주세요";
    return e;
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (pending) return;
    const e = validate();
    setAttempted(true);
    setFormError("");
    const firstKey = Object.keys(e)[0];
    if (firstKey) {
      document.getElementById(id(firstKey))?.focus();
      return;
    }
    setPending(true);
    try {
      const utm = readUtm();
      const res = await fetch("/api/public/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          regionSido: sido,
          regionGu: gu || null,
          propertyType: propertyType || null,
          areaPyeong: area ? Number(area) : null,
          scope,
          budget: budget || null,
          timing: timing || null,
          message: message || null,
          entryPoint,
          sourcePhotoId: sourcePhotoId ?? null,
          styleResult: styleResult ?? null,
          moodboard: attachBoard ? getMoodboardIds() : [],
          estimateMin: estimate?.min ?? null,
          estimateMax: estimate?.max ?? null,
          utm: utm
            ? {
                source: utm.source,
                medium: utm.medium,
                campaign: utm.campaign,
                term: utm.term,
                content: utm.content,
                referrer: utm.referrer,
                landingPath: utm.landingPath,
              }
            : {},
          privacyAgreed: true,
          marketingAgreed: marketing,
          website,
          elapsedMs: Date.now() - startedAt.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !data?.success) {
        setFormError(data?.error || "접수 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }
      trackLeadConversion(entryPoint);
      if (onSuccess) onSuccess();
      else setDone(true);
    } catch {
      setFormError("네트워크 연결을 확인하고 다시 시도해 주세요.");
    } finally {
      setPending(false);
    }
  }

  const errors: Errors = attempted ? validate() : {};
  if (formError) errors.form = formError;

  if (done) {
    return (
      <div role="status" className="rounded-2xl border border-[var(--p-line)] bg-white p-6 text-center">
        <CheckCircle2 size={44} className="mx-auto text-[var(--p-accent)]" aria-hidden />
        <h2 className="mt-3 text-xl font-extrabold">상담 신청이 접수되었습니다</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--p-body)]">
          영업일 기준 1일 이내에 남겨 주신 번호로 연락드립니다.
          <br />
          기다리시는 동안 마음에 드는 사진을 더 저장해 두시면 상담이 빨라집니다.
        </p>
        <Link href="/gallery" className="p-btn p-btn-ghost mt-5">
          갤러리 더 둘러보기
        </Link>
      </div>
    );
  }

  const req = <span className="text-[var(--p-danger)]" aria-hidden> *</span>;
  const fieldErr = (k: keyof Errors) =>
    errors[k] ? (
      <p id={id(`${k}-err`)} role="alert" className="mt-1.5 text-[13px] font-medium text-[var(--p-danger)]">
        {errors[k]}
      </p>
    ) : null;
  const labelCls = "mb-1.5 block text-sm font-bold text-[var(--p-ink)]";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={id("name")} className={labelCls}>
            이름{req}
          </label>
          <input
            id={id("name")}
            className="p-input"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? id("name-err") : undefined}
            required
            maxLength={40}
            placeholder="홍길동"
          />
          {fieldErr("name")}
        </div>
        <div>
          <label htmlFor={id("phone")} className={labelCls}>
            휴대폰{req}
          </label>
          <input
            id={id("phone")}
            className="p-input"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? id("phone-err") : undefined}
            required
            placeholder="010-1234-5678"
          />
          {fieldErr("phone")}
        </div>
      </div>

      <div className="grid gap-5 grid-cols-2">
        <div>
          <label htmlFor={id("regionSido")} className={labelCls}>
            지역 (시/도){req}
          </label>
          <select
            id={id("regionSido")}
            className="p-input"
            value={sido}
            onChange={(e) => {
              setSido(e.target.value);
              setGu("");
            }}
            aria-invalid={Boolean(errors.regionSido)}
            aria-describedby={errors.regionSido ? id("regionSido-err") : undefined}
            required
          >
            <option value="">선택</option>
            {SIDO.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {fieldErr("regionSido")}
        </div>
        <div>
          <label htmlFor={id("gu")} className={labelCls}>
            시/구
          </label>
          {guOptions ? (
            <select id={id("gu")} className="p-input" value={gu} onChange={(e) => setGu(e.target.value)}>
              <option value="">선택</option>
              {guOptions.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={id("gu")}
              className="p-input"
              value={gu}
              onChange={(e) => setGu(e.target.value)}
              maxLength={30}
              placeholder="예: 해운대구"
            />
          )}
        </div>
      </div>

      <div className="grid gap-5 grid-cols-2">
        <fieldset>
          <legend className={labelCls}>
            주거/상가{!compact && req}
          </legend>
          <div className="flex gap-2">
            {PROPERTY_TYPES.map((p, i) => (
              <button
                key={p.value}
                id={i === 0 ? id("propertyType") : undefined}
                type="button"
                className="p-chip flex-1 justify-center !min-h-[48px] !rounded-[10px]"
                aria-pressed={propertyType === p.value}
                onClick={() => setPropertyType(propertyType === p.value ? "" : p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
          {fieldErr("propertyType")}
        </fieldset>
        <div>
          <label htmlFor={id("areaPyeong")} className={labelCls}>
            평형{!compact && req}
          </label>
          <div className="relative">
            <input
              id={id("areaPyeong")}
              className="p-input pr-10"
              inputMode="numeric"
              value={area}
              onChange={(e) => setArea(e.target.value.replace(/[^0-9]/g, "").slice(0, 4))}
              aria-invalid={Boolean(errors.areaPyeong)}
              aria-describedby={errors.areaPyeong ? id("areaPyeong-err") : undefined}
              placeholder="32"
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[var(--p-muted)]">
              평
            </span>
          </div>
          {fieldErr("areaPyeong")}
        </div>
      </div>

      <fieldset>
        <legend className={labelCls}>
          공사범위{!compact && req} <span className="font-normal text-[var(--p-muted)]">(여러 개 선택 가능)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {SCOPE_OPTIONS.map((o, i) => (
            <button
              key={o.value}
              id={i === 0 ? id("scope") : undefined}
              type="button"
              className="p-chip"
              aria-pressed={scope.includes(o.value)}
              onClick={() => toggleScope(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
        {fieldErr("scope")}
      </fieldset>

      <div className="grid gap-5 grid-cols-2">
        <div>
          <label htmlFor={id("budget")} className={labelCls}>
            예산대
          </label>
          <select id={id("budget")} className="p-input" value={budget} onChange={(e) => setBudget(e.target.value)}>
            <option value="">선택</option>
            {BUDGET_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id("timing")} className={labelCls}>
            희망 시기
          </label>
          <select id={id("timing")} className="p-input" value={timing} onChange={(e) => setTiming(e.target.value)}>
            <option value="">선택</option>
            {TIMING_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!compact && (
        <div>
          <label htmlFor={id("message")} className={labelCls}>
            남기실 말씀
          </label>
          <textarea
            id={id("message")}
            className="p-input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            placeholder="현재 상태, 원하는 분위기, 통화 가능한 시간 등을 적어 주세요."
          />
        </div>
      )}

      {boardIds.length > 0 && (
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl bg-[var(--p-primary-soft)] px-4 py-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[var(--p-primary)]"
            checked={attachBoard}
            onChange={(e) => setAttachBoard(e.target.checked)}
          />
          <span className="text-sm font-semibold text-[var(--p-ink)]">
            저장한 무드보드 사진 {boardIds.length}장을 함께 보내기
          </span>
        </label>
      )}

      {/* 허니팟 — 사람에게는 보이지 않고 탭으로도 닿지 않는다 */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          홈페이지 주소는 비워 두세요
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <div className="space-y-1 rounded-xl border border-[var(--p-line)] p-4">
        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-2">
          <input
            id={id("privacy")}
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--p-primary)]"
            checked={privacy}
            onChange={(e) => setPrivacy(e.target.checked)}
            aria-invalid={Boolean(errors.privacy)}
            aria-describedby={id("privacy-desc")}
            required
          />
          <span className="text-sm text-[var(--p-ink)]">
            <strong>[필수]</strong> 개인정보 수집·이용에 동의합니다.
          </span>
        </label>
        <p id={id("privacy-desc")} className="pl-8 text-[13px] leading-relaxed text-[var(--p-muted)]">
          수집 항목: 이름, 휴대폰, 지역, 주거/상가, 평형, 공사범위, 예산대, 희망 시기, 저장한 사진, 유입경로 · 목적:
          인테리어 견적 상담 및 연락 · 보유 기간: 상담 종료 후 1년(동의 철회 시 즉시 파기). 동의하지 않으실 수
          있으며, 이 경우 상담 신청이 어렵습니다.{" "}
          <Link href="/privacy" target="_blank" className="font-semibold text-[var(--p-primary)] underline">
            개인정보처리방침 보기
          </Link>
        </p>
        {fieldErr("privacy")}
        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 py-2">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--p-primary)]"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
          />
          <span className="text-sm text-[var(--p-ink)]">
            <strong className="font-semibold text-[var(--p-muted)]">[선택]</strong> 인테리어 정보·이벤트 등 마케팅
            정보 수신(문자·카카오톡)에 동의합니다.
          </span>
        </label>
      </div>

      {errors.form && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-[var(--p-danger)]">
          {errors.form}
        </p>
      )}

      <button type="submit" className="p-btn p-btn-primary w-full !min-h-[54px] text-base" disabled={pending}>
        {pending ? "접수 중…" : submitLabel}
      </button>
      <p className="text-center text-[13px] text-[var(--p-muted)]">상담은 무료이며, 계약을 강요하지 않습니다.</p>
    </form>
  );
}
