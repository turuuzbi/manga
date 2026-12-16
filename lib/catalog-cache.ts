import { unstable_cache } from "next/cache";
import prisma from "@/lib/db";

/**
 * Shared, reader-independent data for the public pages, cached so a visit does
 * not have to wake the database. Every signed-out visit (and every crawler)
 * used to run these queries; now they run at most once per window. Admin
 * changes expire the cache at once (revalidateSeriesSurfaces); the window is
 * only the fallback.
 *
 * unstable_cache stores JSON, so Dates come back as strings. The loaders here
 * turn them into ISO strings themselves, so the types say what callers get.
 */
export const CATALOG_TAG = "public-catalog";
const CATALOG_WINDOW_SECONDS = 120;

async function loadHomeMangasUncached() {
  const rows = await prisma.manga.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      chapters: {
        orderBy: { publishedAt: "desc" },
        take: 1,
        select: { id: true, chapterNumber: true, publishedAt: true },
      },
      genres: { include: { genre: true } },
      _count: { select: { chapters: true } },
    },
  });

  return rows.map(({ createdAt, updatedAt, chapters, ...rest }) => ({
    ...rest,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    chapters: chapters.map((chapter) => ({
      ...chapter,
      publishedAt: chapter.publishedAt.toISOString(),
    })),
  }));
}

/** Every series with its newest chapter, genres and chapter count. */
export const loadHomeMangas = unstable_cache(
  loadHomeMangasUncached,
  ["home-mangas-v1"],
  { revalidate: CATALOG_WINDOW_SECONDS, tags: [CATALOG_TAG] },
);

export type HomeManga = Awaited<ReturnType<typeof loadHomeMangas>>[number];

/** Genres that something is filed under, with their series counts. */
export const loadGenreFilters = unstable_cache(
  async () => {
    const genres = await prisma.genre.findMany({
      // Only tags something is actually filed under. Admin writes prune empty
      // genres, but filtering here means a stale row can never reach a reader
      // even in the window before that runs.
      where: { mangas: { some: {} } },
      orderBy: { name: "asc" },
      include: { _count: { select: { mangas: true } } },
    });
    return genres.map((genre) => ({
      name: genre.name,
      mangaCount: genre._count.mangas,
    }));
  },
  ["genre-filters-v1"],
  { revalidate: CATALOG_WINDOW_SECONDS, tags: [CATALOG_TAG] },
);
