"use server";

import prisma from "@/lib/db";
import { ensureDbUser } from "@/lib/auth";
import { grantCompletionRewardIfEarned } from "@/lib/rewards";
import { loadChapterReactions } from "@/lib/chapter-reactions";
import { isReactionKind, type ReactionSummary } from "@/lib/reaction-kinds";

/**
 * Records that a chapter was opened. Called from the reader when it mounts, so
 * it only fires on a real open (not on prefetch).
 *
 * Does three things, all behind the sign-in check because `/reader/[chapterId]`
 * redirects logged-out visitors anyway — every real open is authenticated:
 *
 * 1. Bumps the series' `viewCount`, which ranks the "Топ 10 үзэлттэй манга"
 *    rail. Counted per open rather than per unique reader: re-reads and
 *    refreshes both add. Good enough for ordering ten titles.
 * 2. Upserts the per-chapter ReadingProgress row and bumps `readAt`, driving
 *    the "Continue reading" rail and the chapter read-state on the detail page.
 * 3. Recomputes `readerCount` when this open is the reader's first chapter of
 *    the series, so the detail page's reader total never needs a COUNT DISTINCT
 *    to render.
 * 4. When the series has a reward background, grants it once this open
 *    completes every published chapter (lib/rewards).
 */
export async function markChapterRead(chapterId: string) {
  if (!chapterId) {
    return;
  }

  const user = await ensureDbUser();

  if (!user) {
    return;
  }

  // The series comes from the chapter row, never from the caller. A server
  // action is a public endpoint: taking the client's word for which manga this
  // chapter belongs to would let anyone POST an arbitrary pair and inflate any
  // series' view count, or file reading progress under the wrong title.
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    select: {
      mangaId: true,
      manga: {
        select: {
          id: true,
          mangaName: true,
          rewardBackgroundUrl: true,
          rewardBackgroundOriginalUrl: true,
        },
      },
    },
  });

  if (!chapter) {
    return;
  }

  const { mangaId } = chapter;

  await prisma.$transaction(async (tx) => {
    await tx.manga.update({
      where: { id: mangaId },
      data: { viewCount: { increment: 1 } },
    });

    // Same transaction as the series counter, so the per-chapter breakdown in
    // the admin panel always sums to the series total.
    await tx.chapter.update({
      where: { id: chapterId },
      data: { viewCount: { increment: 1 } },
    });

    await tx.readingProgress.upsert({
      where: {
        userId_chapterId: {
          userId: user.id,
          chapterId,
        },
      },
      create: {
        userId: user.id,
        mangaId,
        chapterId,
      },
      update: {
        readAt: new Date(),
      },
    });

    // The row written above is this reader's only one for the series, so they
    // just became a new reader of it. Every later chapter finds a count above 1
    // and skips the work, which is what keeps this off the per-open path.
    const chaptersReadHere = await tx.readingProgress.count({
      where: { userId: user.id, mangaId },
    });

    if (chaptersReadHere !== 1) {
      return;
    }

    // Recomputed rather than incremented. An increment would be permanent if it
    // ever fired twice — two chapters of an unread series opened in the same
    // instant could both see a count of 1 — whereas setting the true value is
    // idempotent, so a double fire converges instead of drifting. Served by the
    // (mangaId, userId) index, and only ever runs once per reader per series.
    await tx.$executeRaw`
      UPDATE "Manga"
      SET "readerCount" = (
        SELECT COUNT(DISTINCT "userId")::int
        FROM "ReadingProgress"
        WHERE "mangaId" = ${mangaId}
      )
      WHERE id = ${mangaId}
    `;
  });

  // After the transaction, so the row for this chapter is committed and a
  // reward problem can never undo the view count or reading progress above.
  if (chapter.manga.rewardBackgroundUrl) {
    try {
      await grantCompletionRewardIfEarned(user.id, chapter.manga);
    } catch (error) {
      console.error("[reader] completion reward check failed", error);
    }
  }
}

/**
 * Sets the reader's reaction to a chapter. The same emoji again removes it;
 * another emoji replaces it. Returns the chapter's fresh counts.
 */
export async function setChapterReaction(
  chapterId: string,
  kind: string,
): Promise<ReactionSummary | null> {
  if (!chapterId || !isReactionKind(kind)) {
    return null;
  }

  const user = await ensureDbUser();

  if (!user) {
    return null;
  }

  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    select: { id: true },
  });

  if (!chapter) {
    return null;
  }

  const key = { userId_chapterId: { userId: user.id, chapterId } };
  const existing = await prisma.chapterReaction.findUnique({
    where: key,
    select: { kind: true },
  });

  if (existing?.kind === kind) {
    await prisma.chapterReaction.deleteMany({
      where: { userId: user.id, chapterId },
    });
  } else {
    await prisma.chapterReaction.upsert({
      where: key,
      create: { userId: user.id, chapterId, kind },
      update: { kind },
    });
  }

  return loadChapterReactions(chapterId, user.id);
}
