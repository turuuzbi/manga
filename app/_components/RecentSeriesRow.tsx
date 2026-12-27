"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { SectionHeader } from "@/app/_components/MangaPosterCard";
import {
  readRecentSeries,
  serverRecentSeries,
  subscribeRecentSeries,
} from "@/lib/recent-series";
import { thumb } from "@/lib/thumb";

const STYLES = `
.yrw { display: flex; gap: 14px; overflow-x: auto; padding: 4px 2px 12px; scrollbar-width: none; }
.yrw::-webkit-scrollbar { display: none; }
.yrw a { flex: none; width: 92px; text-decoration: none; color: var(--home-plum); }
.yrw-cover {
  display: block; width: 92px; height: 92px; border-radius: 999px; overflow: hidden;
  background: var(--home-paper-2); border: 3px solid var(--home-paper);
  box-shadow: 0 0 0 2px var(--home-line-strong);
  transition: box-shadow 0.25s;
}
.yrw-cover img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 22%; }
.yrw a:hover .yrw-cover, .yrw a:focus-visible .yrw-cover { box-shadow: 0 0 0 3px var(--home-rose-deep); }
.yrw a:focus-visible { outline: none; }
.yrw-title {
  margin-top: 9px; font-size: 13px; font-weight: 600; line-height: 1.3; text-align: center;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
`;

/**
 * Series this browser opened lately. Leaves out the ones already waiting in
 * "Үргэлжлүүлэн унших", and stays away until there are two.
 */
export function RecentSeriesRow({ hideIds }: { hideIds: string[] }) {
  const recent = useSyncExternalStore(subscribeRecentSeries, readRecentSeries, serverRecentSeries);
  const shown = recent.filter((series) => !hideIds.includes(series.id));
  if (shown.length < 2) return null;

  return (
    <section className="mb-14" aria-label="Саяхан үзсэн">
      <style>{STYLES}</style>
      <SectionHeader eyebrow="Таны түүх" title="Саяхан үзсэн" />
      <div className="yrw">
        {shown.map((series) => {
          const cover = thumb(series.coverUrl, 256);
          return (
            <Link key={series.id} href={`/manga/${series.id}`} prefetch={false}>
              <span className="yrw-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {cover ? <img src={cover} alt="" loading="lazy" /> : null}
              </span>
              <span className="yrw-title">{series.title}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
