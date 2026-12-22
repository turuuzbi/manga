import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog-cache";
import prisma from "@/lib/db";
import { isPremium, resolvePaywalledChapters } from "@/lib/plans";
import {
  getFreeReadState,
  getFreeSpendChapterIds,
} from "@/lib/reading-access";
import { formatRelativeMn } from "@/lib/relative-time";
import type { MangaStatusValue } from "@/app/_components/MangaPosterCard";

/**
 * "Сүүлийн шинэчлэл" as a feed of chapters: every published chapter gets its
 * own card, newest first — three new chapters of one series are three cards.
 *
 * Card image, in order: the chapter's own cover (the "Бүлгийн thumbnail" set
 * in БҮЛГҮҮД or at upload), then the chapter's first page, then the series
 * poster. Clicking opens the chapter in the reader, where the usual free and
 * paid gating applies; cards that would spend a daily free read ask first,
 * exactly like the detail page's chapter list.
 */

export type ChapterFeedCard = {
  chapterId: string;
  chapterNumber: number;
  mangaId: string;
  mangaTitle: string;
  titleFont: string | null;
  status: MangaStatusValue;
  genre: string;
  imageUrl: string | null;
  /** "top" for a first page: long webtoon strips should show their start. */
  imagePosition: "center" | "top";
  /** e.g. "8 өдрийн өмнө". */
  timeLabel: string;
  publishedAt: string;
  /** Inside the series' subscriber-only window, for a non-premium viewer. */
  isPaywalled: boolean;
  /** Opening it would spend one of the viewer's daily free reads. */
  spendsFreeRead: boolean;
  /**
   * Set when several new chapters of one series were folded into this card
   * (see loadSeriesFeed): how many, and the lowest chapter number.
   */
  groupedCount?: number;
  groupedFrom?: number;
};

export type ChapterFeed = {
  cards: ChapterFeedCard[];
  total: number;
  /** Viewer's free reads left today (0 when signed out or premium). */
  freeRemaining: number;
};

// A chapter with no pages cannot be opened, and a future publishedAt is not
// out yet; neither belongs in the feed.
function publishedWhere(now: Date): Prisma.ChapterWhereInput {
  return { publishedAt: { lte: now }, pages: { some: {} } };
}

const FEED_CHAPTER_SELECT = {
  id: true,
  chapterNumber: true,
  coverImage: true,
  publishedAt: true,
  pages: {
    orderBy: { pageNumber: "asc" },
    take: 1,
    select: { imageUrl: true },
  },
  manga: {
    select: {
      id: true,
      mangaName: true,
      status: true,
      titleFont: true,
      paywalledChapters: true,
      defaultPoster: true,
      homeCoverImage: true,
      coverImage: true,
      genres: { select: { genre: { select: { name: true } } } },
    },
  },
} as const satisfies Prisma.ChapterSelect;

/**
 * The part of the feed that is the same for every reader: which chapters, in
 * what order, and which sit behind the paywall. Cached for a minute so the
 * homepage does not query it on every visit; admin changes expire it at once
 * (CATALOG_TAG). A scheduled chapter can therefore appear up to a minute late.
 */
async function loadFeedBaseUncached(skip: number, take: number) {
  const where = publishedWhere(new Date());

  const [chapters, total] = await Promise.all([
    prisma.chapter.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { chapterNumber: "desc" }, { id: "desc" }],
      skip,
      take,
      select: FEED_CHAPTER_SELECT,
    }),
    prisma.chapter.count({ where }),
  ]);

  const paywalledChapterIds = await findPaywalledChapterIds(
    chapters.map((chapter) => chapter.id),
  );

  return {
    // unstable_cache stores JSON: keep the date as a string on purpose.
    chapters: chapters.map((chapter) => ({
      ...chapter,
      publishedAt: chapter.publishedAt.toISOString(),
    })),
    total,
    paywalledChapterIds: [...paywalledChapterIds],
  };
}

const loadFeedBase = unstable_cache(loadFeedBaseUncached, ["chapter-feed-base-v1"], {
  revalidate: 60,
  tags: [CATALOG_TAG],
});

