import type { MetadataRoute } from "next";

// Installable from the browser: "Add to Home screen" on Android and iPhone opens full-screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Тайный Санта",
    short_name: "Тайный Санта",
    description: "Анонимный обмен подарками",
    start_url: "/groups",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    lang: "ru",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
