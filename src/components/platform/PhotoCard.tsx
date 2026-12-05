import { Link } from "@/i18n/navigation";
import { STYLES, SPACES } from "@/lib/platform/taxonomy";
import { photoCredit, type PhotoLite } from "@/lib/platform/photo-types";
import PhotoImage from "./PhotoImage";
import SaveButton from "./SaveButton";

const styleName = (slug: string) => STYLES.find((s) => s.slug === slug)?.name ?? "";
const spaceName = (slug: string) => SPACES.find((s) => s.slug === slug)?.name ?? "";

export default function PhotoCard({
  photo,
  priority,
  sizes = "(min-width: 1100px) 25vw, (min-width: 768px) 33vw, 50vw",
}: {
  photo: PhotoLite;
  priority?: boolean;
  sizes?: string;
}) {
  const label = `${styleName(photo.style)} ${spaceName(photo.space)}`;
  return (
    <figure className="group relative">
      <Link href={`/photo/${photo.id}`} className="block overflow-hidden rounded-2xl bg-[var(--p-surface)]">
        <PhotoImage
          photo={photo}
          alt={`${styleName(photo.style)} 스타일 ${spaceName(photo.space)} 인테리어 사진`}
          sizes={sizes}
          priority={priority}
          className="transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>
      <SaveButton id={photo.id} />
      <figcaption className="mt-1.5 px-0.5">
        <span className="block text-[13px] font-semibold text-[var(--p-ink)]">{label}</span>
        {photoCredit(photo) && (
          <span className="block truncate text-[11px] text-[var(--p-muted)]">{photoCredit(photo)}</span>
        )}
      </figcaption>
    </figure>
  );
}
