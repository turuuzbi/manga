import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Crown, Star } from "lucide-react";
import { sharedCache } from "@/lib/shared-cache";
import prisma from "@/lib/db";
import { thumb } from "@/lib/thumb";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import {
  STATUS_LABELS,
  SectionHeader,
  YUME_CARD_STYLES,
  buildGoogleFontsHref,
  formatFontFamily,
  type MangaStatusValue,
} from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";


export const metadata: Metadata = {
  title: "Шилдэг цувралууд — ЮҮМЭ Орчуулагч",
  description: "Энэ долоо хоног, энэ сар болон бүх цаг үеийн хамгийн их уншигдсан, өндөр үнэлгээтэй цувралууд.",
};

type Period = "week" | "month" | "all" | "rated";

const PERIODS: { value: Period; label: string; eyebrow: string }[] = [
  { value: "week", label: "7 хоног", eyebrow: "Энэ долоо хоногт хамгийн их уншсан" },
  { value: "month", label: "Сар", eyebrow: "Сүүлийн 30 хоногт хамгийн их уншсан" },
  { value: "all", label: "Бүх цаг үе", eyebrow: "Бүх цаг үеийн хамгийн их уншсан" },
  { value: "rated", label: "Үнэлгээ", eyebrow: "Уншигчдын хамгийн өндөр үнэлгээ" },
];

export const dynamic = "force-dynamic";

const LIMIT = 20;
const DAY = 24 * 60 * 60 * 1000;

type RankedSeries = {
  id: string;
  title: string;
  coverUrl: string | null;
  status: string;
  titleFont: string | null;
  genres: string[];
  rating: { average: number; count: number } | null;
};

const mangaSelect = {
  id: true,
  mangaName: true,
  status: true,
  titleFont: true,
  defaultPoster: true,
  homeCoverImage: true,
  coverImage: true,
  genres: { select: { genre: { select: { name: true } } } },
} as const;

type MangaRow = {
  id: string;
  mangaName: string;
  status: string;
  titleFont: string | null;
  defaultPoster: string | null;
  homeCoverImage: string | null;
  coverImage: string | null;
  genres: { genre: { name: string } }[];
};

function toRanked(
  manga: MangaRow,
  rating: RankedSeries["rating"] = null,
): RankedSeries {
  return {
    id: manga.id,
    title: manga.mangaName,
    coverUrl: manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? null,
    status: manga.status,
    titleFont: manga.titleFont,
    genres: manga.genres.map((entry) => entry.genre.name).slice(0, 2),
    rating,
  };
}

