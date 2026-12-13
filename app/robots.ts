import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Admin, APIs, private pages, and the reader (sign-in gated, so a
      // crawler only ever sees the sign-in redirect there).
      disallow: ["/admin", "/api/", "/profile", "/account-issue", "/reader/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
