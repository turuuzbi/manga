import { previewOnly } from "@/app/demo/guard";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { SectionHeader, YUME_CARD_STYLES } from "@/app/_components/MangaPosterCard";
import { ReadingStatsGrid, READING_STATS_STYLES } from "@/app/_components/ReadingStatsGrid";
import { READING_CALENDAR_STYLES, ReadingCalendar } from "@/app/_components/ReadingCalendar";
import { BADGE_STYLES, BadgeShelf } from "@/app/profile/BadgeShelf";
import { DailyGoal } from "@/app/profile/DailyGoal";
import { DAILY_GOAL_STYLES } from "@/app/profile/daily-goal-styles";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { loadBadges } from "@/lib/badges";

export const dynamic = "force-dynamic";

export default async function Demo() {
  previewOnly();
  const calendar = Array.from({ length: 182 }, (_, index) =>
    index < 14 ? 0 : (index * 7919) % 11 < 5 ? 0 : (index * 104729) % 19,
  );
  const stats = {
    chaptersRead: 412,
    seriesRead: 9,
    chaptersThisMonth: 58,
    favouriteGenre: "Хаан хатан",
    currentStreak: 5,
    bestStreak: 14,
    today: Math.floor((Date.now() + 8 * 3600_000) / 86_400_000),
    calendar,
  };
  const badges = await loadBadges("nobody", stats);

  return (
    <div className="yume-surface yume-profile relative min-h-screen">
      <style>{YUME_CARD_STYLES + READING_STATS_STYLES + READING_CALENDAR_STYLES + BADGE_STYLES + DAILY_GOAL_STYLES}</style>
      <CelestialFrame />
      <MangaTopNav />
      <main className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 md:px-8">
        <SectionHeader eyebrow="Уншлага" title="Миний статистик" />
        <ReadingStatsGrid stats={stats} />
        <DailyGoal week={[4, 0, 3, 6, 1, 5, 2]} today={stats.today} />
        <ReadingCalendar today={stats.today} calendar={stats.calendar} />
        <section className="mt-12">
          <SectionHeader eyebrow="Цуглуулга" title="Миний тэмдэг" />
          <BadgeShelf badges={badges} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
