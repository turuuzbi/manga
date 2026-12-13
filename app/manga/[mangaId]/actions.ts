"use server";

import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { ensureDbUser } from "@/lib/auth";

export type CommentActionState = {
  ok: boolean;
  message: string;
};

export type PosterChoiceResult = {
  ok: boolean;
  message: string;
};

/**
 * Saves the current user's chosen poster for a manga. The posterUrl must be one
 * of the manga's curated `posterOptions` — arbitrary URLs are rejected.
 */
export async function setPosterChoiceAction(
  mangaId: string,
  posterUrl: string,
): Promise<PosterChoiceResult> {
  try {
    const user = await ensureDbUser();

    if (!user) {
      return { ok: false, message: "Постер сонгохын тулд нэвтэрнэ үү." };
    }

    const cleanMangaId = mangaId.trim();
    const cleanPosterUrl = posterUrl.trim();

    if (!cleanMangaId || !cleanPosterUrl) {
      return { ok: false, message: "Poster reference is missing." };
    }

    const manga = await prisma.manga.findUnique({
      where: { id: cleanMangaId },
      select: {
        id: true,
        posterOptions: true,
        chapters: {
          where: { coverImage: { not: null } },
          select: { chapterNumber: true, coverImage: true },
        },
      },
    });

    if (!manga) {
      return { ok: false, message: "That manga could not be found." };
    }

    if (!manga.posterOptions.includes(cleanPosterUrl)) {
      return { ok: false, message: "That poster is not available." };
    }

    // Release gate: if the poster is a chapter cover, that chapter has to be
    // published. Mirrors the detail page's lock so a crafted request can't
    // pick an unreleased poster — it does not depend on the reader's history.
    const sourceChapter = manga.chapters.find(
      (chapter) => chapter.coverImage === cleanPosterUrl,
    )?.chapterNumber;

    if (typeof sourceChapter === "number") {
      const published = await prisma.chapter.findFirst({
        where: {
          mangaId: cleanMangaId,
          chapterNumber: { gte: sourceChapter },
        },
        select: { id: true },
      });

      if (!published) {
        return {
          ok: false,
          message: "Энэ постерийн бүлэг хараахан гараагүй байна.",
        };
      }
    }

    await prisma.userPosterChoice.upsert({
      where: {
        userId_mangaId: {
          userId: user.id,
          mangaId: cleanMangaId,
        },
      },
      create: {
        userId: user.id,
        mangaId: cleanMangaId,
        posterUrl: cleanPosterUrl,
      },
      update: {
        posterUrl: cleanPosterUrl,
      },
    });

    revalidatePath(`/manga/${cleanMangaId}`);

    return { ok: true, message: "Poster updated." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Could not save your poster.",
    };
  }
}

const maxCommentLength = 1000;

function parseCommentBody(formData: FormData) {
  return String(formData.get("body") ?? "").trim();
}

export async function createMangaCommentAction(
  _prevState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  try {
    const user = await ensureDbUser();

    if (!user) {
      return {
        ok: false,
        message: "Сэтгэгдэл бичихийн тулд нэвтэрнэ үү.",
      };
    }

    const mangaId = String(formData.get("mangaId") ?? "").trim();
    const parentId = String(formData.get("parentId") ?? "").trim();
    const body = parseCommentBody(formData);

    if (!mangaId) {
      return {
        ok: false,
        message: "Manga reference is missing.",
      };
    }

    if (body.length < 2) {
      return {
        ok: false,
        message: "Write at least 2 characters before posting.",
      };
    }

    if (body.length > maxCommentLength) {
      return {
        ok: false,
        message: `Comments must stay under ${maxCommentLength} characters.`,
      };
    }

    const manga = await prisma.manga.findUnique({
      where: { id: mangaId },
      select: { id: true },
    });

    if (!manga) {
      return {
        ok: false,
        message: "That manga could not be found.",
      };
    }

    if (parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId },
        select: {
          id: true,
          mangaId: true,
          parentId: true,
        },
      });

      if (!parentComment || parentComment.mangaId !== mangaId) {
        return {
          ok: false,
          message: "That reply target could not be found.",
        };
      }

      if (parentComment.parentId) {
        return {
          ok: false,
          message: "Replies can only be added to top-level comments.",
        };
      }
    }

    await prisma.comment.create({
      data: {
        mangaId,
        userId: user.id,
        parentId: parentId || null,
        body,
      },
    });

    revalidatePath(`/manga/${mangaId}`);

    return {
      ok: true,
      message: parentId ? "Reply added." : "Comment added.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Could not save your comment.",
    };
  }
}

