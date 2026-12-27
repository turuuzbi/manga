import Link from "next/link";
import { ArrowLeft, ChevronRight, LayoutGrid, List, Moon, Search, X } from "lucide-react";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { searchSeries } from "@/lib/search-match";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import {
  MangaPosterCard,
  STATUS_LABELS,
  SectionHeader,
  YUME_CARD_STYLES,
  buildGoogleFontsHref,
  type MangaStatusValue,
} from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { thumb } from "@/lib/thumb";

export const dynamic = "force-dynamic";

const LIBRARY_STYLES = `

.yume-library { font-family: var(--font-body), sans-serif; }
.yume-library * { box-sizing: border-box; }

.yume-library .yl-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-label), serif;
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
}
.yume-library .yl-group { margin-top: 18px; }
.yume-library .yl-group-label {
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.24em; text-transform: uppercase;
  color: var(--home-gold);
  display: block; margin-bottom: 10px;
}
/* On phones each filter is one row to swipe, so the covers start on the first
   screen. The folded genres are on /genres, linked beside the label. */
@media (max-width: 639px) {
  .yume-library .yl-group > .yl-filters {
    flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none;
    margin-inline: -16px; padding: 2px 16px 12px;
  }
  .yume-library .yl-group { margin-top: 12px; }
  .yume-library .yl-group > .yl-filters::-webkit-scrollbar { display: none; }
  .yume-library .yl-group .yume-pill { flex: none; }
  .yume-library .yl-more-genres { display: none; }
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
  font-family: var(--font-label), serif; font-size: 10.5px; letter-spacing: 0.2em;
  text-transform: uppercase; color: var(--home-plum-soft); margin-right: 2px;
}
.yume-library .yl-active-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 8px 5px 12px; border-radius: 999px; text-decoration: none;
  font-size: 12.5px; font-weight: 600; color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
  transition: filter 0.2s;
}
.yume-library .yl-active-chip:hover { filter: brightness(1.08); }
.yume-library .yl-active-chip svg { opacity: 0.85; }
.yume-library .yl-active-clear {
  margin-left: auto; font-family: var(--font-label), serif; font-size: 11px;
  letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--home-rose-deep); text-decoration: none;
}
.yume-library .yl-active-clear:hover { text-decoration: underline; }
.yume-library .yl-genres-link { display: inline-flex; align-items: center; gap: 3px; margin-left: 12px; font-size: 13px; letter-spacing: 0; text-transform: none; font-family: var(--font-body), sans-serif; font-weight: 600; color: var(--home-rose-deep); text-decoration: none; }
.yume-library .yl-genres-link:hover { text-decoration: underline; }
.yume-library .yl-shapes { display: inline-flex; border: 1px solid var(--home-line-strong); border-radius: 12px; overflow: hidden; }
.yume-library .yl-shapes a { display: flex; align-items: center; justify-content: center; width: 42px; height: 34px; color: var(--home-plum-soft); }
.yume-library .yl-shapes a[aria-current] { background: var(--home-plum); color: var(--home-paper); }
.yume-library .yl-shapes a:focus-visible { outline: 3px solid var(--home-gold); outline-offset: -3px; }
.yume-library .yl-rows { display: grid; }
@media (min-width: 1000px) { .yume-library .yl-rows { grid-template-columns: 1fr 1fr; column-gap: 48px; } }
.yume-library .yl-row {
  display: flex; gap: 18px; padding: 18px 0; border-top: 1px solid var(--home-line);
  color: var(--home-plum); text-decoration: none;
}
.yume-library .yl-row img, .yume-library .yl-row-empty { flex: none; width: 92px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 10px; background: var(--home-paper-2); }
.yume-library .yl-row h3 { font-family: var(--font-display), serif; font-weight: 700; font-size: 21px; line-height: 1.15; transition: color 0.2s; }
.yume-library .yl-row:hover h3 { color: var(--home-rose-deep); }
.yume-library .yl-row:focus-visible { outline: 3px solid var(--home-gold); outline-offset: 2px; border-radius: 8px; }
.yume-library .yl-row-facts { margin-top: 5px; font-size: 13px; line-height: 1.5; color: var(--home-plum-soft); }
.yume-library .yl-row-text {
  margin-top: 8px; font-size: 14px; line-height: 1.6;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.yume-library .yl-count {
  font-family: var(--font-label), serif;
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

/** How long a series is, by chapters out so far. */
const LENGTH_FILTERS = [
  { value: "short", label: "50 хүртэл бүлэг", min: 0, max: 50 },
  { value: "medium", label: "51–100 бүлэг", min: 51, max: 100 },
  { value: "long", label: "100-аас дээш бүлэг", min: 101, max: Number.MAX_SAFE_INTEGER },
] as const;

type LengthValue = (typeof LENGTH_FILTERS)[number]["value"];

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
  length?: LengthValue;
  view?: "list";
}) {
  const search = new URLSearchParams();

  if (params.q) search.set("q", params.q);
  if (params.genre) search.set("genre", params.genre);
  if (params.status) search.set("status", params.status);
  // "new" is the default, so it stays out of the address.
  if (params.sort && params.sort !== "new") search.set("sort", params.sort);
  if (params.length) search.set("length", params.length);
  if (params.view) search.set("view", params.view);

  const query = search.toString();

  return query ? `/manga?${query}` : "/manga";
}

type LibraryPageProps = {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    status?: string;
    sort?: string;
    length?: string;
    view?: string;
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
  const activeLength = LENGTH_FILTERS.find((entry) => entry.value === params.length) ?? null;
  const view = params.view === "list" ? ("list" as const) : undefined;
  // Every link on the page keeps the current search, filters and sort.
  const keep = {
    q: query,
    genre: genre || undefined,
    status: activeStatus ?? undefined,
    sort,
    length: activeLength?.value,
    view,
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
        _count: { select: { chapters: true } },
      },
    }),
    prisma.genre.findMany({
      // See app/page.tsx: never offer a filter with nothing behind it.
      where: { mangas: { some: {} } },
      orderBy: { name: "asc" },
      include: { _count: { select: { mangas: true } } },
    }),
  ]);

  const fitting = activeLength
    ? mangas.filter(
        ({ _count }) =>
          _count.chapters >= activeLength.min && _count.chapters <= activeLength.max,
      )
    : mangas;
  const sorted = [...fitting].sort((left, right) => {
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
    author: manga.author,
    description: manga.description,
    chapterCount: manga._count.chapters,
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
            {activeLength ? (
              <input type="hidden" name="length" value={activeLength.value} />
            ) : null}
            {view ? <input type="hidden" name="view" value={view} /> : null}
          </form>

          <div className="motion-ink-up yl-group">
            <span className="yl-group-label">Төлөв</span>
            <div className="yl-filters">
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
          </div>

          <div className="motion-ink-up yl-group">
            <span className="yl-group-label">Урт</span>
            <div className="yl-filters">
              <Link
                href={buildHref({ ...keep, length: undefined })}
                className={`yume-pill${activeLength ? "" : " active"}`}
              >
                Бүгд
              </Link>
              {LENGTH_FILTERS.map((entry) => (
                <Link
                  key={entry.value}
                  href={buildHref({
                    ...keep,
                    length: activeLength?.value === entry.value ? undefined : entry.value,
                  })}
                  className={`yume-pill${activeLength?.value === entry.value ? " active" : ""}`}
                >
                  {entry.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="motion-ink-up yl-group mb-8">
            <span className="yl-group-label">
              Төрөл
              <Link href="/genres" className="yl-genres-link">
                Зургаар үзэх <ChevronRight size={14} />
              </Link>
            </span>
            <div className="yl-filters">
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
          </div>

          {query || genre || activeStatus || activeLength ? (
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
              {activeLength ? (
                <Link
                  href={buildHref({ ...keep, length: undefined })}
                  className="yl-active-chip"
                  aria-label={`${activeLength.label} шүүлтийг арилгах`}
                >
                  {activeLength.label} <X size={13} />
                </Link>
              ) : null}
              <Link
                href={buildHref({ sort, view })}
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
              <span className="yl-shapes" role="group" aria-label="Харагдах байдал">
                <Link
                  href={buildHref({ ...keep, view: undefined })}
                  aria-label="Хавтсаар"
                  title="Хавтсаар"
                  aria-current={view ? undefined : "true"}
                >
                  <LayoutGrid size={17} />
                </Link>
                <Link
                  href={buildHref({ ...keep, view: "list" })}
                  aria-label="Тайлбартай жагсаалт"
                  title="Тайлбартай жагсаалт"
                  aria-current={view ? "true" : undefined}
                >
                  <List size={18} />
                </Link>
              </span>
            </div>
          </div>

          {series.length > 0 && view === "list" ? (
            <div className="yl-rows">
              {series.map((manga) => {
                const cover = thumb(manga.coverUrl, 256);
                return (
                  <Link key={manga.id} href={`/manga/${manga.id}`} prefetch={false} className="yl-row">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" loading="lazy" />
                    ) : (
                      <span className="yl-row-empty" />
                    )}
                    <div className="min-w-0">
                      <h3>{manga.title}</h3>
                      <p className="yl-row-facts">
                        {[
                          STATUS_LABELS[manga.status],
                          `${manga.chapterCount} бүлэг`,
                          manga.genres.slice(0, 3).join(", "),
                        ]
                          .filter(Boolean)
                          .join(". ")}
                      </p>
                      {manga.description ? <p className="yl-row-text">{manga.description}</p> : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : series.length > 0 ? (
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
                  fontFamily: "var(--font-display), serif",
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
