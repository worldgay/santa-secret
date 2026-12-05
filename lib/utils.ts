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

/**
 * Cookie attributes for everything we set. Telegram Web runs the Mini App in an iframe on
 * web.telegram.org, where Lax cookies are never sent, so the session would drop after login.
 * Lax stays in dev, where plain http (e.g. a LAN IP) can't carry Secure cookies.
 * CSRF: server actions check Origin; no cookie-authenticated route handlers.
 */
export const cookieAttrs =
  process.env.NODE_ENV === "production" ? ({ sameSite: "none", secure: true } as const) : ({ sameSite: "lax" } as const);

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Accounts made by "try it in a minute" live under a reserved domain and never get email. */
export const DEMO_DOMAIN = "demo.santa-secret.invalid";
export const isDemoEmail = (email: string) => email.endsWith(`@${DEMO_DOMAIN}`);

/** Bell entry from a bot message: the text without its link, and the link as a site path. */
export function bellEntry(text: string) {
  const link = /https?:\/\/\S+/.exec(text)?.[0];
  const body = (link ? text.replace(link, "") : text)
    .replace(/[:\s]+$/, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return { body, url: link ? new URL(link).pathname : null };
}
