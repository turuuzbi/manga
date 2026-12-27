import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import type { HomeManga } from "@/lib/catalog-cache";
import { getViewerFeedFlags } from "@/lib/chapter-feed";
import { resolvePaywalledChapters } from "@/lib/plans";

export type ContinueReadingItem = {
  id: string;
  title: string;
  titleFont: string | null;
  coverUrl?: string;
  /** Chapters this reader has opened, out of all in the series. */
  readCount: number;
  totalCount: number;
  lastNumber: number;
  /** The chapter to open next; null when the reader is up to date. */
  next: {
    id: string;
    number: number;
    /** Inside the subscriber-only window for this reader. */
    locked: boolean;
    /** Opening it would spend one of today's free reads. */
    spendsFreeRead: boolean;
  } | null;
};

type LastReadRow = {
  mangaId: string;
  readAt: Date;
  lastNumber: number;
  readCount: number;
  nextId: string | null;
  nextNumber: number | null;
  newerCount: number;
};

/** Cards on the homepage shelf. */
const SHELF_LIMIT = 10;

/**
 * One reader's reading history by series, newest first, with the chapter that
 * follows the last one they opened. A single query, on indexes that lead with
 * the user.
 */
async function loadLastReads(userId: string): Promise<LastReadRow[]> {
  return prisma.$queryRaw<LastReadRow[]>(Prisma.sql`
    WITH last AS (
      SELECT DISTINCT ON (rp."mangaId")
        rp."mangaId", rp."readAt", c."chapterNumber" AS "lastNumber",
        COUNT(*) OVER (PARTITION BY rp."mangaId")::int AS "readCount"
      FROM "public"."ReadingProgress" rp
      JOIN "public"."Chapter" c ON c.id = rp."chapterId"
      WHERE rp."userId" = ${userId}
      ORDER BY rp."mangaId", rp."readAt" DESC
    )
    SELECT last.*, n.id AS "nextId", n."chapterNumber" AS "nextNumber",
      COALESCE((
        SELECT COUNT(*)::int FROM "public"."Chapter" c3
        WHERE c3."mangaId" = last."mangaId" AND c3."chapterNumber" > n."chapterNumber"
      ), 0) AS "newerCount"
    FROM last
    LEFT JOIN LATERAL (
      SELECT c2.id, c2."chapterNumber"
      FROM "public"."Chapter" c2
      WHERE c2."mangaId" = last."mangaId"
        AND c2."chapterNumber" > last."lastNumber"
        AND c2."publishedAt" <= now()
      ORDER BY c2."chapterNumber"
      LIMIT 1
    ) n ON true
    ORDER BY last."readAt" DESC
  `);
}

/**
 * "Үргэлжлүүлэн унших": series with a next chapter first, then the ones the
 * reader has caught up with. Also hands back how much they have read of each
 * series, which the recommendations are built from.
 */
export async function loadContinueReading(
  viewer: { id: string; premiumUntil: Date | null },
  catalog: HomeManga[],
): Promise<{ items: ContinueReadingItem[]; readCounts: Map<string, number> }> {
  const rows = await loadLastReads(viewer.id);
  const byId = new Map(catalog.map((manga) => [manga.id, manga]));
  const readCounts = new Map(rows.map((row) => [row.mangaId, Number(row.readCount)]));

  const known = rows.filter((row) => byId.has(row.mangaId));
  const shown = [
    ...known.filter((row) => row.nextId),
    ...known.filter((row) => !row.nextId),
  ].slice(0, SHELF_LIMIT);

  const nextIds = shown.flatMap((row) => (row.nextId ? [row.nextId] : []));
  const paywalled = new Set(
    shown.flatMap((row) => {
      const window = resolvePaywalledChapters(byId.get(row.mangaId)?.paywalledChapters);
      return row.nextId && window > 0 && Number(row.newerCount) < window
        ? [row.nextId]
        : [];
    }),
  );
  const flags = await getViewerFeedFlags(viewer, nextIds, paywalled);
  const spend = new Set(flags.spendIds);

  const items = shown.flatMap((row): ContinueReadingItem[] => {
    const manga = byId.get(row.mangaId);
    if (!manga) return [];

    return [
      {
        id: manga.id,
        title: manga.mangaName,
        titleFont: manga.titleFont ?? null,
        coverUrl:
          manga.defaultPoster ??
          manga.homeCoverImage ??
          manga.coverImage ??
          undefined,
        readCount: Number(row.readCount),
        totalCount: Math.max(manga._count.chapters, Number(row.readCount)),
        lastNumber: Number(row.lastNumber),
        next:
          row.nextId && row.nextNumber !== null
            ? {
                id: row.nextId,
                number: Number(row.nextNumber),
                locked: !flags.premium && paywalled.has(row.nextId),
                spendsFreeRead: spend.has(row.nextId),
              }
            : null,
      },
    ];
  });

  return { items, readCounts };
}