export async function loadChapterFeed({
  skip = 0,
  take,
  viewer,
}: {
  skip?: number;
  take: number;
  viewer: { id: string; premiumUntil: Date | null } | null;
}): Promise<ChapterFeed> {
  const now = new Date();
  const base = await loadFeedBase(skip, take);
  const { chapters, total } = base;

  if (chapters.length === 0) {
    return { cards: [], total, freeRemaining: 0 };
  }

  const chapterIds = chapters.map((chapter) => chapter.id);
  const paywalledChapterIds = new Set(base.paywalledChapterIds);
  const flags = await getViewerFeedFlags(viewer, chapterIds, paywalledChapterIds);
  const spendIds = new Set(flags.spendIds);
  const viewerIsPremium = flags.premium;
  const freeRemaining = flags.freeRemaining;

  const cards = chapters.map((chapter) =>
    toFeedCard(chapter, now, viewerIsPremium, paywalledChapterIds, spendIds),
  );

  return { cards, total, freeRemaining };
}

type FeedBaseChapter = Awaited<ReturnType<typeof loadFeedBaseUncached>>["chapters"][number];

function toFeedCard(
  chapter: FeedBaseChapter,
  now: Date,
  viewerIsPremium: boolean,
  paywalledChapterIds: Set<string>,
  spendIds: Set<string>,
): ChapterFeedCard {
  const firstPage = chapter.pages[0]?.imageUrl ?? null;
  const poster =
    chapter.manga.defaultPoster ??
    chapter.manga.homeCoverImage ??
    chapter.manga.coverImage ??
    null;
  const publishedAt = new Date(chapter.publishedAt);

  return {
    chapterId: chapter.id,
    chapterNumber: chapter.chapterNumber,
    mangaId: chapter.manga.id,
    mangaTitle: chapter.manga.mangaName,
    titleFont: chapter.manga.titleFont ?? null,
    status: chapter.manga.status,
    genre: chapter.manga.genres[0]?.genre.name ?? "Манга",
    imageUrl: chapter.coverImage ?? firstPage ?? poster,
    imagePosition: !chapter.coverImage && firstPage ? "top" : "center",
    timeLabel: formatRelativeMn(publishedAt, now),
    publishedAt: chapter.publishedAt,
    isPaywalled: !viewerIsPremium && paywalledChapterIds.has(chapter.id),
    spendsFreeRead: spendIds.has(chapter.id),
  };
}

/**
 * The homepage rail: the newest chapter of each of the most recently updated
 * series, one card per series. When the owner uploads a batch (say chapters
 * 46–85 at once) the card shows the range instead of the rail filling with
 * that one series. "A batch" is every chapter of the series published within
 * three days before its newest. /updates keeps every chapter as its own card.
 */
async function loadSeriesFeedBaseUncached(take: number) {
  const rows = await prisma.$queryRaw<
    Array<{ id: string; batch: number; fromNumber: number }>
  >(Prisma.sql`
    WITH ready AS (
      SELECT c.id, c."mangaId", c."chapterNumber", c."publishedAt"
      FROM "public"."Chapter" c
      WHERE c."publishedAt" <= now()
        AND EXISTS (SELECT 1 FROM "public"."Page" p WHERE p."chapterId" = c.id)
    ),
    latest AS (
      SELECT DISTINCT ON ("mangaId") id, "mangaId", "publishedAt"
      FROM ready
      ORDER BY "mangaId", "publishedAt" DESC, "chapterNumber" DESC
    )
    SELECT l.id,
      (SELECT COUNT(*)::int FROM ready r
        WHERE r."mangaId" = l."mangaId"
          AND r."publishedAt" > l."publishedAt" - interval '3 days') AS batch,
      (SELECT MIN(r."chapterNumber") FROM ready r
        WHERE r."mangaId" = l."mangaId"
          AND r."publishedAt" > l."publishedAt" - interval '3 days') AS "fromNumber"
    FROM latest l
    ORDER BY l."publishedAt" DESC
    LIMIT ${take}
  `);

  if (rows.length === 0) {
    return { chapters: [], groups: [], paywalledChapterIds: [] as string[] };
  }

  const ids = rows.map((row) => row.id);
  const found = await prisma.chapter.findMany({
    where: { id: { in: ids } },
    select: FEED_CHAPTER_SELECT,
  });
  const byId = new Map(found.map((chapter) => [chapter.id, chapter]));
  const paywalledChapterIds = await findPaywalledChapterIds(ids);

  return {
    chapters: ids.flatMap((id) => {
      const chapter = byId.get(id);
      return chapter
        ? [{ ...chapter, publishedAt: chapter.publishedAt.toISOString() }]
        : [];
    }),
    groups: rows.map((row) => ({
      id: row.id,
      batch: Number(row.batch),
      fromNumber: Number(row.fromNumber),
    })),
    paywalledChapterIds: [...paywalledChapterIds],
  };
}

