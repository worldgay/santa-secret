import { describe, expect, it } from "vitest";
import { fetchPreview, parsePreview } from "./link-preview";

describe("link preview", () => {
  it("reads og tags in any attribute order", () => {
    const html = `<head><title>Fallback</title>
      <meta property="og:title" content="Плед &quot;Олень&quot;">
      <meta content="/img/p.jpg" property="og:image">
      <meta property="product:price:amount" content="12990"><meta property="product:price:currency" content="KZT"></head>`;
    expect(parsePreview(html, new URL("http://shop.kz/item/1"))).toEqual({
      title: 'Плед "Олень"',
      image: "https://shop.kz/img/p.jpg",
      price: "12 990 ₸",
    });
  });

  it("reads a schema.org Offer when there is no price meta (Kaspi, Flip, Sulpak shapes)", () => {
    const kaspi = `<script type="application/ld+json">{"@type":"Product","offers":[{"@type":"AggregateOffer","lowPrice":null},
      {"@type":"Offer","price":"399794","priceCurrency":"KZT"}]}</script>`;
    expect(parsePreview(kaspi, new URL("https://kaspi.kz/shop/p/x-1/")).price).toBe("399 794 ₸");
    const sulpak = `<script>window.p = {"offers": { "@type": "Offer", "availability": "InStock", "price": "39990.50", "priceCurrency": "RUB" }}</script>`;
    expect(parsePreview(sulpak, new URL("https://sulpak.kz/g/x")).price).toBe("39 990,5 ₽");
    expect(parsePreview(`{"@type":"Offer","price":"0"}`, new URL("https://a.b")).price).toBeUndefined();
  });

  it("drops shop SEO noise from titles", () => {
    const og = (t: string) => parsePreview(`<meta property="og:title" content="${t}">`, new URL("https://a.b")).title;
    expect(og("Купить Смартфон Apple iPhone 15 128Gb NanoSIM&amp;#43;eSIM черный в Алматы – Магазин на Kaspi.kz")).toBe("Смартфон Apple iPhone 15 128Gb NanoSIM+eSIM черный");
    expect(og("Набор «Vamp!» — Купить на Flip.kz")).toBe("Набор «Vamp!»");
    expect(og("Перфоратор ARG RH 1500-32 5 Дж, SDS-Plus в Алматы - цены, купить в интернет-магазине Sulpak")).toBe("Перфоратор ARG RH 1500-32 5 Дж, SDS-Plus");
    expect(og("Носки в Горошек - красные")).toBe("Носки в Горошек - красные");
  });

  it("falls back to <title>", () => {
    expect(parsePreview("<title> Носки </title>", new URL("https://a.b")).title).toBe("Носки");
  });

  it("refuses private and non-http targets", async () => {
    for (const u of ["http://127.0.0.1/", "http://localhost:3000/", "http://169.254.169.254/latest", "file:///etc/passwd", "http://10.0.0.1/", "http://[::1]/"]) {
      expect(await fetchPreview(u)).toEqual({});
    }
  });
});
