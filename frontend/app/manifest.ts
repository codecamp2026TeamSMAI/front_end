import type { MetadataRoute } from "next";

// Served by Next.js at /manifest.webmanifest and linked in <head> automatically.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Sport po dzwonku",
    short_name: "Sport po dzwonku",
    description: "Znajdź i zarezerwuj szkolne obiekty sportowe dostępne po lekcjach w Lublinie.",
    lang: "pl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f5f5ef",
    theme_color: "#f5f5ef",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