const loadSeriesFeedBase = unstable_cache(
  loadSeriesFeedBaseUncached,
  ["series-feed-base-v1"],
  { revalidate: 60, tags: [CATALOG_TAG] },
);

export async function loadSeriesFeed({
  take,
  viewer,
}: {
  take: number;
  viewer: { id: string; premiumUntil: Date | null } | null;
}): Promise<ChapterFeed> {
  const now = new Date();
  const base = await loadSeriesFeedBase(take);

  if (base.chapters.length === 0) {
    return { cards: [], total: 0, freeRemaining: 0 };
  }

  const chapterIds = base.chapters.map((chapter) => chapter.id);
  const paywalledChapterIds = new Set(base.paywalledChapterIds);
  const flags = await getViewerFeedFlags(viewer, chapterIds, paywalledChapterIds);
  const spendIds = new Set(flags.spendIds);
  const groups = new Map(base.groups.map((group) => [group.id, group]));

  const cards = base.chapters.map((chapter) => {
    const card = toFeedCard(chapter, now, flags.premium, paywalledChapterIds, spendIds);
    const group = groups.get(chapter.id);
    return group && group.batch > 1
      ? { ...card, groupedCount: group.batch, groupedFrom: group.fromNumber }
      : card;
  });

  return { cards, total: cards.length, freeRemaining: flags.freeRemaining };
}

/**
 * Which of these chapters sit inside their series' subscriber-only window.
 * The rolling paywall locks each series' newest N chapters, so this counts the
 * newer chapters each one has within its own series.
 */
async function findPaywalledChapterIds(chapterIds: string[]): Promise<Set<string>> {
  if (chapterIds.length === 0) {
    return new Set();
  }

  const rows = await prisma.$queryRaw<
    Array<{ id: string; paywalledChapters: number | null; newer: number }>
  >(
    Prisma.sql`
      SELECT c.id, m."paywalledChapters",
        (SELECT COUNT(*)::int FROM "public"."Chapter" c2
          WHERE c2."mangaId" = c."mangaId" AND c2."chapterNumber" > c."chapterNumber") AS newer
      FROM "public"."Chapter" c
      JOIN "public"."Manga" m ON m.id = c."mangaId"
      WHERE c.id = ANY(${chapterIds}::text[])
    `,
  );

  return new Set(
    rows
      .filter((row) => {
        const window = resolvePaywalledChapters(row.paywalledChapters);
        return window > 0 && row.newer < window;
      })
      .map((row) => row.id),
  );
}

export type ViewerFeedFlags = {
  premium: boolean;
  /** Free reads left today (0 when signed out or premium). */
  freeRemaining: number;
  /** Chapters whose opening would spend one of today's free reads. */
  spendIds: string[];
};

/**
 * The per-reader half of a chapter card: is the reader premium (no locks), and
 * which chapters would cost a daily free read (ask first). The homepage
 * computes it while rendering; the cached /updates page asks for it from the
 * browser (app/api/reading/feed-flags) so the page itself can stay shared.
 */
export async function getViewerFeedFlags(
  viewer: { id: string; premiumUntil: Date | null } | null,
  chapterIds: string[],
  paywalledChapterIds?: Set<string>,
): Promise<ViewerFeedFlags> {
  if (!viewer || chapterIds.length === 0) {
    return { premium: isPremium(viewer), freeRemaining: 0, spendIds: [] };
  }

  if (isPremium(viewer)) {
    return { premium: true, freeRemaining: 0, spendIds: [] };
  }

  const paywalled = paywalledChapterIds ?? (await findPaywalledChapterIds(chapterIds));
  const reads = await prisma.readingProgress.findMany({
    where: { userId: viewer.id, chapterId: { in: chapterIds } },
    select: { chapterId: true },
  });
  const [spend, freeState] = await Promise.all([
    getFreeSpendChapterIds({
      user: viewer,
      chapterIds,
      readChapterIds: new Set(reads.map((row) => row.chapterId)),
      paywalledChapterIds: paywalled,
    }),
    getFreeReadState(viewer),
  ]);

  return {
    premium: false,
    freeRemaining: freeState.remaining,
    spendIds: [...spend],
  };
}

