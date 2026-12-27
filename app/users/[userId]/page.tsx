import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import prisma from "@/lib/db";
import { getCurrentDbUser } from "@/lib/auth";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { YUME_CARD_STYLES } from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { BADGE_STYLES } from "@/app/profile/BadgeShelf";
import {
  PUBLIC_PROFILE_STYLES,
  PublicProfile,
} from "@/app/users/[userId]/PublicProfile";
import { loadBadges } from "@/lib/badges";
import { formatRelativeTime, getUserDisplayName, getUserInitial } from "@/lib/community";
import { premiumDaysRemaining } from "@/lib/plans";
import { loadReadingStats } from "@/lib/reading-stats";
import { formatDateDots } from "@/lib/relative-time";
import { SITE_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Уншигчийн хуудас — ${SITE_NAME}`,
  robots: { index: false },
};

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      // Soft-deleted chapter comments are gone as far as readers know.
      _count: { select: { comments: { where: { deletedAt: null } } } },
      comments: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { manga: { select: { id: true, mangaName: true } } },
      },
      bookmarks: {
        orderBy: { createdAt: "desc" },
        take: 12,
        include: {
          manga: {
            select: {
              id: true,
              mangaName: true,
              defaultPoster: true,
              homeCoverImage: true,
              coverImage: true,
              status: true,
              titleFont: true,
              genres: { select: { genre: { select: { name: true } } } },
              chapters: {
                orderBy: { chapterNumber: "desc" },
                take: 1,
                select: { chapterNumber: true },
              },
            },
          },
        },
      },
    },
  });

  if (!user) {
    notFound();
  }

  const [viewer, stats] = await Promise.all([
    getCurrentDbUser(),
    loadReadingStats(user.id),
  ]);
  const badges = await loadBadges(user.id, stats);

  return (
    <>
      <style>{YUME_CARD_STYLES}</style>
      <style>{PUBLIC_PROFILE_STYLES + BADGE_STYLES}</style>
      <div className="yume-surface yume-reader relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav
          isAdmin={viewer?.role === "ADMIN"}
          premiumDaysLeft={premiumDaysRemaining(viewer)}
        />
        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/" className="ypr-back">
            <ArrowLeft size={15} />
            Нүүр
          </Link>
          <PublicProfile
            data={{
              name: getUserDisplayName(user),
              initial: getUserInitial(user),
              avatarUrl: user.avatarUrl,
              joinedLabel: formatDateDots(user.createdAt),
              stats,
              commentCount: user._count.comments,
              badges,
              saved: user.bookmarks.map(({ manga }) => ({
                id: manga.id,
                title: manga.mangaName,
                genres: manga.genres.map((entry) => entry.genre.name),
                latestChapter: manga.chapters[0]?.chapterNumber ?? 0,
                coverUrl:
                  manga.defaultPoster ?? manga.homeCoverImage ?? manga.coverImage ?? undefined,
                status: manga.status,
                titleFont: manga.titleFont,
              })),
              comments: user.comments.map((comment) => ({
                id: comment.id,
                body: comment.body,
                isSpoiler: comment.isSpoiler,
                when: formatRelativeTime(comment.createdAt),
                mangaId: comment.manga.id,
                mangaName: comment.manga.mangaName,
              })),
            }}
          />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
