"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LEAD_STATUSES } from "@/lib/platform/lead-schema";

export function LeadAdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      const res = await fetch("/api/public/lead-admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !data?.success) {
        setError(data?.error || "로그인에 실패했습니다");
        return;
      }
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-sm space-y-4 rounded-3xl border border-[var(--p-line)] p-6">
      <div>
        <label htmlFor="lead-admin-pw" className="mb-1.5 block text-sm font-bold">
          관리자 비밀번호
        </label>
        <input
          id="lead-admin-pw"
          type="password"
          className="p-input"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--p-danger)]">
          {error}
        </p>
      )}
      <button type="submit" className="p-btn p-btn-primary w-full" disabled={pending}>
        {pending ? "확인 중…" : "리드 목록 열기"}
      </button>
    </form>
  );
}

export function LeadAdminLogout() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="p-btn p-btn-ghost !min-h-[44px] text-sm"
      onClick={async () => {
        await fetch("/api/public/lead-admin/logout", { method: "POST" });
        router.refresh();
      }}
    >
      로그아웃
    </button>
  );
}

export function LeadStatusSelect({ id, status, name }: { id: string; status: string; name: string }) {
  const [value, setValue] = useState(status);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  return (
    <span className="inline-flex items-center gap-1.5">
      <select
        aria-label={`${name} 상태`}
        className="min-h-[40px] rounded-lg border border-[var(--p-line)] bg-white px-2 text-sm font-semibold"
        value={value}
        disabled={state === "saving"}
        onChange={async (e) => {
          const next = e.target.value;
          const prev = value;
          setValue(next);
          setState("saving");
          const res = await fetch(`/api/public/lead-admin/leads/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: next }),
          }).catch(() => null);
          if (res?.ok) setState("idle");
          else {
            setValue(prev);
            setState("error");
          }
        }}
      >
        {LEAD_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {state === "error" && (
        <span role="alert" className="text-xs text-[var(--p-danger)]">
          저장 실패
        </span>
      )}
    </span>
  );
}
