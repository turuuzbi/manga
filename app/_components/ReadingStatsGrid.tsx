import { BookOpen, CalendarDays, Flame, Library, Sparkles, Trophy } from "lucide-react";
import type { ReadingStats } from "@/lib/reading-stats";

export const READING_STATS_STYLES = `
.yrs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
@media (min-width: 768px) { .yrs-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.yrs-card {
  position: relative; overflow: hidden;
  border-radius: 20px; border: 1px solid var(--home-line-strong, rgba(200,162,76,0.7));
  background: color-mix(in srgb, var(--home-paper, #fffaf3) 92%, transparent);
  padding: 16px 16px 14px;
  box-shadow: 0 10px 28px rgba(60, 30, 50, 0.08);
}
.yrs-card.hot { background: linear-gradient(135deg, #e8637e, #b8405c); border-color: transparent; color: #fff; }
.yrs-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; border-radius: 999px;
  color: var(--home-rose-deep, #b8405c);
  background: color-mix(in srgb, var(--home-rose, #e8637e) 14%, transparent);
}
.yrs-card.hot .yrs-icon { color: #fff; background: rgba(255,255,255,0.18); }
.yrs-value {
  margin-top: 10px; font-family: 'Cormorant Garamond', serif;
  font-size: 30px; font-weight: 700; line-height: 1; color: var(--home-plum, #3b2440);
  overflow-wrap: anywhere;
}
.yrs-value.small { font-size: 22px; line-height: 1.15; }
.yrs-card.hot .yrs-value { color: #fff; }
.yrs-label {
  margin-top: 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--home-plum-soft, #7a5a72);
}
.yrs-card.hot .yrs-label { color: rgba(255,255,255,0.85); }
`;

/** Six reading totals. Needs READING_STATS_STYLES on the page. */
export function ReadingStatsGrid({ stats }: { stats: ReadingStats }) {
  const items = [
    {
      key: "streak",
      icon: <Flame size={16} />,
      value: `${stats.currentStreak} өдөр`,
      label: "Дараалан уншсан",
      hot: stats.currentStreak >= 3,
    },
    { key: "chapters", icon: <BookOpen size={16} />, value: String(stats.chaptersRead), label: "Уншсан бүлэг" },
    { key: "series", icon: <Library size={16} />, value: String(stats.seriesRead), label: "Цуврал" },
    { key: "month", icon: <CalendarDays size={16} />, value: String(stats.chaptersThisMonth), label: "Энэ сард" },
    { key: "best", icon: <Trophy size={16} />, value: `${stats.bestStreak} өдөр`, label: "Хамгийн урт цуваа" },
    {
      key: "genre",
      icon: <Sparkles size={16} />,
      value: stats.favouriteGenre ?? "—",
      label: "Дуртай төрөл",
      small: true,
    },
  ];

  return (
    <div className="yrs-grid">
      {items.map((item) => (
        <div key={item.key} className={`yrs-card${item.hot ? " hot" : ""}`}>
          <span className="yrs-icon" aria-hidden="true">
            {item.icon}
          </span>
          <p className={`yrs-value${item.small ? " small" : ""}`}>{item.value}</p>
          <p className="yrs-label">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
