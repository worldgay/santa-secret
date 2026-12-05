"use client";

import { Gift, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useT } from "@/components/i18n";
import { cn } from "@/lib/utils";

export type Pair = { giver_name: string; giver_avatar: string | null; receiver_name: string; receiver_avatar: string | null };

/** Reveal pairs one per slide, story-style: tap right half (or →) for next, left half (or ←) for back. */
export function RevealStories({ pairs }: { pairs: Pair[] }) {
  const t = useT().reveal;
  const last = pairs.length + 1; // slide 0 = intro, 1..n = pairs, n+1 = outro
  const [i, setI] = useState(0);
  const go = (d: number) => setI((v) => Math.min(last, Math.max(0, v + d)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const pair = i >= 1 && i <= pairs.length ? pairs[i - 1] : null;
  // Alternate wax and ribbon colours so each slide reads as a new page.
  const tone = i % 2 ? "bg-ribbon" : "bg-wax";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.title}
      className={cn("relative mx-auto flex aspect-[9/14] max-h-[70vh] w-full max-w-sm flex-col overflow-hidden rounded-3xl p-5 text-wax-foreground shadow-lg transition-colors duration-300", tone)}
    >
      <div aria-hidden className="flex gap-1">
        {Array.from({ length: last + 1 }, (_, k) => (
          <span key={k} className={cn("h-1 flex-1 rounded-full", k <= i ? "bg-current" : "bg-current/30")} />
        ))}
      </div>

      <div key={i} aria-live="polite" className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        {i === 0 && (
          <div className="story-in space-y-3">
            <h2 className="text-3xl font-bold">{t.title}</h2>
            <p className="text-wax-foreground/80">{t.pairs(pairs.length)}</p>
            <p className="pt-6 text-sm text-wax-foreground/70">{t.tapHint}</p>
          </div>
        )}
        {pair && (
          <>
            <div className="story-from-top flex flex-col items-center gap-2">
              <Avatar name={pair.giver_name} url={pair.giver_avatar} size={88} />
              <p className="max-w-full truncate font-heading text-2xl font-bold">{pair.giver_name}</p>
            </div>
            <p className="story-in flex items-center gap-2 text-sm text-wax-foreground/80" style={{ animationDelay: "150ms" }}>
              <Gift aria-hidden className="size-4" />
              {t.gives}
            </p>
            <div className="story-from-bottom flex flex-col items-center gap-2" style={{ animationDelay: "300ms" }}>
              <Avatar name={pair.receiver_name} url={pair.receiver_avatar} size={88} />
              <p className="max-w-full truncate font-heading text-2xl font-bold">{pair.receiver_name}</p>
            </div>
          </>
        )}
        {i === last && (
          <div className="story-in w-full space-y-4">
            <h2 className="text-2xl font-bold">{t.thanks}</h2>
            <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
              {pairs.map((p, k) => (
                <li key={k} className="truncate">
                  {p.giver_name} <span className="text-wax-foreground/70">{t.gives}</span> {p.receiver_name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {i === last ? (
        <button
          type="button"
          onClick={() => setI(0)}
          className="relative z-10 mx-auto flex h-11 items-center gap-2 rounded-full bg-card px-5 text-sm font-bold text-foreground transition-transform active:scale-[0.97]"
        >
          <RotateCcw aria-hidden className="size-4" />
          {t.again}
        </button>
      ) : null}

      {/* Tap zones: left third goes back, the rest goes forward (story convention). */}
      <button type="button" aria-label={t.prev} disabled={i === 0} onClick={() => go(-1)} className="absolute inset-y-0 left-0 w-1/3 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-current disabled:cursor-default" />
      {i < last && (
        <button type="button" aria-label={t.next} onClick={() => go(1)} className="absolute inset-y-0 right-0 w-2/3 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-current" />
      )}
      <p className="sr-only">{`${i + 1} / ${last + 1}`}</p>
    </section>
  );
}
