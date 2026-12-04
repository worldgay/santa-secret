export { cn } from "cn";

export const TZ = "Asia/Almaty";

/** Today as YYYY-MM-DD in the app's timezone. */
export function today(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Same-site path only (blocks //host and /\host open redirects). */
export const safeNext = (n?: unknown) =>
  typeof n === "string" && /^\/(?![/\\])/.test(n) ? n : "/groups";

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
