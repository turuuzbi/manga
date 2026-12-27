import type { Metadata } from "next";
import { sharedCache } from "@/lib/shared-cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { CATALOG_TAG } from "@/lib/catalog-cache";
import { ensureDbUser } from "@/lib/auth";
import {
  isPremium,
  premiumDaysRemaining,
  resolvePaywalledChapters,
} from "@/lib/plans";
import {
  getFreeReadState,
  getFreeSpendChapterIds,
} from "@/lib/reading-access";
import { ChapterList } from "@/app/manga/[mangaId]/ChapterList";
import { DetailHero } from "@/app/manga/[mangaId]/DetailHero";
import { StickyReadBar } from "@/app/manga/[mangaId]/StickyReadBar";
import { thumb } from "@/lib/thumb";
import { CommentsSection } from "@/app/manga/[mangaId]/CommentsSection";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { ChristmasFrame } from "@/app/_components/ChristmasFrame";
import { SITE_NAME, metaDescription } from "@/lib/site";
import { formatDateDots } from "@/lib/relative-time";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { SimilarSeries } from "@/app/manga/[mangaId]/SimilarSeries";
import { SeriesProgress } from "@/app/manga/[mangaId]/SeriesProgress";
import { SeriesMood } from "@/app/manga/[mangaId]/SeriesMood";
import { RememberSeries } from "@/app/manga/[mangaId]/RememberSeries";
import { SERIES_EXTRA_STYLES } from "@/app/manga/[mangaId]/series-extras";
import { RatingStars } from "@/app/manga/[mangaId]/SeriesEngagement";

export const dynamic = "force-dynamic";

