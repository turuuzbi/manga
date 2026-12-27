import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { loadHomeMangas } from "@/lib/catalog-cache";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import {
  SectionHeader,
  YUME_CARD_STYLES,
  buildGoogleFontsHref,
} from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { CardDraw, CARD_DRAW_STYLES, type DeckSeries } from "@/app/pick/CardDraw";

// The deck is the same for every reader and the drawing happens in the
// browser, so the page is served from the cache.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Хөзөр татах — ЮҮМЭ Орчуулагч",
  description: "Юу уншихаа мэдэхгүй байвал гурван хөзрөөс нэгийг сонгоорой.",
};

export default async function PickPage() {
  const mangas = await loadHomeMangas();
  const deck: DeckSeries[] = mangas
    .filter((manga) => manga.chapters.length > 0)
    .map((manga) => ({
      id: manga.id,
      title: manga.mangaName,
      titleFont: manga.titleFont ?? null,
      description: manga.description ?? null,
      status: manga.status,
      chapterCount: manga._count.chapters,
      genres: manga.genres.map((entry) => entry.genre.name),
      coverUrl:
        manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? null,
    }));
  const fontsHref = buildGoogleFontsHref(
    deck.map((entry) => entry.titleFont ?? "").filter(Boolean),
  );

  return (
    <>
      {fontsHref ? <link rel="stylesheet" href={fontsHref} /> : null}
      <style>{YUME_CARD_STYLES}</style>
      <style>{CARD_DRAW_STYLES}</style>

      <div className="yume-surface yume-pick relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav />

        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-5xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/" className="ypk-back">
            <ChevronLeft size={14} />
            Нүүр
          </Link>

          <div className="mt-6">
            <SectionHeader eyebrow="Дараагийн цуврал" title="Хөзөр татах" />
          </div>

          <CardDraw deck={deck} />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
