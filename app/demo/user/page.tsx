import { previewOnly } from "@/app/demo/guard";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { YUME_CARD_STYLES } from "@/app/_components/MangaPosterCard";
import { BADGE_STYLES } from "@/app/profile/BadgeShelf";
import { PUBLIC_PROFILE_STYLES, PublicProfile } from "@/app/users/[userId]/PublicProfile";
import { loadBadges } from "@/lib/badges";
import { loadHomeMangas } from "@/lib/catalog-cache";

export const dynamic = "force-dynamic";

export default async function Demo() {
  previewOnly();
  const catalog = await loadHomeMangas();
  const stats = {
    chaptersRead: 412, seriesRead: 9, chaptersThisMonth: 58, favouriteGenre: "Хаан хатан",
    currentStreak: 5, bestStreak: 14, today: 20814, calendar: [],
  };
  const badges = await loadBadges("nobody", stats);
  const ranked = [...catalog].sort((a, b) => b.viewCount - a.viewCount).slice(0, 7);
  return (
    <div className="yume-surface yume-reader relative min-h-screen">
      <style>{YUME_CARD_STYLES + PUBLIC_PROFILE_STYLES + BADGE_STYLES}</style>
      <CelestialFrame />
      <MangaTopNav />
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-8 md:px-8">
        <PublicProfile
          data={{
            name: "Жишээ уншигч", initial: "Ж", avatarUrl: null, joinedLabel: "2026.07.12", stats, commentCount: 23, badges,
            saved: ranked.map((manga) => ({
              id: manga.id, title: manga.mangaName, genres: manga.genres.map((entry) => entry.genre.name),
              latestChapter: manga.chapters[0]?.chapterNumber ?? 0,
              coverUrl: manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? undefined,
              status: manga.status, titleFont: manga.titleFont ?? null,
            })),
            comments: [
              { id: "1", body: "Энэ бүлэг үнэхээр гоё байлаа. Дараагийнх нь хэзээ гарах бол?", isSpoiler: false, when: "2 өдрийн өмнө", mangaId: ranked[0].id, mangaName: ranked[0].mangaName },
              { id: "2", body: "x", isSpoiler: true, when: "5 өдрийн өмнө", mangaId: ranked[1].id, mangaName: ranked[1].mangaName },
              { id: "3", body: "Зураг нь мундаг юм аа", isSpoiler: false, when: "12 өдрийн өмнө", mangaId: ranked[2].id, mangaName: ranked[2].mangaName },
            ],
          }}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
