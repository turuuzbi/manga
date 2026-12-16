import prisma from "@/lib/db";

export type LibraryEntry = {
  id: string;
  title: string;
  coverUrl: string | null;
  status: string;
  saved: boolean;
  /** Distinct published chapters this reader has opened. */
  readCount: number;
  /** Chapters out now (publishedAt in the past). */
  publishedCount: number;
  /** Chapters out since this reader last opened the series. */
  newSinceRead: number;
  lastReadAt: string | null;
  lastChapterId: string | null;
  lastChapterNumber: number | null;
  /** First chapter, for a saved series not started yet. */
  firstChapterId: string | null;
};

export type ReaderLibrary = {
  saved: LibraryEntry[];
  reading: LibraryEntry[];
  finished: LibraryEntry[];
};

/**
 * Everything "Миний сан" shows for one reader: saved series plus every series
 * they have opened, with how far along they are. A series counts as finished
 * once every published chapter has been opened.
 */
export async function loadReaderLibrary(userId: string): Promise<ReaderLibrary> {
  const now = new Date();

  const [bookmarks, progressByManga, lastReads] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { mangaId: true, createdAt: true },
    }),
    prisma.readingProgress.groupBy({
      by: ["mangaId"],
      where: { userId, chapter: { publishedAt: { lte: now } } },
      _count: { _all: true },
      _max: { readAt: true },
    }),
    prisma.readingProgress.findMany({
      where: { userId },
      orderBy: { readAt: "desc" },
      distinct: ["mangaId"],
      select: {
        mangaId: true,
        chapterId: true,
        chapter: { select: { chapterNumber: true } },
      },
    }),
  ]);

  const mangaIds = Array.from(
    new Set([
      ...bookmarks.map((entry) => entry.mangaId),
      ...progressByManga.map((entry) => entry.mangaId),
    ]),
  );

  if (mangaIds.length === 0) {
    return { saved: [], reading: [], finished: [] };
  }

  const [mangas, chapters] = await Promise.all([
    prisma.manga.findMany({
      where: { id: { in: mangaIds } },
      select: {
        id: true,
        mangaName: true,
        status: true,
        defaultPoster: true,
        homeCoverImage: true,
        coverImage: true,
      },
    }),
    prisma.chapter.findMany({
      where: { mangaId: { in: mangaIds }, publishedAt: { lte: now } },
      orderBy: { chapterNumber: "asc" },
      select: { id: true, mangaId: true, publishedAt: true },
    }),
  ]);

  const chaptersByManga = new Map<string, { id: string; publishedAt: Date }[]>();
  for (const chapter of chapters) {
    const list = chaptersByManga.get(chapter.mangaId) ?? [];
    list.push(chapter);
    chaptersByManga.set(chapter.mangaId, list);
  }

  const progress = new Map(progressByManga.map((entry) => [entry.mangaId, entry]));
  const last = new Map(lastReads.map((entry) => [entry.mangaId, entry]));
  const savedIds = new Set(bookmarks.map((entry) => entry.mangaId));
  const savedOrder = new Map(
    bookmarks.map((entry, index) => [entry.mangaId, index]),
  );

  const entries = mangas.map((manga): LibraryEntry => {
    const list = chaptersByManga.get(manga.id) ?? [];
    const read = progress.get(manga.id);
    const lastReadAt = read?._max.readAt ?? null;
    const lastRead = last.get(manga.id);

    return {
      id: manga.id,
      title: manga.mangaName,
      coverUrl:
        manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? null,
      status: manga.status,
      saved: savedIds.has(manga.id),
      readCount: Math.min(read?._count._all ?? 0, list.length),
      publishedCount: list.length,
      newSinceRead: lastReadAt
        ? list.filter((chapter) => chapter.publishedAt > lastReadAt).length
        : 0,
      lastReadAt: lastReadAt ? lastReadAt.toISOString() : null,
      lastChapterId: lastRead?.chapterId ?? null,
      lastChapterNumber: lastRead?.chapter.chapterNumber ?? null,
      firstChapterId: list[0]?.id ?? null,
    };
  });

  const byRecentRead = (left: LibraryEntry, right: LibraryEntry) =>
    (right.lastReadAt ?? "").localeCompare(left.lastReadAt ?? "");

  const started = entries.filter((entry) => entry.readCount > 0);
  const isFinished = (entry: LibraryEntry) =>
    entry.publishedCount > 0 && entry.readCount >= entry.publishedCount;

  return {
    saved: entries
      .filter((entry) => entry.saved)
      .sort(
        (left, right) =>
          (savedOrder.get(left.id) ?? 0) - (savedOrder.get(right.id) ?? 0),
      ),
    reading: started.filter((entry) => !isFinished(entry)).sort(byRecentRead),
    finished: started.filter(isFinished).sort(byRecentRead),
  };
}
