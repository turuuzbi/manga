import prisma from "@/lib/db";
import {
  emptyReactionCounts,
  isReactionKind,
  type ReactionSummary,
} from "@/lib/reaction-kinds";

/** Reaction counts for one chapter, plus the given reader's own pick. */
export async function loadChapterReactions(
  chapterId: string,
  userId: string | null,
): Promise<ReactionSummary> {
  const [groups, mine] = await Promise.all([
    prisma.chapterReaction.groupBy({
      by: ["kind"],
      where: { chapterId },
      _count: { _all: true },
    }),
    userId
      ? prisma.chapterReaction.findUnique({
          where: { userId_chapterId: { userId, chapterId } },
          select: { kind: true },
        })
      : null,
  ]);

  const counts = emptyReactionCounts();
  for (const group of groups) {
    if (isReactionKind(group.kind)) {
      counts[group.kind] = group._count._all;
    }
  }

  return {
    counts,
    mine: mine && isReactionKind(mine.kind) ? mine.kind : null,
  };
}
