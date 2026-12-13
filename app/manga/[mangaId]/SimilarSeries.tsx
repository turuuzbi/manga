import prisma from "@/lib/db";
import {
  MangaPosterCard,
  SectionHeader,
  YUME_CARD_STYLES,
  buildGoogleFontsHref,
  type MangaSeries,
} from "@/app/_components/MangaPosterCard";

/** How many series the row shows. */
const SIMILAR_LIMIT = 5;
/** How many candidates to rank before picking the top few. */
const CANDIDATE_LIMIT = 40;

/**
 * "Танд таалагдаж магадгүй": other series sharing this one's genres, the ones
 * sharing the most genres first, then the most read. Nothing shows when the
 * series has no genres or nothing else shares them.
 */
export async function SimilarSeries({
  mangaId,
  genreIds,
}: {
  mangaId: string;
  genreIds: string[];
}) {
  if (genreIds.length === 0) {
    return null;
  }

  const candidates = await prisma.manga.findMany({
    where: {
      id: { not: mangaId },
      genres: { some: { genreId: { in: genreIds } } },
    },
    orderBy: { viewCount: "desc" },
    take: CANDIDATE_LIMIT,
    include: {
      genres: { include: { genre: true } },
      chapters: {
        orderBy: { chapterNumber: "desc" },
        take: 1,
        select: { chapterNumber: true },
      },
    },
  });

  if (candidates.length === 0) {
    return null;
  }

  const wanted = new Set(genreIds);
  const shared = (manga: (typeof candidates)[number]) =>
    manga.genres.filter((entry) => wanted.has(entry.genreId)).length;

  const picked = [...candidates]
    .sort(
      (left, right) =>
        shared(right) - shared(left) || right.viewCount - left.viewCount,
    )
    .slice(0, SIMILAR_LIMIT);

  const series: MangaSeries[] = picked.map((manga) => ({
    id: manga.id,
    title: manga.mangaName,
    genres: manga.genres.map((entry) => entry.genre.name),
    latestChapter: manga.chapters[0]?.chapterNumber ?? 0,
    coverUrl:
      manga.defaultPoster ??
      manga.homeCoverImage ??
      manga.coverImage ??
      undefined,
    status: manga.status,
    titleFont: manga.titleFont ?? null,
  }));

  const fontsHref = buildGoogleFontsHref(
    series.map((manga) => manga.titleFont ?? "").filter(Boolean) as string[],
  );

  return (
    <section
      aria-label="Танд таалагдаж магадгүй"
      className="motion-ink-up yd-similar"
    >
      <style>{YUME_CARD_STYLES}</style>
      {fontsHref ? <link rel="stylesheet" href={fontsHref} /> : null}
      <SectionHeader eyebrow="Ижил төрлийн" title="Танд таалагдаж магадгүй" />
      <div className="yume-grid">
        {series.map((manga, index) => (
          <MangaPosterCard key={manga.id} manga={manga} delayIndex={index} />
        ))}
      </div>
    </section>
  );
}
