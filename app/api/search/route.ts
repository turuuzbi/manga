import { loadHomeMangas } from "@/lib/catalog-cache";
import { searchSeries } from "@/lib/search-match";

/**
 * Live search suggestions for the top bar: up to 6 series whose name, author,
 * artist or genre fits the query, typed in Cyrillic or Latin letters. Public
 * data only, so it can be cached briefly. `?popular=1` answers the six most
 * opened series instead, in order and without the numbers.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 60);

  const popular = url.searchParams.get("popular") === "1";

  if (!popular && query.length < 2) {
    return Response.json({ results: [] });
  }

  try {
    // The cached catalogue, so typing never queries the database.
    const mangas = await loadHomeMangas();
    const rows = (
      popular
        ? [...mangas].sort((left, right) => right.viewCount - left.viewCount)
        : searchSeries(mangas, query)
    ).slice(0, 6);

    const results = rows.map((row) => ({
      id: row.id,
      title: row.mangaName,
      author: row.author,
      status: row.status,
      cover: row.defaultPoster ?? row.homeCoverImage ?? row.coverImage ?? null,
    }));

    return Response.json(
      { results },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    console.error("[search] failed", error);
    return Response.json({ results: [] }, { status: 503 });
  }
}
