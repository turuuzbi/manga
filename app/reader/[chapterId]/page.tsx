import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/db";
import { ensureDbUser } from "@/lib/auth";
import {
  getFreeSpendChapterIds,
  resolveChapterAccess,
} from "@/lib/reading-access";
import { resolvePaywalledChapters } from "@/lib/plans";
import { ReaderExperience } from "@/app/reader/ReaderExperience";
import { loadChapterReactions } from "@/lib/chapter-reactions";
import { getUserDisplayName } from "@/lib/community";
import { Paywall } from "@/app/reader/Paywall";
import { loadCommentPreview } from "@/lib/chapter-comments";
import type { MangaStatus } from "@prisma/client";
import type { SeriesEnd } from "@/app/reader/ChapterEndNav";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { recommendSeries } from "@/lib/recommend";

export const dynamic = "force-dynamic";

type ReaderChapterPageProps = {
  params: Promise<{
    chapterId: string;
  }>;
};

/** For the newest chapter: is the series saved, and what to read after it. */
async function loadSeriesEnd(
  userId: string,
  mangaId: string,
  status: MangaStatus,
): Promise<SeriesEnd> {
  const [bookmark, opened, catalog] = await Promise.all([
    prisma.bookmark.findUnique({
      where: { userId_mangaId: { userId, mangaId } },
      select: { id: true },
    }),
    prisma.readingProgress.groupBy({
      by: ["mangaId"],
      where: { userId },
      _count: { _all: true },
    }),
    loadHomeMangas(),
  ]);

  // This series counts for a lot: it is the one they have just finished.
  const readCounts = new Map(opened.map((row) => [row.mangaId, row._count._all]));
  readCounts.set(mangaId, 400);

  return {
    isComplete: status === "COMPLETED" || status === "ONESHOT",
    isSaved: Boolean(bookmark),
    suggestions: recommendSeries(catalog, readCounts, 3).map(({ manga }) => ({
      id: manga.id,
      title: manga.mangaName,
      coverUrl:
        manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? null,
    })),
  };
}

