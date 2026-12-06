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
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))) // after &amp;: Kaspi double-encodes "&amp;#43;"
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
  const offer = amount ? { amount, currency } : schemaOffer(html);
  const name = BLOCKED.test(title) ? "" : cleanTitle(title);
  return { title: name ? name.slice(0, 200) : undefined, image, price: offer && formatPrice(offer.amount, offer.currency) };
}

// anti-bot and error pages are not product names
const BLOCKED = /antibot|attention required|just a moment|access denied|доступ ограничен/i;

/** Shop SEO noise off the product name: "Купить X в Алматы – Магазин на Kaspi.kz" -> "X". */
export const cleanTitle = (t: string) =>
  t
    .replace(/^купить\s+/iu, "")
    // a tail after a spaced dash or bar that talks about buying, prices or the shop
    .replace(/(?:\s+в\s+[А-ЯЁ]\S*)?\s+[-–—|]\s+[^–—|]*(?:купить|цен|магазин|интернет)[^–—|]*$/iu, "")
    .trim();

/**
 * schema.org Offer anywhere in the page (JSON-LD or an inline script): Kaspi, Flip, Sulpak and most
 * shops ship one. The first Offer/AggregateOffer with a non-empty price or lowPrice wins.
 */
export function schemaOffer(html: string): { amount: string; currency?: string } | undefined {
  for (const [obj] of html.matchAll(/\{[^{}]*"@type"\s*:\s*"(?:Aggregate)?Offer"[^{}]*\}/g)) {
    const amount = /"(?:price|lowPrice)"\s*:\s*"?(\d[\d.\s]*)/.exec(obj)?.[1];
    if (amount) return { amount, currency: /"priceCurrency"\s*:\s*"([A-Z]{3})"/.exec(obj)?.[1] };
  }
}

const SIGN: Record<string, string> = { KZT: "₸", RUB: "₽", USD: "$", EUR: "€" };

/** "399794.00" + "KZT" -> "399 794 ₸"; unknown currencies keep their code. */
export function formatPrice(amount: string, currency?: string): string | undefined {
  const n = Number(amount.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return undefined;
  const num = n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }).replace(/\s/g, " "); // ru-RU groups with a narrow no-break space
  const cur = currency ? SIGN[currency.toUpperCase()] ?? currency.toUpperCase() : "";
  return `${num}${cur ? ` ${cur}` : ""}`.slice(0, 40);
}

async function html(url: string, headers: Record<string, string>, ms: number) {
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(ms), headers });
    if (!res.ok || !/html|text\/plain/.test(res.headers.get("content-type") ?? "")) return null; // the reader answers text/plain
    return { html: (await res.text()).slice(0, 800_000), url: new URL(res.url) };
  } catch {
    return null;
  }
}

export async function fetchPreview(raw: string): Promise<LinkPreview> {
  const url = await safeUrl(raw);
  if (!url) return {};
  const direct = await html(url.href, { "user-agent": "Mozilla/5.0 (compatible; SantaSecretBot/1.0; +link preview)", accept: "text/html" }, 5000);
  const first = direct ? parsePreview(direct.html, direct.url) : {};
  if (first.price) return first;
  // Kaspi, Sulpak and other shops answer data-center IPs (our server) with 429/403. The public
  // reader r.jina.ai fetches the same public page from its own network; only the product URL is sent.
  const viaReader = await html(`https://r.jina.ai/${url.href}`, { "x-return-format": "html", accept: "text/html" }, 15000);
  const second = viaReader ? parsePreview(viaReader.html, url) : {};
  return { title: second.title ?? first.title, image: second.image ?? first.image, price: second.price };
}