const PREVIEW_STYLES = `

.yume-detail { font-family: var(--font-body), sans-serif; }
.yume-detail * { box-sizing: border-box; }

.yume-detail .yd-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-label), serif;
  font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--home-plum-soft); text-decoration: none;
  transition: color 0.2s, transform 0.2s;
}
.yume-detail .yd-back:hover { color: var(--home-rose-deep); transform: translateX(-2px); }

.yume-detail .yd-eyebrow {
  font-family: var(--font-label), serif;
  font-size: 11px; letter-spacing: 0.32em; text-transform: uppercase;
  color: var(--home-gold);
  display: inline-flex; align-items: center; gap: 8px;
}

.yume-detail .yd-title {
  font-family: var(--font-display), serif;
  font-weight: 700; font-style: italic; line-height: 0.98;
}

/* ── Hero ── */
.yume-detail .yd-hero {
  position: relative;
  border-radius: 26px;
  overflow: hidden;
  border: 1px solid var(--home-line-strong);
  box-shadow: 0 30px 60px -28px var(--home-shadow-strong);
  background: var(--home-paper-2);
}
/* The cover is shown whole beside the title; the same picture, blurred, fills
   the band behind it. */
.yume-detail .yd-hero-img {
  position: absolute; inset: -40px;
  width: calc(100% + 80px); height: calc(100% + 80px);
  object-fit: cover;
  filter: blur(28px) saturate(1.1);
  transform: scale(1.05);
}
.yume-detail .yd-hero-empty {
  position: absolute; inset: 0;
  background:
    radial-gradient(circle at 28% 26%, color-mix(in srgb, var(--home-rose) 38%, transparent), transparent 56%),
    radial-gradient(circle at 76% 70%, color-mix(in srgb, var(--home-gold) 30%, transparent), transparent 58%),
    var(--home-paper-2);
  display: flex; align-items: center; justify-content: center;
  color: var(--home-gold);
}
.yume-detail .yd-hero-overlay { position: absolute; inset: 0; background: var(--home-overlay); }
.yume-detail .yd-hero-body {
  position: relative; z-index: 2;
  display: flex; align-items: flex-end; gap: clamp(24px, 3.5vw, 44px);
  padding: clamp(22px, 3.6vw, 44px);
}
.yume-detail .yd-hero-poster {
  flex: none;
  width: clamp(170px, 18vw, 230px);
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  box-shadow: 0 24px 50px -20px rgba(0, 0, 0, 0.7);
}
.yume-detail .yd-hero-text { min-width: 0; display: flex; flex-direction: column; }
.yume-detail .yd-hero-eyebrow { color: var(--home-gold-soft); }
.yume-detail .yd-hero .yd-title {
  color: #fff;
  font-size: clamp(2.1rem, 4.4vw, 3.6rem);
  text-shadow: 0 8px 30px rgba(0, 0, 0, 0.45);
  max-width: 18ch; margin-top: 14px;
}
.yume-detail .yd-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
.yume-detail .yd-tag {
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase;
  padding: 5px 12px; border-radius: 999px;
  color: var(--home-on-dark-soft);
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.24);
  backdrop-filter: blur(4px);
}
/* Reader total, sitting under the genre tags in the hero. */
.yume-detail .yd-hero-stat {
  margin-top: 16px;
  display: inline-flex; align-items: center; gap: 8px;
  font-size: 13px; color: rgba(255, 245, 248, 0.82);
}
.yume-detail .yd-hero-stat strong {
  font-family: var(--font-display), serif;
  font-size: 20px; font-weight: 700; color: #fff;
  font-variant-numeric: tabular-nums;
}
.yume-detail .yd-hero-actions { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 12px; }

/* ── Buttons ── */
.yume-detail .yd-btn {
  display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--font-label), serif;
  font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase;
  padding: 13px 28px; border-radius: 999px;
  color: #fff; text-decoration: none; cursor: pointer;
  background: linear-gradient(135deg, var(--home-rose) 0%, var(--home-rose-deep) 100%);
  box-shadow: 0 14px 30px -12px var(--home-rose-deep);
  border: 1px solid rgba(255, 255, 255, 0.25);
  transition: transform 0.2s, box-shadow 0.2s;
}
.yume-detail .yd-btn:hover { transform: translateY(-2px); box-shadow: 0 20px 36px -12px var(--home-rose-deep); }
.yume-detail .yd-btn-muted {
  display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--font-label), serif;
  font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase;
  padding: 13px 26px; border-radius: 999px;
  color: var(--home-on-dark-soft);
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.24);
}

/* Secondary "choose poster" action — glass button beside the primary CTA */
.yume-detail .yd-poster-btn {
  display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--font-label), serif;
  font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
  min-height: 46px; padding: 12px 20px; border-radius: 999px;
  color: #fff; cursor: pointer;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(6px);
  transition: transform 0.2s, background 0.2s, border-color 0.2s;
}
.yume-detail .yd-poster-btn:hover {
  transform: translateY(-2px);
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.5);
}
/* Save series — glass button beside the read CTA */
.yume-detail .yd-save-wrap { display: inline-flex; flex-direction: column; gap: 6px; }
.yume-detail .yd-save-btn {
  display: inline-flex; align-items: center; gap: 8px;
  font-family: var(--font-label), serif;
  font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
  min-height: 46px; padding: 12px 20px; border-radius: 999px;
  color: #fff; cursor: pointer;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(6px);
  transition: background 0.2s, border-color 0.2s, transform 0.2s;
}
.yume-detail .yd-save-btn:hover { background: rgba(255, 255, 255, 0.2); transform: translateY(-1px); }
.yume-detail .yd-save-btn.is-saved {
  background: rgba(212, 175, 90, 0.22);
  border-color: var(--home-gold);
  color: #fff6dc;
}
.yume-detail .yd-save-btn:disabled { opacity: 0.7; cursor: progress; }
.yume-detail .yd-save-error { font-size: 12px; color: #ffd0da; }

/* Star rating — sits under the info stats */
.yume-detail .yd-rating {
  margin-top: 20px; padding-top: 18px;
  border-top: 1px solid var(--home-line);
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 20px;
}
.yume-detail .yd-rating-summary {
  display: inline-flex; align-items: baseline; gap: 6px;
  color: var(--home-plum-soft); font-size: 13px;
}
.yume-detail .yd-rating-summary strong {
  font-family: var(--font-display), serif;
  font-size: 26px; font-weight: 700; color: var(--home-plum);
  font-variant-numeric: lining-nums tabular-nums;
}
.yume-detail .yd-rating-icon { color: var(--home-gold); fill: var(--home-gold); align-self: center; }
.yume-detail .yd-rating-mine { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.yume-detail .yd-rating-label {
  font-family: var(--font-label), serif; font-size: 11px;
  letter-spacing: 0.16em; text-transform: uppercase; color: var(--home-plum-soft);
}
.yume-detail .yd-rating-stars { display: inline-flex; gap: 2px; }
.yume-detail .yd-star {
  display: inline-flex; padding: 6px; border-radius: 999px;
  background: none; border: 0; cursor: pointer;
  color: var(--home-plum-soft); opacity: 0.6;
  transition: color 0.15s, opacity 0.15s, transform 0.15s;
}
.yume-detail .yd-star svg { fill: transparent; transition: fill 0.15s; }
.yume-detail .yd-star.is-on { color: var(--home-gold); opacity: 1; }
.yume-detail .yd-star.is-on svg { fill: var(--home-gold); }
.yume-detail .yd-star:hover { transform: scale(1.12); }
.yume-detail .yd-star:focus-visible { outline: 2px solid var(--home-rose); outline-offset: 1px; }
.yume-detail .yd-star:disabled { cursor: progress; }
.yume-detail .yd-rating-note { font-size: 12px; color: var(--home-rose-deep); }
@media (prefers-reduced-motion: reduce) {
  .yume-detail .yd-star, .yume-detail .yd-save-btn { transition: none; }
  .yume-detail .yd-star:hover, .yume-detail .yd-save-btn:hover { transform: none; }
}


/* ── Poster picker sheet ── */
.yume-detail .yd-sheet-overlay {
  position: fixed; inset: 0; z-index: 70;
  display: flex; align-items: flex-end; justify-content: center;
  background: rgba(22, 12, 18, 0.55);
  backdrop-filter: blur(4px);
  animation: yd-fade-in 0.2s ease;
}
.yume-detail .yd-sheet {
  width: 100%; max-width: 560px;
  max-height: 86vh; overflow-y: auto;
  background: var(--home-paper);
  border: 1px solid var(--home-line-strong);
  border-bottom: none;
  border-radius: 26px 26px 0 0;
  box-shadow: 0 -24px 60px -20px rgba(0, 0, 0, 0.5);
  padding: clamp(20px, 4vw, 30px);
  animation: yd-sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.yume-detail .yd-sheet-head {
  display: flex; align-items: flex-start; justify-content: space-between;
  gap: 12px; margin-bottom: 18px;
}
.yume-detail .yd-sheet-sub {
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.24em; text-transform: uppercase;
  color: var(--home-gold);
}
.yume-detail .yd-sheet-title {
  margin-top: 4px;
  font-family: var(--font-display), serif;
  font-weight: 700; font-style: italic; font-size: 27px;
  color: var(--home-plum);
}
.yume-detail .yd-sheet-close {
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  width: 38px; height: 38px; border-radius: 999px;
  color: var(--home-plum-soft); cursor: pointer;
  background: var(--home-paper-2);
  border: 1px solid var(--home-line);
  transition: color 0.2s, border-color 0.2s;
}
.yume-detail .yd-sheet-close:hover { color: var(--home-rose-deep); border-color: var(--home-rose); }
.yume-detail .yd-poster-grid {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;
}
@media (min-width: 480px) {
  .yume-detail .yd-poster-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
.yume-detail .yd-poster-opt {
  position: relative; aspect-ratio: 3 / 4;
  border-radius: 14px; overflow: hidden; padding: 0; cursor: pointer;
  background: var(--home-paper-2);
  border: 1px solid var(--home-line);
  transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
}
.yume-detail .yd-poster-opt img { width: 100%; height: 100%; object-fit: cover; display: block; }
.yume-detail .yd-poster-opt:hover { transform: translateY(-3px); border-color: var(--home-rose); }
.yume-detail .yd-poster-opt:disabled { cursor: default; opacity: 0.7; }
.yume-detail .yd-poster-opt.active {
  border-color: var(--home-rose-deep);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--home-rose) 45%, transparent);
}
.yume-detail .yd-poster-check {
  position: absolute; top: 6px; right: 6px; z-index: 2;
  display: flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 999px; color: #fff;
  background: linear-gradient(135deg, var(--home-rose), var(--home-rose-deep));
  box-shadow: 0 4px 10px -3px rgba(0, 0, 0, 0.4);
}
.yume-detail .yd-sheet-note {
  margin: -6px 0 16px;
  font-size: 12px; line-height: 1.5; color: var(--home-plum-soft);
}
/* Locked (spoiler) poster: blurred, dimmed, not selectable. */
.yume-detail .yd-poster-opt.locked { cursor: not-allowed; }
.yume-detail .yd-poster-opt.locked:hover { transform: none; border-color: var(--home-line); }
.yume-detail .yd-poster-opt.locked img { filter: blur(7px) brightness(0.62); transform: scale(1.08); }
.yume-detail .yd-poster-lock {
  position: absolute; inset: 0; z-index: 2;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  color: #fff; text-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);
}
.yume-detail .yd-poster-lock-label {
  font-family: var(--font-label), serif;
  font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase;
}
@keyframes yd-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes yd-sheet-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
@media (min-width: 640px) {
  .yume-detail .yd-sheet-overlay { align-items: center; padding: 24px; }
  .yume-detail .yd-sheet {
    border-radius: 26px; border-bottom: 1px solid var(--home-line-strong);
    box-shadow: 0 30px 70px -20px rgba(0, 0, 0, 0.5);
    animation: yd-fade-in 0.22s ease;
  }
}
@media (prefers-reduced-motion: reduce) {
  .yume-detail .yd-sheet-overlay, .yume-detail .yd-sheet { animation: none; }
}

/* ── Panels & stats ── */
.yume-detail .yd-panel {
  border-radius: 22px;
  background: var(--home-paper);
  border: 1px solid var(--home-line);
  box-shadow: 0 22px 48px -30px var(--home-shadow-strong);
  padding: clamp(22px, 3vw, 36px);
}
.yume-detail .yd-desc { margin-top: 14px; font-size: 15px; line-height: 1.85; color: var(--home-plum); }
.yume-detail .yd-stats {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px; border-radius: 16px; overflow: hidden;
  background: var(--home-line); border: 1px solid var(--home-line);
}
.yume-detail .yd-stat { background: var(--home-paper); padding: 16px 18px; }
.yume-detail .yd-stat-label {
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase;
  color: var(--home-gold);
}
.yume-detail .yd-stat-value {
  margin-top: 6px;
  font-family: var(--font-display), serif; font-weight: 600;
  font-size: 20px; color: var(--home-plum);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

/* ── Section heading ── */
.yume-detail .yd-section-title {
  font-family: var(--font-display), serif;
  font-weight: 700; font-style: italic;
  font-size: clamp(26px, 3.4vw, 38px); color: var(--home-plum);
}
.yume-detail .yd-count {
  font-family: var(--font-label), serif;
  font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase;
  color: var(--home-plum-soft);
}

/* ── Chapter sort toggle ── */
.yume-detail .yd-sort {
  display: inline-flex; align-items: center; flex-shrink: 0;
  gap: 2px; padding: 3px; border-radius: 999px;
  background: var(--home-paper-2);
  border: 1px solid var(--home-line);
}
.yume-detail .yd-sort-btn {
  display: inline-flex; align-items: center; gap: 5px;
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase;
  padding: 7px 12px; border-radius: 999px;
  color: var(--home-plum-soft); background: none; border: none;
  cursor: pointer; white-space: nowrap;
  transition: color 0.2s, background 0.2s, box-shadow 0.2s;
}
.yume-detail .yd-sort-btn svg { flex-shrink: 0; }
.yume-detail .yd-sort-btn:hover { color: var(--home-rose-deep); }
.yume-detail .yd-sort-btn.active {
  color: #fff;
  background: linear-gradient(135deg, var(--home-rose) 0%, var(--home-rose-deep) 100%);
  box-shadow: 0 8px 18px -10px var(--home-rose-deep);
}
@media (max-width: 420px) {
  .yume-detail .yd-sort-btn { padding: 7px 10px; letter-spacing: 0.08em; }
}

/* ── Chapter cards ── */
.yume-detail .yd-chapter {
  position: relative;
  display: grid; grid-template-columns: 96px 1fr; align-items: stretch;
  border-radius: 16px; overflow: hidden; text-decoration: none;
  background: var(--home-paper); border: 1px solid var(--home-line);
  box-shadow: 0 12px 26px -20px var(--home-shadow-strong);
  transition: transform 0.25s, box-shadow 0.25s, border-color 0.25s;
}
.yume-detail .yd-chapter:hover {
  transform: translateY(-3px);
  box-shadow: 0 22px 40px -22px var(--home-shadow-strong);
  border-color: var(--home-line-strong);
}
.yume-detail .yd-chapter-thumb {
  position: relative; min-height: 104px;
  background: var(--home-paper-2);
  display: flex; align-items: center; justify-content: center; overflow: hidden;
}
.yume-detail .yd-chapter-thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.yume-detail .yd-chapter-thumb .badge { position: relative; z-index: 1; object-fit: contain; }
/* Subscriber-only marker on the newest chapters */
.yume-detail .yd-chapter-lock {
  position: absolute; top: 6px; left: 6px; z-index: 2;
  display: inline-flex; align-items: center; gap: 4px;
  font-family: var(--font-label), serif;
  font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase;
  padding: 4px 8px; border-radius: 999px;
  color: #fff;
  background: rgba(40, 24, 32, 0.74);
  border: 1px solid color-mix(in srgb, var(--home-gold) 62%, transparent);
  backdrop-filter: blur(4px);
}
.yume-detail .yd-chapter-num {
  font-family: var(--font-display), serif; font-style: italic; font-weight: 700;
  font-size: 30px; color: var(--home-gold);
}
.yume-detail .yd-chapter-body { padding: 14px 18px; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
.yume-detail .yd-chapter-title {
  font-family: var(--font-display), serif; font-weight: 600;
  font-size: 19px; line-height: 1.2; color: var(--home-plum);
}
.yume-detail .yd-chapter:hover .yd-chapter-title { color: var(--home-rose-deep); }
.yume-detail .yd-new-pill {
  display: inline-flex; align-items: center;
  margin-left: 10px; padding: 3px 9px; border-radius: 999px;
  vertical-align: 3px;
  font-family: var(--font-label), serif; font-style: normal;
  font-size: 9.5px; letter-spacing: 0.16em; line-height: 1.2;
  color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
  box-shadow: 0 6px 14px -8px var(--home-rose-deep);
}
.yume-detail .yd-chapter-meta {
  margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px 16px;
  font-size: 12.5px; color: var(--home-plum-soft);
}
.yume-detail .yd-chapter-meta span { display: inline-flex; align-items: center; gap: 6px; }
.yume-detail .yd-chapter-go {
  display: none; align-items: center; gap: 8px;
  padding: 0 22px; border-left: 1px solid var(--home-line);
  color: var(--home-rose-deep);
  font-family: var(--font-label), serif; font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase;
  white-space: nowrap;
}
.yume-detail .yd-chapter-go svg { transition: transform 0.2s; }
.yume-detail .yd-chapter:hover .yd-chapter-go svg { transform: translateX(3px); }
@media (min-width: 640px) {
  .yume-detail .yd-chapter { grid-template-columns: 124px 1fr auto; }
  .yume-detail .yd-chapter-go { display: flex; }
}

/* ── Compact list: two columns on wide screens, shorter rows ── */
.yume-detail .yd-chapter-grid { display: grid; gap: 12px; }
@media (min-width: 1024px) {
  .yume-detail .yd-chapter-grid { grid-template-columns: 1fr 1fr; }
  .yume-detail .yd-chapter { grid-template-columns: 96px 1fr auto; }
  .yume-detail .yd-chapter-thumb { min-height: 84px; }
  .yume-detail .yd-chapter-body { padding: 10px 16px; }
  .yume-detail .yd-chapter-title { font-size: 17px; }
  .yume-detail .yd-chapter-meta { margin-top: 5px; }
  .yume-detail .yd-chapter-go { padding: 0 16px; }
}
.yume-detail .yd-chapter-tools {
  display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px;
  margin: -12px 0 20px;
}
.yume-detail .yd-jump { display: inline-flex; align-items: stretch; }
.yume-detail .yd-jump input {
  width: 150px; padding: 8px 14px; font-size: 13px;
  border: 1px solid var(--home-line-strong); border-right: none;
  border-radius: 999px 0 0 999px;
  background: var(--home-paper); color: var(--home-plum);
}
.yume-detail .yd-jump input:focus { outline: 2px solid var(--home-rose); outline-offset: 1px; }
.yume-detail .yd-jump button,
.yume-detail .yd-more {
  font-family: var(--font-label), serif; font-size: 11px; letter-spacing: 0.12em;
  padding: 8px 16px; cursor: pointer; color: #fff; border: none;
  background: linear-gradient(135deg, var(--home-rose) 0%, var(--home-rose-deep) 100%);
}
.yume-detail .yd-jump button { border-radius: 0 999px 999px 0; }
.yume-detail .yd-more { border-radius: 999px; font-size: 13px; padding: 10px 26px; }
.yume-detail .yd-resume {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: 999px; font-size: 13px;
  border: 1px solid var(--home-line-strong); background: var(--home-paper);
  color: var(--home-rose-deep); text-decoration: none;
}
.yume-detail .yd-resume:hover { border-color: var(--home-rose); }
.yume-detail .yd-jump-error { width: 100%; font-size: 12.5px; color: var(--home-rose-deep); }

/* ── Read (visited) state ── */
.yume-detail .yd-chapter.is-read { background: var(--home-paper-2); }
.yume-detail .yd-chapter.is-read .yd-chapter-thumb img { opacity: 0.5; }
.yume-detail .yd-chapter.is-read .yd-chapter-num { color: var(--home-plum-soft); }
.yume-detail .yd-chapter.is-read .yd-chapter-title { color: var(--home-plum-soft); }
.yume-detail .yd-chapter.is-read .yd-chapter-meta { color: var(--home-plum-soft); opacity: 0.85; }
.yume-detail .yd-chapter.is-read:hover .yd-chapter-title { color: var(--home-rose-deep); }

/* ── Missing chapters ──
   Placeholders for numbering gaps (e.g. a series that jumps 8 -> 65). Not a
   link and not hoverable: hatched paper, muted type, no lift on hover, so it
   reads as unavailable next to the real chapter cards. */
.yume-detail .yd-chapter.yd-gap {
  cursor: default;
  border-style: dashed;
  border-color: var(--home-line-strong);
  box-shadow: none;
  background:
    repeating-linear-gradient(
      135deg,
      transparent 0 9px,
      color-mix(in srgb, var(--home-gold) 9%, transparent) 9px 18px
    ),
    var(--home-paper-2);
}
.yume-detail .yd-chapter.yd-gap:hover {
  transform: none;
  box-shadow: none;
  border-color: var(--home-line-strong);
}
.yume-detail .yd-gap-thumb {
  background: color-mix(in srgb, var(--home-gold) 12%, var(--home-paper-2));
  color: var(--home-gold);
  border-right: 1px dashed var(--home-line);
}
.yume-detail .yd-chapter.yd-gap .yd-chapter-title { color: var(--home-plum-soft); }
.yume-detail .yd-chapter.yd-gap .yd-chapter-meta { color: var(--home-plum-soft); }
.yume-detail .yd-gap-go {
  color: var(--home-plum-soft);
  border-left: 1px dashed var(--home-line);
}

/* ── "You left off here" dog-ear on the most recently read chapter ── */
.yume-detail .yd-dogear {
  position: absolute; top: 0; right: 0; z-index: 4;
  width: 0; height: 0;
  border-top: 30px solid var(--home-rose-deep);
  border-left: 30px solid transparent;
  filter: drop-shadow(-1px 1px 1px rgba(0, 0, 0, 0.18));
}

.yume-detail .yd-empty {
  border-radius: 16px; border: 1px dashed var(--home-line-strong);
  background: var(--home-paper-2); padding: 52px 24px; text-align: center;
  color: var(--home-plum);
  font-family: var(--font-display), serif; font-style: italic; font-size: 22px;
}

/* ── Comments ── */
.yume-detail .yd-btn-sm { padding: 10px 20px; font-size: 11px; }
.yume-detail .yd-desc-soft { margin-top: 10px; font-size: 14px; line-height: 1.7; color: var(--home-plum-soft); max-width: 60ch; }
.yume-detail .yd-comment {
  border-radius: 18px; background: var(--home-paper);
  border: 1px solid var(--home-line);
  box-shadow: 0 12px 26px -22px var(--home-shadow-strong);
  padding: 18px 20px;
}
.yume-detail .yd-comment-body {
  margin-top: 13px; font-size: 14.5px; line-height: 1.75;
  color: var(--home-plum); white-space: pre-wrap; word-break: break-word;
}
.yume-detail .yd-comment-head { display: flex; align-items: center; gap: 12px; }
.yume-detail .yd-avatar {
  border-radius: 999px; object-fit: cover;
  border: 1px solid var(--home-line-strong);
  background: linear-gradient(135deg, var(--home-gold-soft), var(--home-rose));
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-label), serif; font-weight: 600; color: #fff;
  text-transform: uppercase; flex-shrink: 0;
}
.yume-detail .yd-name {
  font-family: var(--font-display), serif; font-weight: 600;
  font-size: 17px; color: var(--home-plum); line-height: 1.1;
  transition: color 0.2s;
}
.yume-detail a:hover .yd-name { color: var(--home-rose-deep); }
.yume-detail .yd-sub {
  font-family: var(--font-label), serif;
  font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase;
  color: var(--home-gold); margin-top: 2px;
}
.yume-detail .yd-time {
  margin-left: auto;
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--home-plum-soft); white-space: nowrap;
}
.yume-detail .yd-comment-actions { margin-top: 14px; display: flex; flex-wrap: wrap; align-items: center; gap: 18px; }
.yume-detail .yd-replies {
  margin-top: 16px; padding-left: 16px;
  border-left: 2px solid var(--home-line);
  display: flex; flex-direction: column; gap: 12px;
}
.yume-detail .yd-reply {
  border-radius: 14px; background: var(--home-paper-2);
  border: 1px solid var(--home-line); padding: 14px 16px;
}
.yume-detail .yd-textarea {
  width: 100%; border-radius: 14px;
  border: 1px solid var(--home-line); background: var(--home-paper);
  padding: 12px 15px; font-size: 14px; line-height: 1.65;
  color: var(--home-plum); outline: none; resize: vertical;
  font-family: inherit; transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
}
.yume-detail .yd-textarea::placeholder { color: var(--home-plum-soft); }
.yume-detail .yd-textarea:focus {
  border-color: var(--home-rose);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--home-rose) 16%, transparent);
}
.yume-detail .yd-textbtn {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-label), serif;
  font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--home-plum-soft); background: none; border: none;
  cursor: pointer; padding: 0; text-decoration: none;
  transition: color 0.2s;
}
.yume-detail .yd-textbtn:hover { color: var(--home-rose-deep); }
.yume-detail .yd-danger { color: #b8617a; }
.yume-detail .yd-danger:hover { color: #94405b; }
.yume-detail .yd-note { font-size: 13px; margin-top: 12px; }
.yume-detail .yd-note-ok { color: #3f7d57; }
.yume-detail .yd-note-err { color: #c44d66; }

/* Phones/tablets: full-bleed hero pushed up under the transparent header,
   blending into the content below. The back link is dropped since the header
   logo already returns home. Desktop is unchanged. */
@media (max-width: 900px) {
  .yume-detail main { padding-top: 0; }
  .yume-detail .yd-back { display: none; }
  .yume-detail .yd-hero {
    width: 100vw;
    margin-left: calc(50% - 50vw);
    margin-right: calc(50% - 50vw);
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  /* Cover on top, title and buttons under it; room left for the header that
     floats over the hero. */
  .yume-detail .yd-hero-body {
    flex-direction: column; align-items: flex-start; gap: 18px;
    padding: 92px 20px 28px;
  }
  .yume-detail .yd-hero-poster { width: clamp(120px, 34vw, 170px); border-radius: 12px; }
  .yume-detail .yd-hero .yd-title { margin-top: 10px; }
}
`;

