import Link from "next/link";
import { ArrowLeft, Moon, Search, X } from "lucide-react";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { searchSeries } from "@/lib/search-match";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import {
  MangaPosterCard,
  SectionHeader,
  YUME_CARD_STYLES,
  buildGoogleFontsHref,
  type MangaStatusValue,
} from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";

export const dynamic = "force-dynamic";

const LIBRARY_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Marcellus&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,500&display=swap');

.yume-library { font-family: 'Plus Jakarta Sans', sans-serif; }
.yume-library * { box-sizing: border-box; }

.yume-library .yl-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: 'Marcellus', serif;
  font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--home-plum-soft); text-decoration: none;
  transition: color 0.2s, transform 0.2s;
}
.yume-library .yl-back:hover { color: var(--home-rose-deep); transform: translateX(-2px); }

.yume-library .yl-search {
  position: relative;
  display: flex; align-items: center;
  max-width: 460px;
}
.yume-library .yl-search svg {
  position: absolute; left: 16px;
  color: var(--home-gold); pointer-events: none;
}
.yume-library .yl-search input {
  width: 100%;
  padding: 13px 18px 13px 42px;
  border-radius: 999px;
  border: 1px solid var(--home-line);
  background: var(--home-paper);
  color: var(--home-plum);
  font-family: inherit; font-size: 14px;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.yume-library .yl-search input::placeholder { color: var(--home-plum-soft); }
.yume-library .yl-search input:focus {
  border-color: var(--home-rose);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--home-rose) 16%, transparent);
}

