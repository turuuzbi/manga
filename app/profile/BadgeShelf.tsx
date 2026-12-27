import {
  BookOpen,
  Flame,
  Flag,
  Library,
  MessageCircle,
  Star,
  type LucideIcon,
} from "lucide-react";
import type { Badge, BadgeKind } from "@/lib/badges";

const ICONS: Record<BadgeKind, LucideIcon> = {
  chapters: BookOpen,
  streak: Flame,
  finished: Flag,
  series: Library,
  voice: MessageCircle,
  rating: Star,
};

/** Seal colour per kind: enamel under the gold rim. */
const ENAMEL: Record<BadgeKind, string> = {
  chapters: "#8f1d2e",
  streak: "#b4511c",
  finished: "#1f5a46",
  series: "#1f2a63",
  voice: "#6b2a58",
  rating: "#8a6414",
};

export const BADGE_STYLES = `
.ybg-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 26px 14px; }
@media (min-width: 640px) { .ybg-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (min-width: 1024px) { .ybg-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
.ybg { display: flex; flex-direction: column; align-items: center; text-align: center; }
.ybg-seal { width: 92px; height: 92px; }
.ybg-name { margin-top: 10px; font-size: 14.5px; font-weight: 700; line-height: 1.25; color: var(--home-plum); }
.ybg-task { margin-top: 3px; font-size: 12.5px; line-height: 1.4; color: var(--home-plum-soft); }
.ybg.is-locked .ybg-name { color: var(--home-plum-soft); font-weight: 600; }
.ybg-meter { width: 84px; height: 5px; margin-top: 9px; border-radius: 5px; overflow: hidden; background: color-mix(in srgb, var(--home-plum-soft) 24%, transparent); }
.ybg-meter span { display: block; height: 100%; background: var(--home-gold); }
.ybg-left { margin-top: 5px; font-size: 12px; font-variant-numeric: tabular-nums; color: var(--home-plum-soft); }
`;

/** A scalloped seal: enamel and gold once earned, a bare outline until then. */
function Seal({ kind, earned }: { kind: BadgeKind; earned: boolean }) {
  const Icon = ICONS[kind];
  const points = Array.from({ length: 48 }, (_, index) => {
    const angle = (index / 48) * Math.PI * 2;
    const radius = index % 2 === 0 ? 48 : 44;
    return `${(50 + Math.sin(angle) * radius).toFixed(2)},${(50 - Math.cos(angle) * radius).toFixed(2)}`;
  }).join(" ");

  return (
    <svg className="ybg-seal" viewBox="0 0 100 100" aria-hidden="true">
      <polygon
        points={points}
        fill={earned ? "#e3bd72" : "none"}
        stroke={earned ? "#a8762a" : "var(--home-line-strong)"}
        strokeWidth="1"
        strokeDasharray={earned ? undefined : "3 3"}
      />
      <circle
        cx="50"
        cy="50"
        r="36"
        fill={earned ? ENAMEL[kind] : "none"}
        stroke={earned ? "#fff3d6" : "var(--home-line)"}
        strokeWidth="1.5"
      />
      <Icon
        x={34}
        y={34}
        width={32}
        height={32}
        strokeWidth={1.8}
        color={earned ? "#fff3d6" : "var(--home-plum-soft)"}
        opacity={earned ? 1 : 0.6}
      />
    </svg>
  );
}

export function BadgeShelf({ badges }: { badges: Badge[] }) {
  return (
    <ul className="ybg-grid" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {badges.map((badge) => (
        <li key={badge.id} className={`ybg${badge.earned ? "" : " is-locked"}`}>
          <Seal kind={badge.kind} earned={badge.earned} />
          <p className="ybg-name">{badge.name}</p>
          <p className="ybg-task">{badge.task}</p>
          {badge.earned ? null : (
            <>
              <span className="ybg-meter" aria-hidden="true">
                <span style={{ width: `${(badge.progress / badge.goal) * 100}%` }} />
              </span>
              <span className="ybg-left">
                {badge.progress} / {badge.goal}
              </span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
