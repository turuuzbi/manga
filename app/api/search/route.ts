import prisma from "@/lib/db";

/**
 * Live search suggestions for the top bar: up to 6 series whose name, author
 * or artist contains the query. Public data only, so it can be cached briefly.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 60);

  if (query.length < 2) {
    return Response.json({ results: [] });
  }

  try {
    const rows = await prisma.manga.findMany({
      where: {
        OR: [
          { mangaName: { contains: query, mode: "insensitive" } },
          { author: { contains: query, mode: "insensitive" } },
          { artist: { contains: query, mode: "insensitive" } },
        ],
      },
      orderBy: { viewCount: "desc" },
      take: 6,
      select: {
        id: true,
        mangaName: true,
        author: true,
        status: true,
        defaultPoster: true,
        homeCoverImage: true,
        coverImage: true,
      },
    });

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
