import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import type { ReadingStats } from "@/lib/reading-stats";

export type BadgeKind = "chapters" | "streak" | "finished" | "series" | "voice" | "rating";

export type Badge = {
  id: string;
  kind: BadgeKind;
  name: string;
  /** What earns it. */
  task: string;
  goal: number;
  /** How far along the reader is, never above the goal. */
  progress: number;
  earned: boolean;
};

const BADGES: Omit<Badge, "progress" | "earned">[] = [
  { id: "ch-10", kind: "chapters", name: "Анхны арав", task: "10 бүлэг унших", goal: 10 },
  { id: "ch-100", kind: "chapters", name: "Зуутын эзэн", task: "100 бүлэг унших", goal: 100 },
  { id: "ch-500", kind: "chapters", name: "Нойргүй шөнүүд", task: "500 бүлэг унших", goal: 500 },
  { id: "ch-1000", kind: "chapters", name: "Мянгатын домог", task: "1000 бүлэг унших", goal: 1000 },
  { id: "st-3", kind: "streak", name: "Гал асаалаа", task: "3 өдөр дараалан унших", goal: 3 },
  { id: "st-7", kind: "streak", name: "Унтраагүй долоо хоног", task: "7 өдөр дараалан унших", goal: 7 },
  { id: "st-30", kind: "streak", name: "Сарын турш", task: "30 өдөр дараалан унших", goal: 30 },
  { id: "se-10", kind: "series", name: "Ертөнц цуглуулагч", task: "10 цуврал эхлүүлэх", goal: 10 },
  { id: "fi-1", kind: "finished", name: "Төгсгөлд хүрсэн", task: "Нэг цувралыг бүтнээр нь унших", goal: 1 },
  { id: "fi-5", kind: "finished", name: "Таван төгсгөл", task: "5 цувралыг бүтнээр нь унших", goal: 5 },
  { id: "vo-5", kind: "voice", name: "Яриасаг уншигч", task: "5 сэтгэгдэл бичих", goal: 5 },
  { id: "ra-5", kind: "rating", name: "Шүүмжлэгч", task: "5 цувралд үнэлгээ өгөх", goal: 5 },
];

/**
 * The reader's badges, worked out from what is already stored each time, so
 * nothing has to be granted, kept in step or migrated. Earned ones first, then
 * the ones closest to done.
 */
export async function loadBadges(userId: string, stats: ReadingStats): Promise<Badge[]> {
  const [row] = await prisma.$queryRaw<
    Array<{ comments: number; ratings: number; finished: number }>
  >(Prisma.sql`
    SELECT
      (SELECT COUNT(*)::int FROM "public"."Comment"
        WHERE "userId" = ${userId} AND "deletedAt" IS NULL) AS comments,
      (SELECT COUNT(*)::int FROM "public"."Rating" WHERE "userId" = ${userId}) AS ratings,
      (SELECT COUNT(*)::int FROM (
        SELECT rp."mangaId", COUNT(*) AS opened
        FROM "public"."ReadingProgress" rp
        WHERE rp."userId" = ${userId}
        GROUP BY rp."mangaId"
      ) mine
      WHERE mine.opened >= (
        SELECT COUNT(*) FROM "public"."Chapter" c
        WHERE c."mangaId" = mine."mangaId" AND c."publishedAt" <= now()
      )) AS finished
  `);

  const totals: Record<BadgeKind, number> = {
    chapters: stats.chaptersRead,
    streak: stats.bestStreak,
    series: stats.seriesRead,
    finished: Number(row?.finished ?? 0),
    voice: Number(row?.comments ?? 0),
    rating: Number(row?.ratings ?? 0),
  };

  return BADGES.map((badge) => ({
    ...badge,
    progress: Math.min(totals[badge.kind], badge.goal),
    earned: totals[badge.kind] >= badge.goal,
  })).sort(
    (left, right) =>
      Number(right.earned) - Number(left.earned) ||
      (left.earned ? 0 : right.progress / right.goal - left.progress / left.goal),
  );
}
