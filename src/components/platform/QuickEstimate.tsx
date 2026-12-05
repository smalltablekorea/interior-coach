"use client";

import { useMemo, useState } from "react";
import { PROPERTY_TYPES, SCOPE_OPTIONS, SIDO } from "@/lib/platform/taxonomy";
import {
  ESTIMATE_MAX_PYEONG,
  ESTIMATE_MIN_PYEONG,
  formatManwon,
  quickEstimate,
} from "@/lib/platform/quick-estimate";
import LeadForm from "./LeadForm";
import { trackEvent } from "./tracking";

const SCOPES = SCOPE_OPTIONS.filter((o) => o.value !== "undecided");

export default function QuickEstimate({ defaultSido, defaultGu }: { defaultSido?: string; defaultGu?: string }) {
  const [area, setArea] = useState("");
  const [propertyType, setPropertyType] = useState("residential");
  const [scope, setScope] = useState<string[]>(["full"]);
  const [sido, setSido] = useState(defaultSido ?? "");
  const [shown, setShown] = useState(false);
  const [error, setError] = useState("");

  const n = Number(area);
  const estimate = useMemo(
    () => (propertyType === "residential" && n > 0 ? quickEstimate(n, scope) : null),
    [n, scope, propertyType],
  );
  const outOfRange = n > 0 && (n < ESTIMATE_MIN_PYEONG || n > ESTIMATE_MAX_PYEONG);

  const toggleScope = (v: string) =>
    setScope((cur) => {
      if (v === "full") return ["full"];
      const base = cur.filter((x) => x !== "full");
      const next = base.includes(v) ? base.filter((x) => x !== v) : [...base, v];
      return next.length ? next : ["full"];
    });

  const onCalc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!n || n < 1) return setError("평형을 숫자로 입력해 주세요");
    if (!sido) return setError("지역을 선택해 주세요");
    setError("");
    setShown(true);
    trackEvent("quick_estimate_view", { area: n, property_type: propertyType });
    requestAnimationFrame(() => document.getElementById("qe-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const labelCls = "mb-1.5 block text-sm font-bold";

  return (
    <div>
      <form onSubmit={onCalc} noValidate className="space-y-5 rounded-3xl border border-[var(--p-line)] p-5 md:p-6">
        <div className="grid grid-cols-2 gap-5">
          <div>
            <label htmlFor="qe-area" className={labelCls}>
              평형
            </label>
            <div className="relative">
              <input
                id="qe-area"
                className="p-input pr-10"
                inputMode="numeric"
                value={area}
                onChange={(e) => {
                  setArea(e.target.value.replace(/[^0-9]/g, "").slice(0, 4));
                  setShown(false);
                }}
                placeholder="32"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-[var(--p-muted)]">평</span>
            </div>
          </div>
          <div>
            <label htmlFor="qe-sido" className={labelCls}>
              지역
            </label>
            <select id="qe-sido" className="p-input" value={sido} onChange={(e) => setSido(e.target.value)}>
              <option value="">선택</option>
              {SIDO.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className={labelCls}>주거/상가</legend>
          <div className="flex gap-2">
            {PROPERTY_TYPES.map((p) => (
              <button
                key={p.value}
                type="button"
                className="p-chip flex-1 justify-center !min-h-[48px] !rounded-[10px]"
                aria-pressed={propertyType === p.value}
                onClick={() => {
                  setPropertyType(p.value);
                  setShown(false);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={labelCls}>공사범위</legend>
          <div className="flex flex-wrap gap-2">
            {SCOPES.map((o) => (
              <button key={o.value} type="button" className="p-chip" aria-pressed={scope.includes(o.value)} onClick={() => toggleScope(o.value)}>
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--p-danger)]">
            {error}
          </p>
        )}
        <button type="submit" className="p-btn p-btn-dark w-full !min-h-[54px] text-base">
          대략 견적 범위 보기
        </button>
      </form>

      {shown && (
        <section id="qe-result" aria-live="polite" className="scroll-mt-28 pt-8">
          {estimate ? (
            <div className="rounded-3xl bg-[var(--p-primary-soft)] p-6">
              <p className="text-sm font-bold text-[var(--p-primary)]">
                {sido} · {n}평 · 주거 · {scope.includes("full") ? "전체 리모델링" : "부분 공사"}
              </p>
              <p className="font-en mt-2 text-[32px] font-bold leading-tight text-[var(--p-ink)] md:text-[40px]">
                {formatManwon(estimate.min)} ~ {formatManwon(estimate.max)}
                <span className="text-xl"> 원</span>
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-[var(--p-body)]">
                스몰테이블 견적 엔진의 2026년 인건비·자재 단가 기준, 자재 등급 실속형~컴포트 구간의 직접 공사비
                범위입니다. 경비·이윤·부가세는 포함되지 않았고, 현장 상태(누수·확장·구조 변경)와 자재 선택에 따라
                달라집니다.
                {outOfRange && ` ${ESTIMATE_MIN_PYEONG}~${ESTIMATE_MAX_PYEONG}평 범위를 벗어나 가장 가까운 평형 기준으로 계산했습니다.`}
              </p>
              <p className="mt-2 text-[13px] text-[var(--p-muted)]">포함 공종: {estimate.includes.join(", ")}</p>
            </div>
          ) : (
            <div className="rounded-3xl bg-[var(--p-surface)] p-6">
              <p className="text-lg font-bold">상가는 현장 확인 후 안내해 드립니다</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--p-body)]">
                상업공간은 업종, 설비(급배수·덕트·전기 용량), 소방 조건에 따라 공사비 편차가 커서 평형만으로는 범위를
                제시하지 않습니다. 아래에 연락처를 남겨 주시면 조건을 여쭤보고 견적을 안내해 드립니다.
              </p>
            </div>
          )}

          <h2 className="mb-4 mt-8 text-xl font-extrabold">정확한 견적 상담 신청</h2>
          <LeadForm
            key={`${propertyType}-${n}-${sido}`}
            entryPoint="quick-estimate"
            estimate={estimate ? { min: estimate.min, max: estimate.max } : undefined}
            defaults={{ sido, gu: sido === defaultSido ? defaultGu : undefined, propertyType, areaPyeong: n, scope }}
            submitLabel="정확한 견적 상담 신청"
          />
        </section>
      )}
    </div>
  );
}