async function orderedMangas(ids: string[]) {
  const rows = await prisma.manga.findMany({
    where: { id: { in: ids } },
    select: mangaSelect,
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id): MangaRow[] => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}

async function computeRanking(period: Period): Promise<RankedSeries[]> {
  if (period === "all") {
    const rows = await prisma.manga.findMany({
      where: { viewCount: { gt: 0 } },
      orderBy: [{ viewCount: "desc" }, { mangaName: "asc" }],
      take: LIMIT,
      select: mangaSelect,
    });
    return rows.map((row) => toRanked(row));
  }

  if (period === "rated") {
    const stats = await prisma.rating.groupBy({
      by: ["mangaId"],
      _avg: { score: true },
      _count: { _all: true },
    });
    const ranked = stats
      .map((entry) => ({
        id: entry.mangaId,
        average: entry._avg.score ?? 0,
        count: entry._count._all,
      }))
      .sort(
        (left, right) =>
          right.average - left.average || right.count - left.count,
      )
      .slice(0, LIMIT);
    const byId = new Map(ranked.map((entry) => [entry.id, entry]));
    const rows = await orderedMangas(ranked.map((entry) => entry.id));
    return rows.map((row) => {
      const entry = byId.get(row.id)!;
      return toRanked(row, { average: entry.average, count: entry.count });
    });
  }

  // Chapter opens in the window: one ReadingProgress row per reader per
  // chapter, stamped with its latest open.
  const since = new Date(Date.now() - (period === "week" ? 7 : 30) * DAY);
  const reads = await prisma.readingProgress.groupBy({
    by: ["mangaId"],
    where: { readAt: { gte: since } },
    _count: { _all: true },
    orderBy: { _count: { mangaId: "desc" } },
    take: LIMIT,
  });
  const rows = await orderedMangas(reads.map((entry) => entry.mangaId));
  return rows.map((row) => toRanked(row));
}

// Same for every visitor, so each list is cached for ten minutes instead of
// re-counting reads on each visit.
const loadRanking = sharedCache(computeRanking, ["ranking-v1"], {
  revalidate: 600,
});

const RANK_STYLES = `
.yume-rank { font-family: var(--font-body), sans-serif; }
.yume-rank .yr-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-label), serif; font-size: 12px; letter-spacing: 0.16em;
  text-transform: uppercase; color: var(--home-plum-soft); text-decoration: none;
}
.yume-rank .yr-back:hover { color: var(--home-rose-deep); }
.yume-rank .yr-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 8px; }
.yume-rank .yr-caption { font-size: 13px; color: var(--home-plum-soft); margin-bottom: 26px; }

.yume-rank .yr-podium {
  display: grid; gap: 16px; align-items: end;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 30px;
}
.yume-rank .yr-podium-item { order: 2; text-decoration: none; color: var(--home-plum); text-align: center; }
.yume-rank .yr-podium-item.p1 { order: 2; }
.yume-rank .yr-podium-item.p2 { order: 1; }
.yume-rank .yr-podium-item.p3 { order: 3; }
.yume-rank .yr-podium-cover {
  position: relative; aspect-ratio: 3 / 4; border-radius: 18px; overflow: hidden;
  border: 2px solid var(--home-line); background: var(--home-paper-2);
  box-shadow: 0 24px 40px -26px rgba(40, 18, 30, 0.7);
  transition: transform 0.25s;
}
.yume-rank .yr-podium-item:hover .yr-podium-cover { transform: translateY(-4px); }
.yume-rank .yr-podium-item.p1 .yr-podium-cover { border-color: var(--home-gold); }
.yume-rank .yr-podium-item.p2, .yume-rank .yr-podium-item.p3 { padding-top: 34px; }
.yume-rank .yr-podium-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.yume-rank .yr-medal {
  position: absolute; left: 50%; bottom: -1px; transform: translateX(-50%);
  min-width: 46px; padding: 6px 12px 5px; border-radius: 14px 14px 0 0;
  font-family: var(--font-display), serif; font-weight: 700; font-size: 22px; line-height: 1;
  color: #fff; background: linear-gradient(135deg, #b8405c, #e8637e);
}
.yume-rank .p1 .yr-medal { background: linear-gradient(135deg, #b38a2e, #e8c66a); color: #2a1a05; }
.yume-rank .p2 .yr-medal { background: linear-gradient(135deg, #8d939c, #d6dbe2); color: #1d2026; }
.yume-rank .p3 .yr-medal { background: linear-gradient(135deg, #8a5a32, #d29a68); color: #24130a; }
.yume-rank .yr-crown { display: block; margin: 0 auto 6px; color: var(--home-gold); }
.yume-rank .yr-podium-title {
  margin-top: 10px; font-family: var(--font-display), serif; font-weight: 700;
  font-size: clamp(14px, 2.2vw, 20px); line-height: 1.15;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}

.yume-rank .yr-list { display: flex; flex-direction: column; gap: 10px; }
.yume-rank .yr-row {
  display: grid; grid-template-columns: 44px 54px minmax(0, 1fr) auto; gap: 14px; align-items: center;
  padding: 10px 16px 10px 10px; border-radius: 16px;
  border: 1px solid var(--home-line); background: var(--home-paper);
  color: var(--home-plum); text-decoration: none;
  transition: border-color 0.2s, transform 0.2s;
}
.yume-rank .yr-row:hover { border-color: var(--home-rose); transform: translateX(2px); }
.yume-rank .yr-num {
  text-align: center; font-family: var(--font-display), serif; font-weight: 700;
  font-size: 26px; color: var(--home-gold); font-variant-numeric: tabular-nums;
}
.yume-rank .yr-thumb { width: 54px; aspect-ratio: 3 / 4; border-radius: 10px; overflow: hidden; background: var(--home-paper-2); }
.yume-rank .yr-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.yume-rank .yr-name {
  font-family: var(--font-display), serif; font-weight: 700; font-size: 19px; line-height: 1.15;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.yume-rank .yr-sub { margin-top: 3px; font-size: 12px; color: var(--home-plum-soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yume-rank .yr-score { display: inline-flex; align-items: center; gap: 5px; font-weight: 700; font-size: 14px; color: var(--home-plum); }
.yume-rank .yr-score svg { color: var(--home-gold); fill: var(--home-gold); }
.yume-rank .yr-score small { font-weight: 500; color: var(--home-plum-soft); }
.yume-rank .yr-podium-score { margin-top: 4px; justify-content: center; }
.yume-rank .yr-empty {
  padding: 40px 20px; text-align: center; border-radius: 18px;
  border: 1px dashed var(--home-line-strong); color: var(--home-plum-soft);
}
@media (max-width: 640px) {
  .yume-rank .yr-row { grid-template-columns: 30px 46px minmax(0, 1fr); gap: 10px; }
  .yume-rank .yr-row .yr-score { grid-column: 3; }
  .yume-rank .yr-num { font-size: 21px; }
  .yume-rank .yr-thumb { width: 46px; }
  .yume-rank .yr-podium { gap: 10px; }
  .yume-rank .yr-medal { font-size: 17px; min-width: 36px; padding: 5px 9px 4px; }
}
@media (prefers-reduced-motion: reduce) {
  .yume-rank .yr-row, .yume-rank .yr-podium-cover { transition: none; }
  .yume-rank .yr-row:hover, .yume-rank .yr-podium-item:hover .yr-podium-cover { transform: none; }
}
`;

function Score({ rating, className }: { rating: RankedSeries["rating"]; className?: string }) {
  if (!rating) return null;
  return (
    <span className={`yr-score ${className ?? ""}`}>
      <Star size={14} aria-hidden="true" />
      {rating.average.toFixed(1)}
      <small>({rating.count})</small>
    </span>
  );
}

export default async function RankingPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const params = await searchParams;
  const period: Period =
    PERIODS.find((entry) => entry.value === params.period)?.value ?? "week";
  const current = PERIODS.find((entry) => entry.value === period)!;
  const ranked = await loadRanking(period);
  const podium = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const fontsHref = buildGoogleFontsHref(
    ranked.map((entry) => entry.titleFont).filter((font): font is string => Boolean(font)),
  );

  return (
    <>
      {fontsHref ? <link rel="stylesheet" href={fontsHref} /> : null}
      <style>{YUME_CARD_STYLES}</style>
      <style>{RANK_STYLES}</style>

      <div className="yume-surface yume-rank relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav />

        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-5xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/" className="motion-ink-up yr-back">
            <ArrowLeft size={15} />
            Нүүр
          </Link>

          <div className="motion-ink-up mt-6">
            <SectionHeader eyebrow="Эрэмбэ" title="Шилдэг цувралууд" />
          </div>

          <nav className="motion-ink-up yr-tabs" aria-label="Эрэмбийн хугацаа">
            {PERIODS.map((entry) => (
              <Link
                key={entry.value}
                href={entry.value === "week" ? "/ranking" : `/ranking?period=${entry.value}`}
                className={`yume-pill${entry.value === period ? " active" : ""}`}
                aria-current={entry.value === period ? "page" : undefined}
              >
                {entry.label}
              </Link>
            ))}
          </nav>
          <p className="motion-ink-up yr-caption">{current.eyebrow}</p>

          {ranked.length === 0 ? (
            <div className="yr-empty">
              {period === "rated"
                ? "Одоохондоо үнэлгээ алга. Цувралын хуудсан дээр од дарж үнэлээрэй."
                : "Энэ хугацаанд уншилт бүртгэгдээгүй байна."}
            </div>
          ) : (
            <>
              <div className="motion-ink-up yr-podium">
                {podium.map((entry, index) => {
                  const cover = thumb(entry.coverUrl, 384);
                  return (
                    <Link
                      key={entry.id}
                      href={`/manga/${entry.id}`}
                      className={`yr-podium-item p${index + 1}`}
                    >
                      {index === 0 ? <Crown size={22} className="yr-crown" aria-hidden="true" /> : null}
                      <div className="yr-podium-cover">
                        {cover ? <img src={cover} alt="" /> : null}
                        <span className="yr-medal">{index + 1}</span>
                      </div>
                      <p
                        className="yr-podium-title"
                        style={entry.titleFont ? { fontFamily: formatFontFamily(entry.titleFont) } : undefined}
                      >
                        {entry.title}
                      </p>
                      <Score rating={entry.rating} className="yr-podium-score" />
                    </Link>
                  );
                })}
              </div>

              {rest.length > 0 ? (
                <ol className="motion-ink-up yr-list" start={4}>
                  {rest.map((entry, index) => {
                    const cover = thumb(entry.coverUrl, 128);
                    return (
                      <li key={entry.id}>
                        <Link href={`/manga/${entry.id}`} className="yr-row">
                          <span className="yr-num">{index + 4}</span>
                          <span className="yr-thumb">
                            {cover ? <img src={cover} alt="" loading="lazy" /> : null}
                          </span>
                          <span style={{ minWidth: 0 }}>
                            <span
                              className="yr-name"
                              style={{
                                display: "block",
                                ...(entry.titleFont ? { fontFamily: formatFontFamily(entry.titleFont) } : {}),
                              }}
                            >
                              {entry.title}
                            </span>
                            <span className="yr-sub" style={{ display: "block" }}>
                              {[STATUS_LABELS[entry.status as MangaStatusValue], ...entry.genres]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          <Score rating={entry.rating} />
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              ) : null}
            </>
          )}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
