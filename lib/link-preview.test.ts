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
      price: "12990 KZT",
    });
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