.yume-library .yl-filters {
  display: flex; flex-wrap: wrap; gap: 8px;
  margin-top: 18px;
}
.yume-library .yl-group-label {
  font-family: 'Marcellus', serif;
  font-size: 10px; letter-spacing: 0.24em; text-transform: uppercase;
  color: var(--home-gold);
  width: 100%; margin-bottom: 2px;
}
.yume-library .yl-more-genres { width: 100%; }
.yume-library .yl-more-genres summary { list-style: none; display: inline-block; }
.yume-library .yl-more-genres summary::-webkit-details-marker { display: none; }
.yume-library .yl-more-genres[open] summary { border-color: var(--home-rose); color: var(--home-rose-deep); }
.yume-library .yl-sort { display: flex; flex-wrap: wrap; gap: 6px; }
.yume-library .yl-active {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  margin: -14px 0 22px; padding: 12px 14px; border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--home-rose) 35%, var(--home-line));
  background: color-mix(in srgb, var(--home-rose) 7%, var(--home-paper));
}
.yume-library .yl-active-label {
  font-family: 'Marcellus', serif; font-size: 10.5px; letter-spacing: 0.2em;
  text-transform: uppercase; color: var(--home-plum-soft); margin-right: 2px;
}
.yume-library .yl-active-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 8px 5px 12px; border-radius: 999px; text-decoration: none;
  font-size: 12.5px; font-weight: 600; color: #fff;
  background: linear-gradient(135deg, #e8637e 0%, #b8405c 100%);
  transition: filter 0.2s;
}
.yume-library .yl-active-chip:hover { filter: brightness(1.08); }
.yume-library .yl-active-chip svg { opacity: 0.85; }
.yume-library .yl-active-clear {
  margin-left: auto; font-family: 'Marcellus', serif; font-size: 11px;
  letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--home-rose-deep); text-decoration: none;
}
.yume-library .yl-active-clear:hover { text-decoration: underline; }
.yume-library .yl-count {
  font-family: 'Marcellus', serif;
  font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase;
  color: var(--home-plum-soft);
}
.yume-library .yl-empty {
  border-radius: 24px;
  border: 1px dashed var(--home-line-strong);
  background: var(--home-paper);
  padding: 60px 24px; text-align: center;
  color: var(--home-plum-soft);
}
`;

const STATUS_FILTERS: Array<{ value: MangaStatusValue; label: string }> = [
  { value: "ONGOING", label: "Гарч байгаа" },
  { value: "COMPLETED", label: "Дууссан" },
  { value: "CATCHING_UP", label: "Гүйцэж байна" },
  { value: "STOPPED", label: "Зогссон" },
  { value: "ONESHOT", label: "Oneshot" },
];

const SORT_OPTIONS = [
  { value: "new", label: "Шинэчлэгдсэн" },
  { value: "popular", label: "Их үзэлттэй" },
  { value: "az", label: "А-Я" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

function isSortValue(value: string): value is SortValue {
  return SORT_OPTIONS.some((entry) => entry.value === value);
}

/** Genres shown before the rest fold under "Бусад төрөл". */
const VISIBLE_GENRES = 10;

const VALID_STATUSES = new Set(STATUS_FILTERS.map((entry) => entry.value));

function isStatusValue(value: string): value is MangaStatusValue {
  return VALID_STATUSES.has(value as MangaStatusValue);
}

/** Keeps the other active filters when a pill toggles one of them. */
function buildHref(params: {
  q?: string;
  genre?: string;
  status?: string;
  sort?: SortValue;
}) {
  const search = new URLSearchParams();

  if (params.q) search.set("q", params.q);
  if (params.genre) search.set("genre", params.genre);
  if (params.status) search.set("status", params.status);
  // "new" is the default, so it stays out of the address.
  if (params.sort && params.sort !== "new") search.set("sort", params.sort);

  const query = search.toString();

  return query ? `/manga?${query}` : "/manga";
}

type LibraryPageProps = {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    status?: string;
    sort?: string;
  }>;
};

export default async function MangaLibraryPage({
  searchParams,
}: LibraryPageProps) {
  const params = await searchParams;
  const query = (params.q ?? "").trim();
  const genre = (params.genre ?? "").trim();
  const status = (params.status ?? "").trim().toUpperCase();
  const activeStatus = isStatusValue(status) ? status : null;
  const sortParam = (params.sort ?? "").trim().toLowerCase();
  const sort: SortValue = isSortValue(sortParam) ? sortParam : "new";
  // Every link on the page keeps the current search, filters and sort.
  const keep = {
    q: query,
    genre: genre || undefined,
    status: activeStatus ?? undefined,
    sort,
  };

  // Same matching as the top bar's suggestions: Cyrillic or Latin letters.
  const matchIds = query
    ? searchSeries(await loadHomeMangas(), query).map((manga) => manga.id)
    : null;

  const where: Prisma.MangaWhereInput = {
    ...(matchIds ? { id: { in: matchIds } } : {}),
    ...(genre ? { genres: { some: { genre: { is: { name: genre } } } } } : {}),
    ...(activeStatus ? { status: activeStatus } : {}),
  };

  // No auth here: the catalogue is the same for everyone, and the menu learns
  // who is looking from the browser's status call. That keeps this page off
  // the auth middleware entirely (see proxy.ts).
  const [mangas, genreFilters] = await Promise.all([
    prisma.manga.findMany({
      where,
      orderBy: { mangaName: "asc" },
      include: {
        genres: { include: { genre: true } },
        chapters: {
          orderBy: { chapterNumber: "desc" },
          take: 1,
          select: { chapterNumber: true, publishedAt: true },
        },
      },
    }),
    prisma.genre.findMany({
      // See app/page.tsx: never offer a filter with nothing behind it.
      where: { mangas: { some: {} } },
      orderBy: { name: "asc" },
      include: { _count: { select: { mangas: true } } },
    }),
  ]);

  const sorted = [...mangas].sort((left, right) => {
    if (sort === "popular") {
      return (
        right.viewCount - left.viewCount ||
        left.mangaName.localeCompare(right.mangaName)
      );
    }

    if (sort === "new") {
      const leftTime = left.chapters[0]?.publishedAt?.getTime() ?? 0;
      const rightTime = right.chapters[0]?.publishedAt?.getTime() ?? 0;
      return (
        rightTime - leftTime || left.mangaName.localeCompare(right.mangaName)
      );
    }

    return left.mangaName.localeCompare(right.mangaName);
  });

  // Most-used genres first; the active one always stays in view.
  const genresByCount = [...genreFilters].sort(
    (left, right) =>
      right._count.mangas - left._count.mangas ||
      left.name.localeCompare(right.name),
  );
  const shownGenres = genresByCount.slice(0, VISIBLE_GENRES);
  if (genre && !shownGenres.some((entry) => entry.name === genre)) {
    const active = genresByCount.find((entry) => entry.name === genre);
    if (active) shownGenres.push(active);
  }
  const foldedGenres = genresByCount.filter(
    (entry) => !shownGenres.includes(entry),
  );

  const series = sorted.map((manga) => ({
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

  const customFontsHref = buildGoogleFontsHref(
    series
      .map((manga) => manga.titleFont ?? "")
      .filter(Boolean) as string[],
  );

  const headingTitle = query ? `"${query}" хайлт` : "Бүх манга";

  return (
    <>
      {customFontsHref ? (
        <link rel="stylesheet" href={customFontsHref} />
      ) : null}
      <style>{YUME_CARD_STYLES}</style>
      <style>{LIBRARY_STYLES}</style>

      <div className="yume-surface yume-library relative min-h-screen">
        <CelestialFrame />

        <MangaTopNav />

        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-7xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/" className="motion-ink-up yl-back">
            <ArrowLeft size={15} />
            Нүүр
          </Link>

          <div className="motion-ink-up mt-6">
            <SectionHeader eyebrow="Бүх цуглуулга" title={headingTitle} />
          </div>

          <form action="/manga" className="motion-ink-up yl-search">
            <Search size={15} />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Цуврал, зохиолч хайх..."
              aria-label="Хайх"
            />
            {genre ? <input type="hidden" name="genre" value={genre} /> : null}
            {activeStatus ? (
              <input type="hidden" name="status" value={activeStatus} />
            ) : null}
            {sort !== "new" ? (
              <input type="hidden" name="sort" value={sort} />
            ) : null}
          </form>

          <div className="motion-ink-up yl-filters">
            <span className="yl-group-label">Төлөв</span>
            <Link
              href={buildHref({ ...keep, status: undefined })}
              className={`yume-pill${activeStatus === null ? " active" : ""}`}
            >
              Бүгд
            </Link>
            {STATUS_FILTERS.map((entry) => (
              <Link
                key={entry.value}
                href={buildHref({
                  ...keep,
                  status: activeStatus === entry.value ? undefined : entry.value,
                })}
                className={`yume-pill${activeStatus === entry.value ? " active" : ""}`}
              >
                {entry.label}
              </Link>
            ))}
          </div>

          <div className="motion-ink-up yl-filters mb-8">
            <span className="yl-group-label">Төрөл</span>
            <Link
              href={buildHref({ ...keep, genre: undefined })}
              className={`yume-pill${genre ? "" : " active"}`}
            >
              Бүгд
            </Link>
            {shownGenres.map((entry) => (
              <Link
                key={entry.name}
                href={buildHref({
                  ...keep,
                  genre: genre === entry.name ? undefined : entry.name,
                })}
                title={`${entry._count.mangas} манга`}
                className={`yume-pill${genre === entry.name ? " active" : ""}`}
              >
                {entry.name}
              </Link>
            ))}
            {foldedGenres.length > 0 ? (
              <details className="yl-more-genres">
                <summary className="yume-pill">
                  Бусад төрөл (+{foldedGenres.length})
                </summary>
                <div className="yl-filters" style={{ marginTop: 8 }}>
                  {foldedGenres.map((entry) => (
                    <Link
                      key={entry.name}
                      href={buildHref({ ...keep, genre: entry.name })}
                      title={`${entry._count.mangas} манга`}
                      className="yume-pill"
                    >
                      {entry.name}
                    </Link>
                  ))}
                </div>
              </details>
            ) : null}
          </div>

          {query || genre || activeStatus ? (
            <div className="yl-active" aria-label="Идэвхтэй шүүлтүүд">
              <span className="yl-active-label">Шүүлт</span>
              {query ? (
                <Link
                  href={buildHref({ ...keep, q: undefined })}
                  className="yl-active-chip"
                  aria-label={`"${query}" хайлтыг арилгах`}
                >
                  “{query}” <X size={13} />
                </Link>
              ) : null}
              {activeStatus ? (
                <Link
                  href={buildHref({ ...keep, status: undefined })}
                  className="yl-active-chip"
                  aria-label={`${STATUS_FILTERS.find((entry) => entry.value === activeStatus)?.label} шүүлтийг арилгах`}
                >
                  {STATUS_FILTERS.find((entry) => entry.value === activeStatus)?.label}
                  <X size={13} />
                </Link>
              ) : null}
              {genre ? (
                <Link
                  href={buildHref({ ...keep, genre: undefined })}
                  className="yl-active-chip"
                  aria-label={`${genre} шүүлтийг арилгах`}
                >
                  {genre} <X size={13} />
                </Link>
              ) : null}
              <Link
                href={buildHref({ sort })}
                className="yl-active-clear"
              >
                Бүгдийг цэвэрлэх
              </Link>
            </div>
          ) : null}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="yl-count">{series.length} цуврал</p>
            <div className="yl-sort" role="group" aria-label="Эрэмбэлэх">
              {SORT_OPTIONS.map((entry) => (
                <Link
                  key={entry.value}
                  href={buildHref({ ...keep, sort: entry.value })}
                  aria-current={sort === entry.value ? "true" : undefined}
                  className={`yume-pill${sort === entry.value ? " active" : ""}`}
                >
                  {entry.label}
                </Link>
              ))}
            </div>
          </div>

          {series.length > 0 ? (
            <div className="yume-grid">
              {series.map((manga, index) => (
                <MangaPosterCard
                  key={manga.id}
                  manga={manga}
                  activeGenre={genre || null}
                  delayIndex={index}
                />
              ))}
            </div>
          ) : (
            <div className="yl-empty">
              <Moon size={26} style={{ color: "var(--home-gold)" }} />
              <p
                className="mt-3"
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontSize: 22,
                }}
              >
                {query
                  ? `"${query}"-д тохирох манга олдсонгүй.`
                  : "Энэ шүүлтэд тохирох манга алга байна."}
              </p>
              <Link href="/manga" className="yume-viewall mt-4 inline-flex">
                Шүүлтийг цэвэрлэх
              </Link>
            </div>
          )}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
