import { Tag } from "lucide-react";

export type Wish = { id: string; title: string; comment: string; url: string | null; image_url: string | null; price: string | null };

export function WishItem({ w, children }: { w: Wish; children?: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-xl bg-muted p-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {w.image_url && <img src={w.image_url} alt="" loading="lazy" className="size-16 shrink-0 rounded-lg bg-white object-cover" />}
      <div className="min-w-0 flex-1">
        <p className="font-bold">{w.title}</p>
        {w.price && <p className="flex items-center gap-1 text-sm font-semibold text-pine"><Tag aria-hidden className="size-3.5" />{w.price}</p>}
        {w.comment && <p className="text-sm text-muted-foreground">{w.comment}</p>}
        {w.url && (
          <a href={w.url} target="_blank" rel="noopener noreferrer nofollow" className="block truncate text-sm text-primary underline">
            {new URL(w.url).hostname}
          </a>
        )}
      </div>
      {children}
    </li>
  );
}
