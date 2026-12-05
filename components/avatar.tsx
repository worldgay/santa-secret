import { cn } from "@/lib/utils";

// 700 shades keep the white initial above 4.5:1.
const COLORS = ["bg-red-700", "bg-emerald-700", "bg-amber-700", "bg-sky-700", "bg-rose-700", "bg-teal-700"];

export function Avatar({ name, url, size = 40, className }: { name: string; url?: string | null; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" style={style} className={cn("shrink-0 rounded-full object-cover ring-2 ring-card", className)} />;
  }
  const color = COLORS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <span
      style={{ ...style, fontSize: size * 0.42 }}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-card", color, className)}
      aria-hidden
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
