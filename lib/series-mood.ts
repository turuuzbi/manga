import { sharedCache } from "@/lib/shared-cache";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import {
  REACTION_KINDS,
  emptyReactionCounts,
  isReactionKind,
  type ReactionKindValue,
} from "@/lib/reaction-kinds";

export type SeriesMood = {
  total: number;
  counts: Record<ReactionKindValue, number>;
  /** The chapters readers reacted to most, with the emoji they picked most. */
  peaks: Array<{ chapterId: string; chapterNumber: number; total: number; kind: ReactionKindValue }>;
};

/**
 * How readers reacted across a whole series. The same for everyone, so it is
 * cached for ten minutes: at most one small query per series in that time.
 */
export const loadSeriesMood = (mangaId: string) =>
  sharedCache(
    async (): Promise<SeriesMood> => {
      const rows = await prisma.$queryRaw<
        Array<{ chapterId: string; chapterNumber: number; kind: string; count: number }>
      >(Prisma.sql`
        SELECT c."id" AS "chapterId", c."chapterNumber", r."kind"::text AS kind, COUNT(*)::int AS count
        FROM "public"."ChapterReaction" r
        JOIN "public"."Chapter" c ON c."id" = r."chapterId"
        WHERE c."mangaId" = ${mangaId}
        GROUP BY c."id", c."chapterNumber", r."kind"
      `);

      const counts = emptyReactionCounts();
      const chapters = new Map<
        string,
        { chapterNumber: number; counts: Record<ReactionKindValue, number> }
      >();
      let total = 0;

      for (const row of rows) {
        if (!isReactionKind(row.kind)) continue;
        const count = Number(row.count);
        total += count;
        counts[row.kind] += count;
        const entry = chapters.get(row.chapterId) ?? {
          chapterNumber: Number(row.chapterNumber),
          counts: emptyReactionCounts(),
        };
        entry.counts[row.kind] += count;
        chapters.set(row.chapterId, entry);
      }

      const peaks = [...chapters.entries()]
        .map(([chapterId, entry]) => ({
          chapterId,
          chapterNumber: entry.chapterNumber,
          total: REACTION_KINDS.reduce((sum, kind) => sum + entry.counts[kind], 0),
          kind: REACTION_KINDS.reduce((best, kind) =>
            entry.counts[kind] > entry.counts[best] ? kind : best,
          ),
        }))
        .filter((peak) => peak.total >= 2)
        .sort((left, right) => right.total - left.total || right.chapterNumber - left.chapterNumber)
        .slice(0, 3);

      return { total, counts, peaks };
    },
    ["series-mood-v1", mangaId],
    { revalidate: 600 },
  )();
