import type { MetadataRoute } from "next";
import prisma from "@/lib/db";
import { SITE_URL } from "@/lib/site";

// Rebuilt at most once an hour, so a new series shows up without a deploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [mangas, articles] = await Promise.all([
    prisma.manga.findMany({ select: { id: true, updatedAt: true } }),
    prisma.article.findMany({
      where: { publishedAt: { lte: new Date() } },
      select: { id: true, publishedAt: true },
    }),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/manga`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/updates`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/genres`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/pick`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/schedule`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/news`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  return [
    ...staticPages,
    ...mangas.map((manga) => ({
      url: `${SITE_URL}/manga/${manga.id}`,
      lastModified: manga.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...articles.map((article) => ({
      url: `${SITE_URL}/news/${article.id}`,
      lastModified: article.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];
}
