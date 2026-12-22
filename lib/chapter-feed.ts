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
   * (see groupFeedBySeries): how many, and the lowest chapter number.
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
      select: {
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
      },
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

  const cards = chapters.map((chapter): ChapterFeedCard => {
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
  });

  return { cards, total, freeRemaining };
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

/**
 * One card per series: when the owner uploads a batch (say chapters 76–85 at
 * once) the homepage rail would otherwise be ten cards of the same series.
 * Keeps the newest chapter of each series, in feed order, and records how many
 * chapters it stands for. /updates keeps every chapter as its own card.
 */
export function groupFeedBySeries(
  cards: ChapterFeedCard[],
  limit: number,
): ChapterFeedCard[] {
  const bySeries = new Map<string, ChapterFeedCard>();

  for (const card of cards) {
    const existing = bySeries.get(card.mangaId);
    if (!existing) {
      if (bySeries.size >= limit) continue;
      bySeries.set(card.mangaId, { ...card, groupedCount: 1, groupedFrom: card.chapterNumber });
      continue;
    }
    existing.groupedCount = (existing.groupedCount ?? 1) + 1;
    existing.groupedFrom = Math.min(existing.groupedFrom ?? card.chapterNumber, card.chapterNumber);
  }

  return [...bySeries.values()].map((card) =>
    card.groupedCount === 1 ? { ...card, groupedCount: undefined, groupedFrom: undefined } : card,
  );
}
