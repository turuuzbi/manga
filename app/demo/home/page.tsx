import { previewOnly } from "@/app/demo/guard";
import { HomeLanding } from "@/app/_components/HomeLanding";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { recommendSeries } from "@/lib/recommend";

export const dynamic = "force-dynamic";

export default async function Demo() {
  previewOnly();
  const catalog = await loadHomeMangas();
  const ranked = [...catalog].sort((a, b) => b.viewCount - a.viewCount);
  const toSeries = (manga: (typeof catalog)[number]) => ({
    id: manga.id,
    title: manga.mangaName,
    genres: manga.genres.map((entry) => entry.genre.name),
    latestChapter: manga.chapters[0]?.chapterNumber ?? 0,
    coverUrl: manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? undefined,
    status: manga.status,
    titleFont: manga.titleFont ?? null,
  });
  const reads = [45, 158, 12, 88, 30];
  const items = ranked.slice(0, 5).map((manga, index) => ({
    id: manga.id,
    title: manga.mangaName,
    titleFont: manga.titleFont ?? null,
    coverUrl: toSeries(manga).coverUrl,
    readCount: Math.min(reads[index], manga._count.chapters),
    totalCount: manga._count.chapters,
    lastNumber: reads[index],
    next:
      index === 1
        ? null
        : { id: "x", number: reads[index] + 1, locked: index === 3, spendsFreeRead: index === 2 },
  }));
  const counts = new Map(items.map((item) => [item.id, item.readCount]));

  return (
    <HomeLanding
      continueReading={items}
      freeRemaining={2}
      forYou={recommendSeries(catalog, counts, 10).map(({ manga, because }) => ({
        manga: toSeries(manga),
        because,
      }))}
      serverNow={Date.now()}
      yearCovers={ranked.slice(0, 4).flatMap((manga) => toSeries(manga).coverUrl ?? [])}
      topViewed={ranked.slice(0, 10).map(toSeries)}
      allManga={catalog.map(toSeries)}
    />
  );
}
