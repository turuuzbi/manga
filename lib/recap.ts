import { Prisma } from "@prisma/client";
import { sharedCache } from "@/lib/shared-cache";
import prisma from "@/lib/db";
import { loadHomeMangas, type HomeManga } from "@/lib/catalog-cache";
import { RECAP_END, RECAP_START } from "@/lib/recap-year";

export type RecapSeries = {
  id: string;
  title: string;
  coverUrl: string | null;
  chapters: number;
};

export type Recap = {
  /** Shown in the greeting only, never on the picture people share. */
  name: string | null;
  chapters: number;
  pages: number;
  series: number;
  days: number;
  bestStreak: number;
  /** Chapters opened in each month, January first. */
  months: number[];
  /** Chapters opened in each hour of the day, Ulaanbaatar time. */
  hours: number[];
  topSeries: RecapSeries[];
  genre: string | null;
  /** "Among the first N percent of readers"; null when it is nothing to boast of. */
  topPercent: number | null;
};

/** Below this there is no story to tell yet. */
export const RECAP_MIN_CHAPTERS = 3;

const UB_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const YEAR = { gte: RECAP_START, lt: RECAP_END };

/**
 * How many readers opened how many chapters this year. The same for everyone
 * and slow to change, so it is worked out at most every six hours.
 */
const loadReaderSpread = sharedCache(
  async () => {
    const rows = await prisma.$queryRaw<Array<{ chapters: number; readers: number }>>(
      Prisma.sql`
        SELECT chapters::int, COUNT(*)::int AS readers
        FROM (
          SELECT COUNT(*) AS chapters
          FROM "public"."ReadingProgress"
          WHERE "readAt" >= ${RECAP_START} AND "readAt" < ${RECAP_END}
          GROUP BY "userId"
        ) per_reader
        GROUP BY chapters
      `,
    );
    return rows.map((row) => ({
      chapters: Number(row.chapters),
      readers: Number(row.readers),
    }));
  },
  ["recap-reader-spread-v1"],
  { revalidate: 6 * 60 * 60 },
);

function coverOf(manga: HomeManga) {
  return manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? null;
}

/**
 * The genre that sets this reader apart: weighed by chapters read and by how
 * rare the genre is on the site, since nearly every series is "Романс". The
 * result ends up on a picture people post in public, so the BL tag is left out;
 * what someone reads there is theirs to tell.
 */
function favouriteGenre(counts: Map<string, number>, catalog: HomeManga[]) {
  const seriesPerGenre = new Map<string, number>();
  for (const manga of catalog) {
    for (const { genre } of manga.genres) {
      seriesPerGenre.set(genre.name, (seriesPerGenre.get(genre.name) ?? 0) + 1);
    }
  }

  const weights = new Map<string, number>();
  for (const manga of catalog) {
    const chapters = counts.get(manga.id) ?? 0;
    if (chapters === 0) continue;
    for (const { genre } of manga.genres) {
      if (genre.name === "BL") continue;
      const rarity = Math.log((catalog.length + 1) / (seriesPerGenre.get(genre.name) ?? 1));
      weights.set(genre.name, (weights.get(genre.name) ?? 0) + chapters * rarity);
    }
  }

  let best: string | null = null;
  let bestWeight = 0;
  for (const [name, weight] of weights) {
    if (weight > bestWeight) {
      best = name;
      bestWeight = weight;
    }
  }
  return best;
}

/** One reader's year, from the chapters they opened. */
export async function loadRecap(user: { id: string; name: string }): Promise<Recap> {
  const [opens, pageRows, spread, catalog] = await Promise.all([
    prisma.readingProgress.findMany({
      where: { userId: user.id, readAt: YEAR },
      select: { mangaId: true, readAt: true },
    }),
    prisma.$queryRaw<Array<{ pages: number }>>(Prisma.sql`
      SELECT COUNT(*)::int AS pages
      FROM "public"."ReadingProgress" rp
      JOIN "public"."Page" p ON p."chapterId" = rp."chapterId"
      WHERE rp."userId" = ${user.id}
        AND rp."readAt" >= ${RECAP_START} AND rp."readAt" < ${RECAP_END}
    `),
    loadReaderSpread(),
    loadHomeMangas(),
  ]);

  const counts = new Map<string, number>();
  const months = new Array<number>(12).fill(0);
  const hours = new Array<number>(24).fill(0);
  const days = new Set<number>();

  for (const { mangaId, readAt } of opens) {
    const local = new Date(readAt.getTime() + UB_OFFSET_MS);
    counts.set(mangaId, (counts.get(mangaId) ?? 0) + 1);
    months[local.getUTCMonth()] += 1;
    hours[local.getUTCHours()] += 1;
    days.add(Math.floor(local.getTime() / DAY_MS));
  }

  let bestStreak = 0;
  for (const day of days) {
    if (days.has(day - 1)) continue;
    let length = 1;
    while (days.has(day + length)) length += 1;
    if (length > bestStreak) bestStreak = length;
  }

  const byId = new Map(catalog.map((manga) => [manga.id, manga]));
  const topSeries = [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .flatMap(([id, chapters]): RecapSeries[] => {
      const manga = byId.get(id);
      return manga
        ? [{ id, title: manga.mangaName, coverUrl: coverOf(manga), chapters }]
        : [];
    })
    .slice(0, 3);

  const readers = spread.reduce((sum, row) => sum + row.readers, 0);
  const atLeastAsMany = spread.reduce(
    (sum, row) => sum + (row.chapters >= opens.length ? row.readers : 0),
    0,
  );
  const percent =
    readers > 0 ? Math.max(1, Math.ceil((Math.max(atLeastAsMany, 1) / readers) * 100)) : 100;

  return {
    name: user.name,
    chapters: opens.length,
    pages: Number(pageRows[0]?.pages ?? 0),
    series: counts.size,
    days: days.size,
    bestStreak,
    months,
    hours,
    topSeries,
    genre: favouriteGenre(counts, catalog),
    topPercent: percent <= 50 ? percent : null,
  };
}

/** Made-up figures with real covers, for visitors who are not signed in. */
export async function loadSampleRecap(): Promise<Recap> {
  const catalog = await loadHomeMangas();
  const top = [...catalog]
    .sort((left, right) => right.viewCount - left.viewCount)
    .slice(0, 3);

  return {
    name: null,
    chapters: 412,
    pages: 20486,
    series: 9,
    days: 96,
    bestStreak: 14,
    months: [0, 0, 0, 0, 0, 0, 48, 71, 39, 92, 104, 58],
    hours: [38, 21, 9, 3, 1, 0, 2, 6, 9, 8, 7, 10, 18, 21, 14, 11, 12, 15, 20, 26, 34, 45, 55, 47],
    topSeries: top.map((manga, index) => ({
      id: manga.id,
      title: manga.mangaName,
      coverUrl: coverOf(manga),
      chapters: [148, 97, 62][index],
    })),
    genre: "Хаан хатан",
    topPercent: 6,
  };
}
