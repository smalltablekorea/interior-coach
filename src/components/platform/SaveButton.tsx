"use client";

import { Heart } from "lucide-react";
import { useMoodboard } from "./moodboard-store";
import { trackEvent } from "./tracking";

export default function SaveButton({ id, variant = "icon" }: { id: string; variant?: "icon" | "full" }) {
  const { has, toggle } = useMoodboard();
  const saved = has(id);
  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!saved) trackEvent("moodboard_save", { photo_id: id });
    toggle(id);
  };

  if (variant === "full") {
    return (
      <button type="button" onClick={onClick} aria-pressed={saved} className="p-btn p-btn-ghost w-full">
        <Heart size={18} aria-hidden fill={saved ? "#ef4444" : "none"} color={saved ? "#ef4444" : "currentColor"} />
        {saved ? "무드보드에 저장됨" : "무드보드에 저장"}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "무드보드에서 빼기" : "무드보드에 저장"}
      className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition-transform active:scale-90"
    >
      <Heart size={20} aria-hidden fill={saved ? "#ef4444" : "none"} color={saved ? "#ef4444" : "#111827"} />
    </button>
  );
}
