import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Lets phones add the site to the home screen and open it like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "ЮҮМЭ",
    description: SITE_DESCRIPTION,
    lang: "mn",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff7f2",
    theme_color: "#e8637e",
    categories: ["books", "entertainment"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Миний сан", url: "/library", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
      { name: "Сүүлийн шинэчлэл", url: "/updates", icons: [{ src: "/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
