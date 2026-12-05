"use client";

import { useState } from "react";
import type { PhotoLite } from "@/lib/platform/photo-types";
import PhotoCard from "./PhotoCard";

/** 메이슨리 그리드 + "더 보기". 첫 화면 분량만 그려 초기 로딩을 가볍게 한다. */
export default function GalleryGrid({
  photos,
  initial = 16,
  step = 16,
  priorityCount = 2,
}: {
  photos: PhotoLite[];
  initial?: number;
  step?: number;
  priorityCount?: number;
}) {
  const [count, setCount] = useState(initial);
  const shown = photos.slice(0, count);
  return (
    <>
      <div className="p-masonry">
        {shown.map((p, i) => (
          <PhotoCard key={p.id} photo={p} priority={i < priorityCount} />
        ))}
      </div>
      {count < photos.length && (
        <div className="mt-6 flex justify-center">
          <button type="button" className="p-btn p-btn-ghost" onClick={() => setCount((c) => c + step)}>
            사진 더 보기 ({photos.length - count}장 남음)
          </button>
        </div>
      )}
    </>
  );
}