export async function deleteMangaCommentAction(
  _prevState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  try {
    const user = await ensureDbUser();

    if (!user) {
      return {
        ok: false,
        message: "Сэтгэгдлээ устгахын тулд нэвтэрнэ үү.",
      };
    }

    const mangaId = String(formData.get("mangaId") ?? "").trim();
    const commentId = String(formData.get("commentId") ?? "").trim();

    if (!mangaId || !commentId) {
      return {
        ok: false,
        message: "Comment reference is missing.",
      };
    }

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: {
        id: true,
        mangaId: true,
        userId: true,
      },
    });

    if (!comment || comment.mangaId !== mangaId) {
      return {
        ok: false,
        message: "That comment could not be found.",
      };
    }

    if (comment.userId !== user.id) {
      return {
        ok: false,
        message: "You can only delete your own comments.",
      };
    }

    await prisma.comment.delete({
      where: {
        id: commentId,
      },
    });

    revalidatePath(`/manga/${mangaId}`);

    return {
      ok: true,
      message: "Comment deleted.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "Could not delete your comment.",
    };
  }
}

export type BookmarkResult = {
  ok: boolean;
  saved: boolean;
  needsSignIn?: boolean;
  message?: string;
};

/**
 * Saves or un-saves a series for the signed-in reader. Saved series are what
 * new-chapter notices go out to, so this is the reader's "follow" switch.
 */
export async function toggleBookmarkAction(
  mangaId: string,
): Promise<BookmarkResult> {
  const user = await ensureDbUser();

  if (!user) {
    return { ok: false, saved: false, needsSignIn: true };
  }

  const cleanMangaId = mangaId.trim();

  if (!cleanMangaId) {
    return { ok: false, saved: false, message: "Цуврал олдсонгүй." };
  }

  try {
    const existing = await prisma.bookmark.findUnique({
      where: { userId_mangaId: { userId: user.id, mangaId: cleanMangaId } },
      select: { id: true },
    });

    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      revalidatePath(`/manga/${cleanMangaId}`);
      return { ok: true, saved: false };
    }

    const manga = await prisma.manga.findUnique({
      where: { id: cleanMangaId },
      select: { id: true },
    });

    if (!manga) {
      return { ok: false, saved: false, message: "Цуврал олдсонгүй." };
    }

    await prisma.bookmark.upsert({
      where: { userId_mangaId: { userId: user.id, mangaId: cleanMangaId } },
      create: { userId: user.id, mangaId: cleanMangaId },
      update: {},
    });
    revalidatePath(`/manga/${cleanMangaId}`);
    return { ok: true, saved: true };
  } catch (error) {
    console.error("toggleBookmarkAction failed", error);
    return { ok: false, saved: false, message: "Хадгалж чадсангүй. Дахин оролдоно уу." };
  }
}

export type RatingResult = {
  ok: boolean;
  needsSignIn?: boolean;
  message?: string;
  average?: number;
  count?: number;
  score?: number;
};

/** Sets the signed-in reader's 1–5 star score for a series. */
export async function rateMangaAction(
  mangaId: string,
  score: number,
): Promise<RatingResult> {
  const user = await ensureDbUser();

  if (!user) {
    return { ok: false, needsSignIn: true };
  }

  const cleanMangaId = mangaId.trim();
  const cleanScore = Math.round(Number(score));

  if (!cleanMangaId || !Number.isFinite(cleanScore) || cleanScore < 1 || cleanScore > 5) {
    return { ok: false, message: "Үнэлгээ 1-5 од байна." };
  }

  try {
    const manga = await prisma.manga.findUnique({
      where: { id: cleanMangaId },
      select: { id: true },
    });

    if (!manga) {
      return { ok: false, message: "Цуврал олдсонгүй." };
    }

    await prisma.rating.upsert({
      where: { userId_mangaId: { userId: user.id, mangaId: cleanMangaId } },
      create: { userId: user.id, mangaId: cleanMangaId, score: cleanScore },
      update: { score: cleanScore },
    });

    const stats = await prisma.rating.aggregate({
      where: { mangaId: cleanMangaId },
      _avg: { score: true },
      _count: { _all: true },
    });

    revalidatePath(`/manga/${cleanMangaId}`);
    return {
      ok: true,
      score: cleanScore,
      average: stats._avg.score ?? cleanScore,
      count: stats._count._all,
    };
  } catch (error) {
    console.error("rateMangaAction failed", error);
    return { ok: false, message: "Үнэлж чадсангүй. Дахин оролдоно уу." };
  }
}
