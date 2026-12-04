import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type LinkPreview = { title?: string; image?: string; price?: string };

const PRIVATE = [/^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^::1$/, /^f[cd]/i, /^fe80/i, /^::ffff:/i];

const isPrivate = (ip: string) => PRIVATE.some((r) => r.test(ip));

// ponytail: checks DNS once before fetch (no per-redirect re-check); good enough for public og-tag scraping
async function safeUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !["80", "443"].includes(u.port))) return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
  const ips = isIP(host) ? [host] : (await lookup(host, { all: true }).catch(() => [])).map((a) => a.address);
  if (ips.length === 0 || ips.some(isPrivate)) return null;
  return u;
}

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")
    .trim();

/** Pulls <meta property|name|itemprop="key" content="..."> in either attribute order. */
export function meta(html: string, keys: string[]): string | undefined {
  for (const k of keys) {
    const esc = k.replace(/[.:]/g, "\\$&");
    const m =
      new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${esc}["'][^>]*content=["']([^"']+)["']`, "i").exec(html) ??
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${esc}["']`, "i").exec(html);
    if (m) return decode(m[1]);
  }
}

export function parsePreview(html: string, base: URL): LinkPreview {
  const title = meta(html, ["og:title", "twitter:title"]) ?? decode(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "");
  let image = meta(html, ["og:image:secure_url", "og:image", "twitter:image"]);
  if (image) {
    try {
      image = new URL(image, base).toString().replace(/^http:/, "https:");
    } catch {
      image = undefined;
    }
  }
  const amount = meta(html, ["product:price:amount", "og:price:amount", "price"]);
  const currency = meta(html, ["product:price:currency", "og:price:currency", "priceCurrency"]);
  const price = amount ? `${amount}${currency ? ` ${currency}` : ""}`.slice(0, 40) : undefined;
  return { title: title ? title.slice(0, 200) : undefined, image, price };
}

export async function fetchPreview(raw: string): Promise<LinkPreview> {
  const url = await safeUrl(raw);
  if (!url) return {};
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; SantaSecretBot/1.0; +link preview)", accept: "text/html" },
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("html")) return {};
    const html = (await res.text()).slice(0, 500_000);
    return parsePreview(html, new URL(res.url));
  } catch {
    return {};
  }
}
