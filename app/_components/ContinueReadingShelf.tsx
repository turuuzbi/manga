"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, Crown, Play } from "lucide-react";
import {
  FreeReadConfirm,
  isModifiedClick,
} from "@/app/_components/FreeReadConfirm";
import {
  SectionHeader,
  formatFontFamily,
} from "@/app/_components/MangaPosterCard";
import type { ContinueReadingItem } from "@/lib/continue-reading";
import { thumb } from "@/lib/thumb";

const CONTINUE_STYLES = `
.yume-rail > .ycn-card { width: min(316px, 82vw); }
.ycn-card {
  position: relative; overflow: hidden;
  display: grid; grid-template-columns: 104px minmax(0, 1fr);
  min-height: 146px;
  border-radius: 18px; border: 1px solid var(--home-line);
  background: var(--home-paper); color: var(--home-plum);
  text-decoration: none;
  transition: border-color 0.2s, transform 0.2s;
}
.ycn-card:hover { border-color: var(--home-rose); transform: translateY(-3px); }
.ycn-card:focus-visible { outline: 2px solid var(--home-rose-deep); outline-offset: 2px; }
.ycn-cover { position: relative; overflow: hidden; background: var(--home-paper-2); }
.ycn-cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.ycn-cover-empty {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: var(--home-gold);
}
.ycn-body {
  display: flex; flex-direction: column; min-width: 0;
  padding: 13px 14px 17px 15px;
}
.ycn-title {
  font-family: var(--font-display), serif; font-weight: 700;
  font-size: 18.5px; line-height: 1.14;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ycn-count { margin-top: 5px; font-size: 12px; color: var(--home-plum-soft); font-variant-numeric: tabular-nums; }
.ycn-go {
  align-self: flex-start; margin-top: auto;
  display: inline-flex; align-items: center; gap: 7px;
  padding: 8px 14px 8px 11px; border-radius: 999px;
  font-size: 13px; font-weight: 700; color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #cf4a68), var(--fill-b, #a83350));
}
.ycn-go.is-locked {
  color: var(--home-plum); background: var(--home-paper-2);
  box-shadow: inset 0 0 0 1px var(--home-line-strong);
}
.ycn-go.is-done { padding-inline: 0; color: var(--home-plum-soft); background: none; font-weight: 600; }
/* How far along: the card's own bottom edge fills up. */
.ycn-track {
  position: absolute; left: 0; right: 0; bottom: 0; height: 5px;
  background: color-mix(in srgb, var(--home-plum-soft) 20%, transparent);
}
.ycn-track span { display: block; height: 100%; background: linear-gradient(90deg, #d9a54a, #cf4a68); }
@media (prefers-reduced-motion: reduce) {
  .ycn-card, .ycn-card:hover { transition: none; transform: none; }
}
`;

/**
 * "Үргэлжлүүлэн унших": each card says how far the reader is and opens the
 * chapter that comes next, instead of only pointing at the series. A chapter
 * that would spend a free read asks first, as everywhere else.
 */
export function ContinueReadingShelf({
  items,
  freeRemaining,
  className,
}: {
  items: ContinueReadingItem[];
  freeRemaining: number;
  className?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<ContinueReadingItem["next"]>(null);

  return (
    <section className={`mb-14 ${className ?? ""}`}>
      <style>{CONTINUE_STYLES}</style>
      <SectionHeader
        eyebrow="Таны түүх"
        title="Үргэлжлүүлэн унших"
        viewAllHref="/library"
      />
      <div className="yume-rail">
        {items.map((item) => {
          const { next } = item;
          const percent =
            item.totalCount > 0
              ? Math.min(100, Math.round((item.readCount / item.totalCount) * 100))
              : 0;

          return (
            <Link
              key={item.id}
              href={next ? `/reader/${next.id}` : `/manga/${item.id}`}
              prefetch={false}
              className="ycn-card"
              onClick={(event) => {
                if (!next?.spendsFreeRead || freeRemaining <= 0 || isModifiedClick(event)) {
                  return;
                }
                event.preventDefault();
                setConfirming(next);
              }}
              aria-label={
                next
                  ? `${item.title} — Бүлэг ${next.number} унших`
                  : `${item.title} — гарсан бүх бүлгийг уншсан`
              }
            >
              <span className="ycn-cover">
                {item.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb(item.coverUrl, 256)} alt="" loading="lazy" />
                ) : (
                  <span className="ycn-cover-empty">
                    <BookOpen size={26} />
                  </span>
                )}
              </span>
              <span className="ycn-body">
                <span
                  className="ycn-title"
                  style={
                    item.titleFont
                      ? { fontFamily: formatFontFamily(item.titleFont) }
                      : undefined
                  }
                >
                  {item.title}
                </span>
                <span className="ycn-count">
                  {item.readCount} / {item.totalCount} бүлэг уншсан
                </span>
                {next ? (
                  <span className={`ycn-go${next.locked ? " is-locked" : ""}`}>
                    {next.locked ? <Crown size={13} /> : <Play size={12} fill="currentColor" />}
                    Бүлэг {next.number}
                    {next.locked ? ", багцтай" : ""}
                  </span>
                ) : (
                  <span className="ycn-go is-done">
                    <Check size={14} />
                    Шинэ бүлэг хүлээж байна
                  </span>
                )}
              </span>
              <span className="ycn-track" aria-hidden="true">
                <span style={{ width: `${percent}%` }} />
              </span>
            </Link>
          );
        })}
      </div>

      <FreeReadConfirm
        chapterNumber={confirming?.number ?? null}
        remaining={freeRemaining}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const target = confirming;
          setConfirming(null);
          if (target) {
            router.push(`/reader/${target.id}`);
          }
        }}
      />
    </section>
  );
}
