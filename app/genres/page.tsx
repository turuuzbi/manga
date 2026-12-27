import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { SectionHeader, YUME_CARD_STYLES } from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { SITE_NAME } from "@/lib/site";
import { thumb } from "@/lib/thumb";

export const revalidate = 300;

export const metadata: Metadata = {
  title: `Төрлүүд — ${SITE_NAME}`,
  description: "Романс, өөр ертөнц, инээдмийн болон бусад төрлөөр цувралаа сонгоорой.",
  alternates: { canonical: "/genres" },
};

/** Deep enough for white words, far enough apart to tell neighbours by. */
const FIELDS = ["#8f1d2e", "#1f3f73", "#4a1c3d", "#1c5444", "#9a4a12", "#3c3a7a", "#7a2352", "#26595e"];

const STYLES = `
.yume-genres { font-family: var(--font-body), sans-serif; }
.yge-back { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; color: var(--home-plum-soft); text-decoration: none; }
.yge-back:hover { color: var(--home-rose-deep); }
.yge-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
@media (min-width: 720px) { .yge-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; } }
@media (min-width: 1080px) { .yge-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.yge {
  position: relative; display: block; overflow: hidden; height: 148px; padding: 15px 16px;
  border-radius: 16px; color: #fff7ee; text-decoration: none;
}
@media (min-width: 720px) { .yge { height: 176px; padding: 18px 20px; } }
.yge.is-wide { grid-column: span 2; }
.yge strong { position: relative; z-index: 2; display: block; max-width: 72%; font-size: clamp(17px, 2vw, 22px); font-weight: 800; line-height: 1.12; overflow-wrap: anywhere; }
.yge.is-wide strong { font-size: clamp(24px, 3.2vw, 34px); max-width: 50%; }
.yge em { position: relative; z-index: 2; display: block; margin-top: 5px; font-style: normal; font-size: 13.5px; opacity: 0.85; }
.yge-covers { position: absolute; inset: 0; }
.yge-covers img {
  position: absolute; right: -10px; bottom: -26px; width: 84px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 9px;
  box-shadow: 0 8px 22px -6px rgba(0, 0, 0, 0.6);
  transform: rotate(16deg); transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
@media (min-width: 720px) { .yge-covers img { width: 104px; } }
.yge.is-wide .yge-covers img { width: 112px; bottom: -14px; }
.yge.is-wide .yge-covers img:nth-child(1) { right: 150px; transform: rotate(-7deg); }
.yge.is-wide .yge-covers img:nth-child(2) { right: 72px; transform: rotate(4deg); }
.yge.is-wide .yge-covers img:nth-child(3) { right: -8px; }
@media (max-width: 719px) {
  .yge.is-wide .yge-covers img { width: 98px; }
  .yge.is-wide .yge-covers img:nth-child(1) { display: none; }
  .yge.is-wide .yge-covers img:nth-child(2) { right: 78px; transform: rotate(-5deg); }
}
@media (min-width: 720px) {
  .yge.is-wide .yge-covers img { width: 134px; }
  .yge.is-wide .yge-covers img:nth-child(1) { right: 196px; }
  .yge.is-wide .yge-covers img:nth-child(2) { right: 96px; }
}
.yge:hover .yge-covers img { transform: rotate(10deg) translateY(-10px); }
.yge.is-wide:hover .yge-covers img:nth-child(1) { transform: rotate(-11deg) translateY(-8px); }
.yge.is-wide:hover .yge-covers img:nth-child(2) { transform: rotate(2deg) translateY(-12px); }
.yge:focus-visible { outline: 3px solid var(--home-gold); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .yge-covers img { transition: none; } }
`;

export default async function GenresPage() {
  const mangas = await loadHomeMangas();
  const genres = new Map<string, Array<{ views: number; cover: string | null }>>();

  for (const manga of mangas) {
    const cover = manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? null;
    for (const { genre } of manga.genres) {
      const list = genres.get(genre.name) ?? [];
      list.push({ views: manga.viewCount, cover });
      genres.set(genre.name, list);
    }
  }

  // A cover is used once where possible, so twenty tiles do not all show the
  // same three favourites.
  const used = new Set<string>();
  const tiles = [...genres.entries()]
    .sort(([leftName, left], [rightName, right]) => right.length - left.length || leftName.localeCompare(rightName, "mn"))
    .map(([name, series], index) => {
      const wanted = index < 2 ? 3 : 1;
      const covers = series
        .sort((left, right) => right.views - left.views)
        .flatMap(({ cover }) => (cover ? [cover] : []));
      const picked = [
        ...covers.filter((cover) => !used.has(cover)),
        ...covers.filter((cover) => used.has(cover)),
      ].slice(0, wanted);
      picked.forEach((cover) => used.add(cover));
      return { name, count: series.length, covers: picked, isWide: index < 2 && picked.length === 3 };
    });

  return (
    <>
      <style>{YUME_CARD_STYLES}</style>
      <style>{STYLES}</style>
      <div className="yume-surface yume-genres relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav />
        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-7xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/manga" className="yge-back">
            <ArrowLeft size={15} />
            Сан
          </Link>
          <div className="mt-6">
            <SectionHeader eyebrow="Бүх цуглуулга" title="Төрлүүд" />
          </div>
          <div className="yge-grid">
            {tiles.map((tile, index) => (
              <Link
                key={tile.name}
                href={`/manga?genre=${encodeURIComponent(tile.name)}`}
                prefetch={false}
                className={`yge${tile.isWide ? " is-wide" : ""}`}
                style={{ backgroundColor: FIELDS[index % FIELDS.length] }}
              >
                <strong>{tile.name}</strong>
                <em>{tile.count} цуврал</em>
                <span className="yge-covers" aria-hidden="true">
                  {tile.covers.map((cover) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={cover} src={thumb(cover, 256)} alt="" loading="lazy" />
                  ))}
                </span>
              </Link>
            ))}
          </div>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
