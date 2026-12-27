"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { BookOpen, Clock3, Lock } from "lucide-react";
import {
  FreeReadConfirm,
  isModifiedClick,
} from "@/app/_components/FreeReadConfirm";
import {
  STATUS_LABELS,
  formatFontFamily,
} from "@/app/_components/MangaPosterCard";
import type { ChapterFeedCard, ViewerFeedFlags } from "@/lib/chapter-feed";
import { thumb } from "@/lib/thumb";

/** Ulaanbaatar calendar day of a moment, as YYYY-MM-DD. */
function ubDayKey(ms: number) {
  return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function dayHeading(key: string, now: number | null) {
  if (now !== null) {
    if (key === ubDayKey(now)) return "Өнөөдөр";
    if (key === ubDayKey(now - 86_400_000)) return "Өчигдөр";
  }
  const [, month, day] = key.split("-").map(Number);
  return `${month}-р сарын ${day}`;
}

/** Chapters out in the last three days get a small "ШИНЭ" mark. */
const NEW_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

const STATUS_MODIFIER: Record<ChapterFeedCard["status"], string> = {
  ONGOING: "",
  COMPLETED: " is-completed",
  CATCHING_UP: " is-catching-up",
  STOPPED: " is-stopped",
  ONESHOT: " is-oneshot",
};

/** Extra rules on top of YUME_CARD_STYLES for chapter cards. */
export const CHAPTER_CARD_STYLES = `
.yume-new {
  position: absolute; top: 8px; left: 8px; z-index: 3;
  font-family: var(--font-label), serif;
  font-size: 9px; letter-spacing: 0.14em; line-height: 1.2;
  padding: 3px 8px; border-radius: 999px;
  color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
  box-shadow: 0 6px 14px -8px rgba(0, 0, 0, 0.6);
  pointer-events: none;
}
.yume-new + .yume-status { max-width: calc(100% - 52px); }
.yume-feed-grid .yume-new + .yume-status { max-width: calc(100% - 40px); }
.yume-feed-grid .yume-new { top: 5px; left: 5px; font-size: 7.5px; padding: 2px 6px; letter-spacing: 0.08em; }
.yume-card-time {
  display: inline-flex; align-items: center; gap: 5px;
  margin-top: 5px;
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.12em;
  color: var(--home-plum-soft);
}
.yume-batch {
  margin-left: 2px; padding: 1px 7px; border-radius: 999px;
  font-family: var(--font-body), sans-serif; font-size: 10px; font-weight: 700;
  letter-spacing: 0; color: var(--home-rose-deep);
  background: color-mix(in srgb, var(--home-rose) 16%, transparent);
  white-space: nowrap;
}
.yume-day-head {
  display: flex; align-items: center; gap: 12px;
  margin: 30px 0 14px;
  font-family: var(--font-display), serif; font-style: italic; font-weight: 700;
  font-size: 22px; color: var(--home-plum);
}
.yume-day-head:first-child { margin-top: 4px; }
.yume-day-head::after {
  content: ""; flex: 1; height: 1px;
  background: linear-gradient(90deg, var(--home-line-strong), transparent);
}
.yume-day-count {
  font-family: var(--font-label), serif; font-style: normal; font-weight: 400;
  font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--home-plum-soft);
}
.yume-chip .yume-chip-lock { display: inline-block; margin: -2px 4px 0 0; vertical-align: middle; }

/* /updates: denser than the library grid — 3 across on phones, up to 6 on
   desktop — so each chapter is a thumbnail rather than a full poster. The
   card text shrinks with it: genre and time stay on one line, the title on at
   most two, and nothing can push past the card's edge. */
.yume-feed-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 10px;
}
@media (min-width: 640px) { .yume-feed-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px 14px; } }
@media (min-width: 900px) { .yume-feed-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
@media (min-width: 1180px) { .yume-feed-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 22px 16px; } }
.yume-feed-grid .yume-card { min-width: 0; }
.yume-feed-grid .yume-poster,
.yume-feed-grid .yume-poster::after { border-radius: 12px; }
.yume-feed-grid .yume-card:hover .yume-poster { transform: translateY(-4px); }
.yume-feed-grid .yume-status {
  font-size: 7.5px; letter-spacing: 0.05em;
  padding: 3px 6px 3px 7px;
  border-radius: 0 12px 0 10px;
  max-width: calc(100% - 10px);
}
.yume-feed-grid .yume-chip {
  left: 5px; bottom: 5px;
  font-size: 9px; letter-spacing: 0.04em;
  padding: 2px 7px;
}
.yume-feed-grid .yume-card-genre {
  margin-top: 7px;
  font-size: 8px; letter-spacing: 0.12em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.yume-feed-grid .yume-card-title {
  margin-top: 2px;
  font-size: 13.5px; line-height: 1.14;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}
.yume-feed-grid .yume-card-time {
  display: flex; max-width: 100%;
  margin-top: 4px;
  font-size: 9px; letter-spacing: 0.03em;
}
.yume-feed-grid .yume-card-time svg { flex-shrink: 0; width: 10px; height: 10px; }
.yume-feed-grid .yume-card-time time {
  min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
@media (min-width: 640px) {
  .yume-feed-grid .yume-status { font-size: 8.5px; padding: 4px 8px 4px 9px; }
  .yume-feed-grid .yume-chip { font-size: 9.5px; padding: 3px 8px; }
  .yume-feed-grid .yume-card-genre { font-size: 8.5px; }
  .yume-feed-grid .yume-card-title { font-size: 15px; }
  .yume-feed-grid .yume-card-time { font-size: 9.5px; }
}
@media (min-width: 1180px) {
  .yume-feed-grid .yume-card-title { font-size: 16px; }
}
`;

function ChapterCard({
  card,
  onOpen,
  now,
}: {
  card: ChapterFeedCard;
  onOpen: (event: React.MouseEvent<HTMLAnchorElement>, card: ChapterFeedCard) => void;
  /** Client clock, set after mount so the cached page and hydration agree. */
  now: number | null;
}) {
  const published = Date.parse(card.publishedAt);
  const isNew =
    now !== null &&
    Number.isFinite(published) &&
    published <= now &&
    now - published < NEW_WINDOW_MS;

  return (
    <Link
      href={`/reader/${card.chapterId}`}
      // Not prefetched: every card on screen would otherwise run the reader
      // page on the server before anyone taps it.
      prefetch={false}
      onClick={(event) => onOpen(event, card)}
      className="yume-card"
      aria-label={
        card.groupedCount
          ? `${card.mangaTitle} — ${card.groupedCount} шинэ бүлэг, Бүлэг ${card.chapterNumber}`
          : `${card.mangaTitle} — Бүлэг ${card.chapterNumber}`
      }
    >
      <div className="yume-poster">
        {isNew ? <span className="yume-new">Шинэ</span> : null}
        <span className={`yume-status${STATUS_MODIFIER[card.status]}`}>
          {STATUS_LABELS[card.status]}
        </span>
        {card.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb(card.imageUrl, 384)}
            alt=""
            loading="lazy"
            style={card.imagePosition === "top" ? { objectPosition: "top" } : undefined}
          />
        ) : (
          <div className="yume-poster-empty">
            <BookOpen size={30} />
          </div>
        )}
        <span className="yume-chip">
          {card.isPaywalled ? (
            <Lock size={10} className="yume-chip-lock" aria-label="Зөвхөн багцтай" />
          ) : null}
          {card.groupedCount && card.groupedFrom !== undefined
            ? `Бүлэг ${card.groupedFrom}–${card.chapterNumber}`
            : `Бүлэг ${card.chapterNumber}`}
        </span>
      </div>
      <p className="yume-card-genre">{card.genre}</p>
      <h4
        className="yume-card-title"
        style={
          card.titleFont ? { fontFamily: formatFontFamily(card.titleFont) } : undefined
        }
      >
        {card.mangaTitle}
      </h4>
      <p className="yume-card-time">
        <Clock3 size={11} />
        <time dateTime={card.publishedAt}>{card.timeLabel}</time>
        {card.groupedCount ? (
          <span className="yume-batch">{card.groupedCount} бүлэг</span>
        ) : null}
      </p>
    </Link>
  );
}

