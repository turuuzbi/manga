import prisma from "@/lib/db";

export type ReadingStats = {
  chaptersRead: number;
  seriesRead: number;
  chaptersThisMonth: number;
  favouriteGenre: string | null;
  /** Days in a row, ending today or yesterday, with at least one chapter read. */
  currentStreak: number;
  bestStreak: number;
  /** Last day of `calendar`, as a day number on Ulaanbaatar time. */
  today: number;
  /** Chapters per day for the last CALENDAR_DAYS days, oldest first. */
  calendar: number[];
};

/** Twenty-six weeks, for the reading calendar on the profile. */
export const CALENDAR_DAYS = 26 * 7;

// Days are counted on Ulaanbaatar time (UTC+8, no daylight saving).
const UB_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function ubDayNumber(date: Date) {
  return Math.floor((date.getTime() + UB_OFFSET_MS) / DAY_MS);
}

/**
 * A reader's totals, built from ReadingProgress. That table keeps one row per
 * chapter with its latest open, so the streak counts days on which a chapter
 * was last opened: re-reading an old chapter moves its day forward.
 */
export async function loadReadingStats(userId: string): Promise<ReadingStats> {
  const now = new Date();
  const yearAgo = new Date(now.getTime() - 366 * DAY_MS);
  const todayNumber = ubDayNumber(now);
  // Start of this month on Ulaanbaatar time, as a UTC instant.
  const ubNow = new Date(now.getTime() + UB_OFFSET_MS);
  const monthStart = new Date(
    Date.UTC(ubNow.getUTCFullYear(), ubNow.getUTCMonth(), 1) - UB_OFFSET_MS,
  );

  const [chaptersRead, perSeries, recent] = await Promise.all([
    prisma.readingProgress.count({ where: { userId } }),
    prisma.readingProgress.groupBy({
      by: ["mangaId"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.readingProgress.findMany({
      where: { userId, readAt: { gte: yearAgo } },
      select: { readAt: true },
    }),
  ]);

  let favouriteGenre: string | null = null;
  if (perSeries.length > 0) {
    const links = await prisma.mangaGenre.findMany({
      where: { mangaId: { in: perSeries.map((row) => row.mangaId) } },
      select: { mangaId: true, genre: { select: { name: true } } },
    });
    const chaptersBySeries = new Map(
      perSeries.map((row) => [row.mangaId, row._count._all]),
    );
    // Weigh each genre by the chapters read in series that carry it.
    const weights = new Map<string, number>();
    for (const link of links) {
      const name = link.genre.name;
      weights.set(name, (weights.get(name) ?? 0) + (chaptersBySeries.get(link.mangaId) ?? 0));
    }
    let best = 0;
    for (const [name, weight] of weights) {
      if (weight > best) {
        best = weight;
        favouriteGenre = name;
      }
    }
  }

  const calendar = new Array<number>(CALENDAR_DAYS).fill(0);
  for (const row of recent) {
    const index = CALENDAR_DAYS - 1 - (todayNumber - ubDayNumber(row.readAt));
    if (index >= 0 && index < CALENDAR_DAYS) calendar[index] += 1;
  }

  const days = new Set(recent.map((row) => ubDayNumber(row.readAt)));
  const chaptersThisMonth = recent.filter((row) => row.readAt >= monthStart).length;

  // Current streak: counts back from today, or from yesterday when today has
  // nothing yet, so a streak does not look broken first thing in the morning.
  let currentStreak = 0;
  let cursor = days.has(todayNumber) ? todayNumber : todayNumber - 1;
  while (days.has(cursor)) {
    currentStreak += 1;
    cursor -= 1;
  }

  let bestStreak = 0;
  for (const day of days) {
    if (days.has(day - 1)) continue;
    let length = 1;
    while (days.has(day + length)) length += 1;
    if (length > bestStreak) bestStreak = length;
  }

  return {
    chaptersRead,
    seriesRead: perSeries.length,
    chaptersThisMonth,
    favouriteGenre,
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    today: todayNumber,
    calendar,
  };
}
