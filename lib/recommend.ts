/**
 * "Танд таалагдаж магадгүй" picks, worked out from the catalogue and how many
 * chapters the reader has opened in each series. Pure: no database access, so
 * the homepage and the reader can both use it on already-loaded rows.
 */

type CatalogEntry = {
  id: string;
  mangaName: string;
  viewCount: number;
  chapters: { chapterNumber: number }[];
  genres: { genre: { name: string } }[];
};

export type Recommendation<T> = {
  manga: T;
  /** The read series it is closest to, for the "why" line. */
  because: string | null;
};

export function recommendSeries<T extends CatalogEntry>(
  catalog: T[],
  /** Chapters opened, by series id. */
  readCounts: Map<string, number>,
  limit: number,
): Recommendation<T>[] {
  const read = catalog.filter((manga) => (readCounts.get(manga.id) ?? 0) > 0);
  if (read.length === 0) return [];

  // A genre most series carry ("Романс") says little about taste; a rare one
  // says a lot.
  const seriesPerGenre = new Map<string, number>();
  for (const manga of catalog) {
    for (const { genre } of manga.genres) {
      seriesPerGenre.set(genre.name, (seriesPerGenre.get(genre.name) ?? 0) + 1);
    }
  }
  const rarity = (name: string) =>
    Math.log((catalog.length + 1) / (seriesPerGenre.get(name) ?? 1));

  // Square root, so one 150-chapter series does not drown out the rest.
  const taste = new Map<string, number>();
  for (const manga of read) {
    const weight = Math.sqrt(readCounts.get(manga.id) ?? 0);
    for (const { genre } of manga.genres) {
      taste.set(genre.name, (taste.get(genre.name) ?? 0) + weight);
    }
  }

  const similarity = (left: T, right: T) => {
    const names = new Set(left.genres.map((entry) => entry.genre.name));
    return right.genres.reduce(
      (sum, { genre }) => sum + (names.has(genre.name) ? rarity(genre.name) : 0),
      0,
    );
  };

  return catalog
    .filter((manga) => !readCounts.has(manga.id) && manga.chapters.length > 0)
    .map((manga) => ({
      manga,
      score:
        manga.genres.reduce(
          (sum, { genre }) => sum + (taste.get(genre.name) ?? 0) * rarity(genre.name),
          0,
        ) / Math.sqrt(Math.max(manga.genres.length, 1)),
    }))
    .filter((row) => row.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score || right.manga.viewCount - left.manga.viewCount,
    )
    .slice(0, limit)
    .map(({ manga }) => {
      const closest = read
        .map((entry) => ({
          name: entry.mangaName,
          value:
            similarity(entry, manga) * Math.sqrt(readCounts.get(entry.id) ?? 1),
        }))
        .sort((left, right) => right.value - left.value)[0];

      return { manga, because: closest && closest.value > 0 ? closest.name : null };
    });
}
