import prisma from "@/lib/db";
import { notFound } from "next/navigation";
import { previewOnly } from "@/app/demo/guard";
import { ReaderExperience } from "@/app/reader/ReaderExperience";
import { emptyReactionCounts } from "@/lib/reaction-kinds";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { recommendSeries } from "@/lib/recommend";

export const dynamic = "force-dynamic";

export default async function Demo({ searchParams }: { searchParams: Promise<{ last?: string }> }) {
  previewOnly();
  const { last } = await searchParams;
  const catalog = await loadHomeMangas();
  const series = [...catalog].sort((a, b) => b.viewCount - a.viewCount)[1];
  const chapters = await prisma.chapter.findMany({
    where: { mangaId: series.id },
    orderBy: { chapterNumber: "asc" },
    select: { id: true, chapterNumber: true, title: true, coverImage: true },
  });
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapters[0]?.id ?? "" },
    include: { pages: { orderBy: { pageNumber: "asc" } } },
  });
  if (!chapter) notFound();
  const next = chapters[1];

  return (
    <ReaderExperience
      manga={{ id: series.id, name: series.mangaName }}
      chapter={{ id: chapter.id, number: chapter.chapterNumber, title: chapter.title }}
      comments={{ total: 0, latest: [] } as never}
      reactions={{ counts: emptyReactionCounts(), mine: null }}
      freeRemaining={2}
      pages={chapter.pages}
      previousChapter={null}
      nextChapter={
        last
          ? null
          : {
              id: next.id,
              number: next.chapterNumber,
              title: next.title,
              coverUrl: next.coverImage ?? series.coverImage,
              isLocked: false,
              spendsFreeRead: true,
            }
      }
      chapters={chapters.map((entry, index) => ({
        id: entry.id,
        number: entry.chapterNumber,
        title: entry.title,
        isRead: index < 6,
        isLocked: index >= chapters.length - 5,
        spendsFreeRead: index >= 6,
      }))}
      seriesEnd={
        last
          ? {
              isComplete: last === "done",
              isSaved: false,
              suggestions: recommendSeries(catalog, new Map([[series.id, 100]]), 3).map(({ manga }) => ({
                id: manga.id,
                title: manga.mangaName,
                coverUrl: manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage,
              })),
            }
          : null
      }
    />
  );
}