const STATUS_LABELS: Record<string, string> = {
  ONGOING: "Гарч байгаа",
  COMPLETED: "Дууссан",
  CATCHING_UP: "Гүйцэж байна",
  STOPPED: "Зогссон",
  ONESHOT: "Oneshot",
};

type MangaPreviewPageProps = {
  params: Promise<{
    mangaId: string;
  }>;
};

const USER_SELECT = {
  select: {
    id: true,
    username: true,
    email: true,
    avatarUrl: true,
  },
} as const;

// The series' shared data (the same for every visitor) is cached for two
// minutes and dropped at once when an admin edits a series, so most visits
// never wake the database for it. Dates come back from the cache as strings.
const loadSeriesCore = (mangaId: string) =>
  sharedCache(
    async () => {
      const row = await prisma.manga.findUnique({
        where: { id: mangaId },
        include: {
          genres: { include: { genre: { select: { id: true, name: true } } } },
          chapters: {
            orderBy: { chapterNumber: "desc" },
            select: {
              id: true,
              chapterNumber: true,
              title: true,
              coverImage: true,
              badgeImage: true,
              badgeScale: true,
              publishedAt: true,
              _count: { select: { pages: true } },
            },
          },
        },
      });
      if (!row) return null;
      return {
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        chapters: row.chapters.map((chapter) => ({
          ...chapter,
          publishedAt: chapter.publishedAt.toISOString(),
        })),
      };
    },
    ["series-core-v1", mangaId],
    { revalidate: 120, tags: [CATALOG_TAG] },
  )();