/**
 * Chapter cards as a horizontal rail (homepage) or a grid (/updates). A tap
 * on a card that would spend a daily free read asks first, the same guard the
 * detail page's chapter list uses; the reader enforces the actual rules.
 */
export function ChapterFeedCards({
  cards: baseCards,
  freeRemaining: baseFreeRemaining,
  layout,
  viewerFlags = "server",
  groupByDay = false,
}: {
  cards: ChapterFeedCard[];
  freeRemaining: number;
  layout: "rail" | "grid";
  /** Grid only: split the cards under a heading per day (Ulaanbaatar time). */
  groupByDay?: boolean;
  /**
   * "server": the page already worked out the reader's locks and free-read
   * costs. "client": the page is cached and the same for everyone, so the
   * cards ask for this reader's half themselves (signed-in readers only).
   */
  viewerFlags?: "server" | "client";
}) {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const [confirming, setConfirming] = useState<ChapterFeedCard | null>(null);
  const [flags, setFlags] = useState<{
    key: string;
    value: ViewerFeedFlags;
  } | null>(null);
  const idsKey = baseCards.map((card) => card.chapterId).join(",");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // Read the clock only after mount: these cards are often on cached pages.
    setNow(Date.now());
  }, []);

  useEffect(() => {
    if (viewerFlags !== "client" || !isSignedIn || !idsKey) {
      return;
    }

    let cancelled = false;
    fetch("/api/reading/feed-flags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapterIds: idsKey.split(",") }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((value: ViewerFeedFlags | null) => {
        if (!cancelled && value) {
          setFlags({ key: idsKey, value });
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [viewerFlags, isSignedIn, idsKey]);

  // Until (or unless) the reader's flags arrive, cards behave as for a free
  // reader who has not used a read today: locks shown, no confirm. The reader
  // page still enforces every rule on open.
  const clientFlags = flags?.key === idsKey ? flags.value : null;
  const spend = new Set(clientFlags?.spendIds ?? []);
  const cards =
    viewerFlags === "client"
      ? baseCards.map((card) => ({
          ...card,
          isPaywalled: clientFlags?.premium ? false : card.isPaywalled,
          spendsFreeRead: spend.has(card.chapterId),
        }))
      : baseCards;
  const freeRemaining =
    viewerFlags === "client" ? (clientFlags?.freeRemaining ?? 0) : baseFreeRemaining;

  function onOpen(event: React.MouseEvent<HTMLAnchorElement>, card: ChapterFeedCard) {
    if (!card.spendsFreeRead || isModifiedClick(event)) {
      return;
    }

    event.preventDefault();
    setConfirming(card);
  }

  return (
    <>
      {layout === "grid" && groupByDay ? (
        groupCardsByDay(cards).map((group) => (
          <section key={group.key} aria-label={dayHeading(group.key, now)}>
            <h3 className="yume-day-head">
              {dayHeading(group.key, now)}
              <span className="yume-day-count">{group.cards.length} бүлэг</span>
            </h3>
            <div className="yume-feed-grid">
              {group.cards.map((card) => (
                <ChapterCard key={card.chapterId} card={card} onOpen={onOpen} now={now} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className={layout === "rail" ? "yume-rail" : "yume-feed-grid"}>
          {cards.map((card) => (
            <ChapterCard key={card.chapterId} card={card} onOpen={onOpen} now={now} />
          ))}
        </div>
      )}

      <FreeReadConfirm
        chapterNumber={confirming?.chapterNumber ?? null}
        remaining={freeRemaining}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const target = confirming;
          setConfirming(null);
          if (target) {
            router.push(`/reader/${target.chapterId}`);
          }
        }}
      />
    </>
  );
}

function groupCardsByDay(cards: ChapterFeedCard[]) {
  const groups: { key: string; cards: ChapterFeedCard[] }[] = [];
  for (const card of cards) {
    const published = Date.parse(card.publishedAt);
    const key = Number.isFinite(published) ? ubDayKey(published) : "unknown";
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.cards.push(card);
    } else {
      groups.push({ key, cards: [card] });
    }
  }
  return groups;
}
