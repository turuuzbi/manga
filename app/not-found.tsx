import Link from "next/link";
import { Compass, Home, Library } from "lucide-react";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { SiteFooter } from "@/app/_components/SiteFooter";
import {
  MangaPosterCard,
  SectionHeader,
  YUME_CARD_STYLES,
  buildGoogleFontsHref,
} from "@/app/_components/MangaPosterCard";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { LOST_STYLES } from "@/app/_components/lost-styles";

export const metadata = { title: "Хуудас олдсонгүй — ЮҮМЭ Орчуулагч" };

/**
 * The site's own 404: the same frame and menu as every other page, a way
 * home, and the five most-read series so a broken link still leads somewhere.
 * The series come from the shared catalogue cache, so this costs no query.
 */
export default async function NotFound() {
  const mangas = await loadHomeMangas().catch(() => []);
  const popular = [...mangas]
    .sort((left, right) => right.viewCount - left.viewCount)
    .slice(0, 5)
    .map((manga) => ({
      id: manga.id,
      title: manga.mangaName,
      genres: manga.genres.map((entry) => entry.genre.name),
      latestChapter: manga.chapters[0]?.chapterNumber ?? 0,
      coverUrl: manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? undefined,
      status: manga.status,
      titleFont: manga.titleFont ?? null,
    }));
  const fontsHref = buildGoogleFontsHref(
    popular.map((manga) => manga.titleFont ?? "").filter(Boolean) as string[],
  );

  return (
    <>
      <style>{YUME_CARD_STYLES}</style>
      <style>{LOST_STYLES}</style>
      {fontsHref ? <link rel="stylesheet" href={fontsHref} /> : null}
      <div className="yume-surface relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav />
        <main
          className="motion-ink-fade relative mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8"
          style={{ zIndex: 1 }}
        >
          <section className="yume-lost">
            <p className="yume-lost-code" aria-hidden="true">404</p>
            <h1 className="yume-lost-title">Энэ хуудас олдсонгүй</h1>
            <p className="yume-lost-text">
              Холбоос хуучирсан эсвэл хуудас нь шилжсэн байж магадгүй. Доорх цувралуудаас
              уншиж эхлээрэй.
            </p>
            <div className="yume-lost-actions">
              <Link href="/" className="yume-lost-btn is-primary">
                <Home size={15} /> Нүүр хуудас
              </Link>
              <Link href="/manga" className="yume-lost-btn">
                <Library size={15} /> Бүх манга
              </Link>
              <Link href="/ranking" className="yume-lost-btn">
                <Compass size={15} /> Шилдэг
              </Link>
            </div>
          </section>

          {popular.length > 0 ? (
            <section className="mt-14">
              <SectionHeader eyebrow="Хамгийн их уншсан" title="Эдгээрийг үзээрэй" />
              <div className="yume-grid">
                {popular.map((manga, index) => (
                  <MangaPosterCard key={manga.id} manga={manga} delayIndex={index} />
                ))}
              </div>
            </section>
          ) : null}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