export default async function ReaderChapterPage({
  params,
}: ReaderChapterPageProps) {
  const { chapterId } = await params;

  // Reading is gated: send logged-out users to sign in, then back to this
  // chapter. The homepage and manga detail pages stay public.
  const dbUser = await ensureDbUser();

  if (!dbUser) {
    redirect(
      `/sign-in?redirect_url=${encodeURIComponent(`/reader/${chapterId}`)}`,
    );
  }

  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      manga: {
        select: {
          id: true,
          mangaName: true,
          paywalledChapters: true,
          status: true,
          defaultPoster: true,
          homeCoverImage: true,
          coverImage: true,
        },
      },
      // The account that wrote the end-of-chapter note, shown beside it.
      yumeCommentAuthor: {
        select: { username: true, email: true, avatarUrl: true },
      },
      pages: {
        orderBy: {
          pageNumber: "asc",
        },
        select: {
          id: true,
          pageNumber: true,
          imageUrl: true,
          // Stored at import; lets each page hold its space before it loads.
          width: true,
          height: true,
        },
      },
    },
  });

  if (!chapter || chapter.pages.length === 0) {
    notFound();
  }

  // Subscription / free-tier gate. Consumes a free unlock when needed.
  const access = await resolveChapterAccess({
    userId: dbUser.id,
    chapter: {
      id: chapter.id,
      mangaId: chapter.mangaId,
      chapterNumber: chapter.chapterNumber,
      paywalledChapters: chapter.manga.paywalledChapters,
    },
    premiumUntil: dbUser.premiumUntil,
  });

  if (!access.allowed) {
    return (
      <Paywall
        reason={access.reason}
        manga={{ id: chapter.manga.id, name: chapter.manga.mangaName }}
        chapterNumber={chapter.chapterNumber}
        paywallWindow={resolvePaywalledChapters(chapter.manga.paywalledChapters)}
      />
    );
  }

  const [chapters, commentPreview, reactions] = await Promise.all([
    prisma.chapter.findMany({
      where: {
        mangaId: chapter.mangaId,
      },
      orderBy: {
        chapterNumber: "asc",
      },
      select: {
        id: true,
        chapterNumber: true,
        title: true,
        coverImage: true,
      },
    }),
    // The end screen's comment count and newest two.
    loadCommentPreview(chapter.id, dbUser),
    loadChapterReactions(chapter.id, dbUser.id),
  ]);

  const currentChapterIndex = chapters.findIndex(
    (entry) => entry.id === chapter.id,
  );
  const previousChapter =
    currentChapterIndex > 0 ? chapters[currentChapterIndex - 1] : null;
  const nextChapter =
    currentChapterIndex >= 0 && currentChapterIndex < chapters.length - 1
      ? chapters[currentChapterIndex + 1]
      : null;

  // What the chapter list needs for every chapter: read, locked, or one that
  // would spend a free unlock (those ask first, so a stray tap on "next" can't
  // burn the daily allowance). `chapters` is ordered ascending, so the
  // paywalled window is its tail.
  const reads = await prisma.readingProgress.findMany({
    where: { userId: dbUser.id, mangaId: chapter.mangaId },
    select: { chapterId: true },
  });
  const readIds = new Set(reads.map((row) => row.chapterId));
  const paywallWindow = resolvePaywalledChapters(
    chapter.manga.paywalledChapters,
  );
  const paywalledIds = new Set(
    paywallWindow > 0
      ? chapters.slice(-paywallWindow).map((entry) => entry.id)
      : [],
  );
  const freeSpendChapterIds = await getFreeSpendChapterIds({
    user: dbUser,
    chapterIds: chapters.map((entry) => entry.id),
    readChapterIds: readIds,
    paywalledChapterIds: paywalledIds,
  });
  const isLocked = (id: string) =>
    !access.isPremium && paywalledIds.has(id) && !readIds.has(id);

  return (
    <ReaderExperience
      // A fresh reader per chapter: page, prompts and scrolling all start over.
      key={chapter.id}
      manga={{
        id: chapter.manga.id,
        name: chapter.manga.mangaName,
      }}
      chapter={{
        id: chapter.id,
        number: chapter.chapterNumber,
        title: chapter.title,
        yumeComment: chapter.yumeComment,
        contentWarning: chapter.contentWarning,
        yumeCommentAuthor: chapter.yumeCommentAuthor
          ? {
              name: getUserDisplayName(chapter.yumeCommentAuthor),
              avatarUrl: chapter.yumeCommentAuthor.avatarUrl,
            }
          : null,
      }}
      comments={commentPreview}
      reactions={reactions}
      isPremium={access.isPremium}
      freeRemaining={access.remainingFree}
      pages={chapter.pages}
      previousChapter={
        previousChapter
          ? {
              id: previousChapter.id,
              number: previousChapter.chapterNumber,
              spendsFreeRead: freeSpendChapterIds.has(previousChapter.id),
            }
          : null
      }
      nextChapter={
        nextChapter
          ? {
              id: nextChapter.id,
              number: nextChapter.chapterNumber,
              title: nextChapter.title,
              coverUrl:
                nextChapter.coverImage ??
                chapter.manga.defaultPoster ??
                chapter.manga.homeCoverImage ??
                chapter.manga.coverImage,
              isLocked: isLocked(nextChapter.id),
              spendsFreeRead: freeSpendChapterIds.has(nextChapter.id),
            }
          : null
      }
      chapters={chapters.map((entry) => ({
        id: entry.id,
        number: entry.chapterNumber,
        title: entry.title,
        isRead: readIds.has(entry.id) || entry.id === chapter.id,
        isLocked: isLocked(entry.id),
        spendsFreeRead: freeSpendChapterIds.has(entry.id),
      }))}
      seriesEnd={
        nextChapter
          ? null
          : await loadSeriesEnd(dbUser.id, chapter.mangaId, chapter.manga.status)
      }
    />
  );
}
