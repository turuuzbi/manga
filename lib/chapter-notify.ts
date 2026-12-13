import prisma from "@/lib/db";

/**
 * Tells every reader who saved a series that it has a new chapter. The notice
 * lands in their МЭДЭЭ feed and unread badge, like a reward notice.
 *
 * It links to the series page, not the reader: the newest chapters can be
 * subscriber-only, and the series page shows that before anyone taps in.
 *
 * Never throws. A failed notice must not fail the chapter upload itself.
 */
export async function notifyNewChapter({
  mangaId,
  mangaName,
  chapterId,
  chapterNumber,
}: {
  mangaId: string;
  mangaName: string;
  chapterId: string;
  chapterNumber: number;
}) {
  try {
    const readers = await prisma.bookmark.findMany({
      where: { mangaId },
      select: { userId: true },
    });

    if (readers.length === 0) {
      return 0;
    }

    const result = await prisma.userNotification.createMany({
      data: readers.map((reader) => ({
        userId: reader.userId,
        kind: "NEW_CHAPTER" as const,
        message: `${mangaName}: Бүлэг ${chapterNumber} гарлаа`,
        href: `/manga/${mangaId}`,
        chapterId,
      })),
      // The (userId, chapterId) unique index makes a repeat a no-op.
      skipDuplicates: true,
    });

    return result.count;
  } catch (error) {
    console.error("New-chapter notices failed", { mangaId, chapterId, error });
    return 0;
  }
}
