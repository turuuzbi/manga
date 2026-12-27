"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, BellRing, ChevronRight, Crown } from "lucide-react";
import { toggleBookmarkAction } from "@/app/manga/[mangaId]/actions";
import { thumb } from "@/lib/thumb";

export type NextChapterCard = {
  id: string;
  number: number;
  title: string | null;
  coverUrl: string | null;
  isLocked: boolean;
  spendsFreeRead: boolean;
};

/** Sent only when there is no next chapter. */
export type SeriesEnd = {
  /** Fully translated: nothing more is coming. */
  isComplete: boolean;
  isSaved: boolean;
  suggestions: { id: string; title: string; coverUrl: string | null }[];
};

/**
 * The way on from a finished chapter: a wide picture of the next one, or, at
 * the newest chapter, a switch for new-chapter notices and three series to
 * read next.
 */
export function ChapterEndNav({
  mangaId,
  chapterNumber,
  next,
  seriesEnd,
  onOpenNext,
}: {
  mangaId: string;
  chapterNumber: number;
  next: NextChapterCard | null;
  seriesEnd: SeriesEnd | null;
  onOpenNext: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  if (next) {
    const cover = thumb(next.coverUrl, 640);

    return (
      <section className="mx-auto mb-10 max-w-lg text-left" aria-label="Дараагийн бүлэг">
        <p className="mb-3 text-center text-sm text-zinc-400">
          Та {chapterNumber}-р бүлгийг дуусгалаа
        </p>
        <Link
          href={`/reader/${next.id}`}
          prefetch={false}
          onClick={onOpenNext}
          className="group relative flex min-h-[148px] items-end overflow-hidden rounded-[20px] bg-[#3a1530] p-5 text-white outline-none ring-1 ring-[#e3bd72]/50 transition hover:ring-2 hover:ring-[#e3bd72] focus-visible:ring-4 focus-visible:ring-[#e3bd72]"
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cover}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-[50%_28%] transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
            />
          ) : null}
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,rgba(20,8,16,0.92)_0%,rgba(20,8,16,0.72)_48%,rgba(20,8,16,0.1)_100%)]"
          />
          <span className="relative flex w-full items-end justify-between gap-4">
            <span className="min-w-0">
              <span className="block text-[13px] text-[#f0d9a0]">Дараагийн бүлэг</span>
              <span className="mt-0.5 block text-[28px] font-bold leading-tight">
                Бүлэг {next.number}
              </span>
              {next.title ? (
                <span className="mt-1 block truncate text-sm text-white/80">{next.title}</span>
              ) : null}
              {next.isLocked ? (
                <span className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[#f0d9a0]">
                  <Crown size={13} /> Багцтай уншигчдад нээлттэй
                </span>
              ) : null}
            </span>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#e3bd72] text-[#21160a]">
              <ChevronRight size={24} />
            </span>
          </span>
        </Link>
      </section>
    );
  }

  if (!seriesEnd) return null;

  return (
    <section className="mx-auto mb-10 max-w-lg" aria-label="Сүүлийн бүлэг">
      <p className="text-[22px] font-bold leading-snug text-white">
        {seriesEnd.isComplete
          ? "Ингээд цуврал дууслаа"
          : "Гарсан сүүлийн бүлэг энэ байлаа"}
      </p>
      {seriesEnd.isComplete ? null : (
        <NoticeSwitch mangaId={mangaId} initialSaved={seriesEnd.isSaved} />
      )}

      {seriesEnd.suggestions.length > 0 ? (
        <>
          <p className="mt-8 text-sm text-zinc-400">Дараа нь эднээс уншаад үзээрэй</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {seriesEnd.suggestions.map((series) => {
              const cover = thumb(series.coverUrl, 256);
              return (
                <Link
                  key={series.id}
                  href={`/manga/${series.id}`}
                  prefetch={false}
                  className="group block text-left"
                >
                  <span className="block aspect-[3/4] overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10 transition group-hover:ring-[#e3bd72]">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug text-zinc-200">
                    {series.title}
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      ) : null}
    </section>
  );
}

function NoticeSwitch({ mangaId, initialSaved }: { mangaId: string; initialSaved: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const previous = saved;
    setSaved(!previous);
    setFailed(false);
    startTransition(async () => {
      try {
        const result = await toggleBookmarkAction(mangaId);
        setSaved(result.ok ? result.saved : previous);
        setFailed(!result.ok);
      } catch {
        setSaved(previous);
        setFailed(true);
      }
    });
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={saved}
        className={`inline-flex items-center gap-2.5 rounded-full px-5 py-3 text-sm font-bold transition disabled:cursor-progress ${
          saved
            ? "bg-white/10 text-[#f0d9a0] ring-1 ring-[#e3bd72]/60"
            : "bg-[#e3bd72] text-[#21160a] hover:bg-[#efcf8f]"
        }`}
      >
        {saved ? <BellRing size={17} /> : <Bell size={17} />}
        {saved ? "Шинэ бүлэг гарахад мэдэгдэнэ" : "Шинэ бүлэг гарахад мэдэгдэл авах"}
      </button>
      {failed ? (
        <p className="mt-2 text-sm text-[#f3a0a6]" role="status">
          Хадгалж чадсангүй. Дахин оролдоно уу.
        </p>
      ) : null}
    </div>
  );
}
