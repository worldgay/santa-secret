"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Live countdown to `target` (ISO time). Renders after mount only, so server and client HTML agree;
 * the row keeps its height meanwhile. At zero it refreshes the page: the server then runs the due draw.
 */
export function Countdown({ target, label, units }: { target: string; label: string; units: string[] }) {
  const router = useRouter();
  const [now, setNow] = useState<number | null>(null);
  const end = new Date(target).getTime();

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const left = now === null ? null : Math.max(0, end - now);
  useEffect(() => {
    if (left === 0) router.refresh();
  }, [left, router]);

  const s = Math.floor((left ?? 0) / 1000);
  const parts = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span role="timer" aria-label={`${label}: ${parts[0]} ${units[0]} ${parts[1]} ${units[1]}`} className="flex min-h-8 items-baseline gap-2 font-heading tabular-nums">
        {left !== null &&
          parts.map((v, i) => (
            <span key={units[i]} aria-hidden>
              <span className="text-xl font-bold">{i === 0 ? v : String(v).padStart(2, "0")}</span>
              <span className="ml-0.5 text-xs text-muted-foreground">{units[i]}</span>
            </span>
          ))}
      </span>
    </div>
  );
}