export async function generateMetadata({
  params,
}: MangaPreviewPageProps): Promise<Metadata> {
  const { mangaId } = await params;
  const manga = await loadSeriesCore(mangaId);

  if (!manga) {
    return { title: SITE_NAME };
  }

  const title = `${manga.mangaName} — ${SITE_NAME}`;
  const description =
    metaDescription(manga.description) ??
    `${manga.mangaName} мангаг Монгол хэл дээр уншаарай.`;
  const image =
    manga.defaultPoster ?? manga.detailCoverImage ?? manga.coverImage ?? undefined;

  return {
    title,
    description,
    alternates: { canonical: `/manga/${mangaId}` },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "mn_MN",
      title,
      description,
      url: `/manga/${mangaId}`,
      images: image ? [{ url: image, alt: manga.mangaName }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

function formatStatusLabel(status: string) {
  return STATUS_LABELS[status] ?? status.replaceAll("_", " ");
}

export default async function MangaPreviewPage({
  params,
}: MangaPreviewPageProps) {
  const { mangaId } = await params;
  const currentDbUser = await ensureDbUser();

  const [core, comments] = await Promise.all([
    loadSeriesCore(mangaId),
    // Series comments only, and live so a new comment shows at once. Chapter
    // comments live on the chapter's end screen (chapterId set).
    prisma.comment.findMany({
      where: { mangaId, parentId: null, chapterId: null },
      orderBy: { createdAt: "desc" },
      include: {
        user: USER_SELECT,
        replies: {
          orderBy: { createdAt: "asc" },
          include: { user: USER_SELECT },
        },
      },
    }),
  ]);

  if (!core) {
    notFound();
  }

  const manga = {
    ...core,
    chapters: core.chapters.map((chapter) => ({
      ...chapter,
      publishedAt: new Date(chapter.publishedAt),
    })),
    comments,
  };

  const [ratingStats, myRating, myBookmark] = await Promise.all([
    prisma.rating.aggregate({
      where: { mangaId: manga.id },
      _avg: { score: true },
      _count: { _all: true },
    }),
    currentDbUser
      ? prisma.rating.findUnique({
          where: {
            userId_mangaId: { userId: currentDbUser.id, mangaId: manga.id },
          },
          select: { score: true },
        })
      : null,
    currentDbUser
      ? prisma.bookmark.findUnique({
          where: {
            userId_mangaId: { userId: currentDbUser.id, mangaId: manga.id },
          },
          select: { id: true },
        })
      : null,
  ]);

  // Per-user chapter read-state: which chapters are read (muted) and which one
  // was read most recently (dog-ear marker). Empty for logged-out visitors.
  const readingRows = currentDbUser
    ? await prisma.readingProgress.findMany({
        where: { userId: currentDbUser.id, mangaId: manga.id },
        select: { chapterId: true, readAt: true },
      })
    : [];

  const readChapterIds = new Set(readingRows.map((row) => row.chapterId));
  const lastReadChapterId =
    readingRows.length > 0
      ? readingRows.reduce((latest, row) =>
          row.readAt > latest.readAt ? row : latest,
        ).chapterId
      : null;

  const firstReadableChapter = [...manga.chapters].sort(
    (left, right) => left.chapterNumber - right.chapterNumber,
  )[0];
  // The floating read bar carries on from the last chapter read, else starts
  // from the first, like the header's button.
  const readBarChapter =
    manga.chapters.find((chapter) => chapter.id === lastReadChapterId) ??
    firstReadableChapter ??
    null;

  // When a chapter has no custom badge and no thumbnail, fall back to a random
  // page from the middle of the chapter (skipping the first/last ~30% so we
  // avoid intro pages and ending spoilers). The random pick is done in the DB
  // via `random()` so this server render stays pure.
  const fallbackBandConditions = manga.chapters
    .filter(
      (chapter) =>
        !chapter.badgeImage &&
        !chapter.coverImage &&
        chapter._count.pages > 0,
    )
    .map((chapter) => {
      const pageCount = chapter._count.pages;
      const lowerPage = Math.floor(pageCount * 0.3) + 1;
      const upperPage = Math.max(lowerPage, Math.ceil(pageCount * 0.7));

      return Prisma.sql`("chapterId" = ${chapter.id} AND "pageNumber" BETWEEN ${lowerPage} AND ${upperPage})`;
    });

  const fallbackPages =
    fallbackBandConditions.length > 0
      ? await prisma.$queryRaw<Array<{ chapterId: string; imageUrl: string }>>(
          Prisma.sql`
            SELECT DISTINCT ON ("chapterId") "chapterId", "imageUrl"
            FROM "public"."Page"
            WHERE ${Prisma.join(fallbackBandConditions, " OR ")}
            ORDER BY "chapterId", random()
          `,
        )
      : [];

  const fallbackPageByChapter = new Map(
    fallbackPages.map((page) => [page.chapterId, page.imageUrl]),
  );

  // Rolling paywall: the newest N chapters are subscriber-only, where N is this
  // manga's own setting or the site default. `manga.chapters` is already
  // ordered by chapterNumber desc, so the window is its head.
  const viewerIsPremium = isPremium(currentDbUser);
  const paywallWindow = resolvePaywalledChapters(manga.paywalledChapters);
  const paywalledChapterIds = new Set(
    manga.chapters.slice(0, paywallWindow).map((chapter) => chapter.id),
  );

  // Which chapters would cost the reader a free unlock, so the list can ask
  // for confirmation before spending one. Read-only — nothing is consumed
  // until the reader actually opens the chapter.
  const [freeSpendChapterIds, freeReadState] = await Promise.all([
    getFreeSpendChapterIds({
      user: currentDbUser,
      chapterIds: manga.chapters.map((chapter) => chapter.id),
      readChapterIds,
      paywalledChapterIds,
    }),
    currentDbUser ? getFreeReadState(currentDbUser) : null,
  ]);

  // Plain, serializable view-model for the client-sortable chapter list.
  // Must come after fallbackPageByChapter/read-state are computed above.
  // Chapters out in the last three days get a small "ШИНЭ" mark.
  const newSince = Date.now() - 3 * 24 * 60 * 60 * 1000;
  const chapterItems = manga.chapters.map((chapter) => ({
    id: chapter.id,
    chapterNumber: chapter.chapterNumber,
    title: chapter.title,
    badgeImage: chapter.badgeImage,
    badgeScale: chapter.badgeScale,
    coverImage: chapter.coverImage,
    fallbackThumb: fallbackPageByChapter.get(chapter.id) ?? null,
    pageCount: chapter._count.pages,
    publishedLabel: `${formatDateDots(chapter.publishedAt)}-нд оруулав`,
    isRead: readChapterIds.has(chapter.id),
    isLastRead: chapter.id === lastReadChapterId,
    // Premium readers never see the lock; everyone else does, including
    // signed-out visitors.
    isPaywalled: !viewerIsPremium && paywalledChapterIds.has(chapter.id),
    spendsFreeRead: freeSpendChapterIds.has(chapter.id),
    isNew:
      chapter.publishedAt.getTime() >= newSince &&
      chapter.publishedAt.getTime() <= Date.now(),
  }));

  // Admin-chosen default poster wins over the plain cover fields.
  const heroCover =
    manga.defaultPoster ?? manga.detailCoverImage ?? manga.coverImage ?? null;
  const genreTags =
    manga.genres.length > 0
      ? manga.genres.map((entry) => ({ id: entry.genreId, name: entry.genre.name }))
      : [{ id: "fallback", name: "Манга" }];

  // Release gate: each poster option that matches a chapter's cover carries
  // that chapter's number, and stays locked only until that chapter has been
  // published. It is a property of the series, not of the reader — everyone
  // sees the same locked/unlocked set. Options not tied to a chapter (series
  // cover art) are always unlocked.
  const chapterNumberByCover = new Map<string, number>();
  for (const chapter of manga.chapters) {
    if (chapter.coverImage) {
      chapterNumberByCover.set(chapter.coverImage, chapter.chapterNumber);
    }
  }
  const latestPublishedChapter =
    manga.chapters.length > 0
      ? Math.max(...manga.chapters.map((chapter) => chapter.chapterNumber))
      : 0;

  const posterOptionViews = manga.posterOptions.map((url) => {
    const sourceChapter = chapterNumberByCover.get(url) ?? null;
    const locked =
      sourceChapter !== null && latestPublishedChapter < sourceChapter;
    return { url, chapterNumber: sourceChapter, locked };
  });

  // Per-user poster preference. Only offer the picker to logged-in users when
  // the manga actually has more than one curated option to choose from.
  const posterChoice = currentDbUser
    ? await prisma.userPosterChoice.findUnique({
        where: {
          userId_mangaId: { userId: currentDbUser.id, mangaId: manga.id },
        },
        select: { posterUrl: true },
      })
    : null;
  const initialPoster =
    posterChoice && manga.posterOptions.includes(posterChoice.posterUrl)
      ? posterChoice.posterUrl
      : null;
  const canChoosePoster =
    Boolean(currentDbUser) && manga.posterOptions.length > 1;

  const firstNum = firstReadableChapter?.chapterNumber ?? null;
  const lastNum = manga.chapters[0]?.chapterNumber ?? null;
  const rangeLabel =
    firstNum !== null && lastNum !== null
      ? firstNum === lastNum
        ? `Бүлэг ${lastNum}`
        : `Бүлэг ${firstNum}–${lastNum}`
      : "—";

  return (
    <div className="yume-surface yume-detail relative min-h-screen">
      <style>{PREVIEW_STYLES}</style>
      <style>{SERIES_EXTRA_STYLES}</style>
      <RememberSeries id={manga.id} title={manga.mangaName} coverUrl={heroCover} />
      <ChristmasFrame />

      <MangaTopNav
        isAdmin={currentDbUser?.role === "ADMIN"}
        premiumDaysLeft={premiumDaysRemaining(currentDbUser)}
        overlay
      />

      <main className="motion-ink-fade relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <Link href="/" className="motion-ink-up yd-back">
          <ArrowLeft size={15} />
          Нүүр
        </Link>

        {/* Hero */}
        <DetailHero
          mangaId={manga.id}
          mangaName={manga.mangaName}
          statusLabel={formatStatusLabel(manga.status)}
          // Audience figures are admin-only. Passing null rather than 0 keeps
          // the number off the wire entirely for everyone else, instead of
          // shipping it and hiding it in CSS.
          readerCount={
            currentDbUser?.role === "ADMIN" ? manga.readerCount : null
          }
          genreTags={genreTags}
          defaultCover={heroCover}
          posterOptions={posterOptionViews}
          initialPoster={initialPoster}
          firstChapterId={firstReadableChapter?.id ?? null}
          canChoosePoster={canChoosePoster}
          isSaved={Boolean(myBookmark)}
          story={{
            title: manga.mangaName,
            coverUrl: heroCover,
            genres: manga.genres.map((entry) => entry.genre.name),
            statusLabel: formatStatusLabel(manga.status),
            chapterCount: manga.chapters.length,
          }}
        />

        {readBarChapter ? (
          <StickyReadBar
            title={manga.mangaName}
            cover={heroCover ? thumb(heroCover, 128) : null}
            chapterId={readBarChapter.id}
            label={
              readBarChapter.id === lastReadChapterId
                ? `Бүлэг ${readBarChapter.chapterNumber}`
                : "Уншиж эхлэх"
            }
          />
        ) : null}

        {/* About + stats */}
        <section className="motion-ink-up motion-ink-up-delay-2 grid gap-7 lg:grid-cols-[1.4fr_1fr]">
          <div className="yd-panel">
            <p className="yd-eyebrow">Тойм</p>
            <p className="yd-desc">
              {manga.description ?? "Бүлгүүдээс сонгоод уншиж эхэлээрэй."}
            </p>
          </div>

          <div className="yd-panel">
            <p className="yd-eyebrow">Мэдээлэл</p>
            <div className="yd-stats mt-5">
              <div className="yd-stat">
                <p className="yd-stat-label">Бүлгийн тоо</p>
                <p className="yd-stat-value">{manga.chapters.length}</p>
              </div>
              <div className="yd-stat">
                <p className="yd-stat-label">Бүлгийн хүрээ</p>
                <p className="yd-stat-value">{rangeLabel}</p>
              </div>
              <div className="yd-stat">
                <p className="yd-stat-label">Зохиолч</p>
                <p className="yd-stat-value">{manga.author ?? "Тодорхойгүй"}</p>
              </div>
              <div className="yd-stat">
                <p className="yd-stat-label">Зураач</p>
                <p className="yd-stat-value">{manga.artist ?? "Тодорхойгүй"}</p>
              </div>
            </div>
            <RatingStars
              mangaId={manga.id}
              initialAverage={ratingStats._avg.score ?? 0}
              initialCount={ratingStats._count._all}
              initialScore={myRating?.score ?? null}
            />
          </div>
        </section>

        {/* Chapters */}
        <section className="motion-ink-up motion-ink-up-delay-3 yd-panel">
          <SeriesProgress chapters={chapterItems} />
          <ChapterList
            items={chapterItems}
            freeRemaining={freeReadState?.remaining ?? 0}
          />
        </section>

        <SeriesMood
          mangaId={manga.id}
          freeSpendChapterIds={freeSpendChapterIds}
          freeRemaining={freeReadState?.remaining ?? 0}
        />

        <CommentsSection
          mangaId={manga.id}
          currentUserId={currentDbUser?.id}
          comments={manga.comments}
        />

        <SimilarSeries
          mangaId={manga.id}
          genreIds={manga.genres.map((entry) => entry.genreId)}
        />
      </main>
      <SiteFooter shareTitle={manga.mangaName} />
    </div>
  );
}
