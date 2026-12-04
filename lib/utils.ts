export { cn } from "cn";

export const TZ = "Asia/Almaty";

/** Today as YYYY-MM-DD in the app's timezone. */
export function today(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

export function fmtDate(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(`${d}T12:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

export function fmtMoney(n: number | null | undefined) {
  return n == null ? "без лимита" : `${n.toLocaleString("ru-RU")} ₸`;
}

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
