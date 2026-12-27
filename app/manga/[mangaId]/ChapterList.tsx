"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronRight,
  Clock3,
  Grid3x3,
  List,
  Lock,
  Wrench,
} from "lucide-react";
import {
  FreeReadConfirm,
  isModifiedClick,
} from "@/app/_components/FreeReadConfirm";
import { thumb } from "@/lib/thumb";

export type ChapterListItem = {
  id: string;
  chapterNumber: number;
  title: string | null;
  badgeImage: string | null;
  badgeScale: number | null;
  coverImage: string | null;
  fallbackThumb: string | null;
  pageCount: number;
  publishedLabel: string;
  isRead: boolean;
  isLastRead: boolean;
  /** One of the newest chapters — subscriber-only, never free. */
  isPaywalled: boolean;
  /** Opening this would spend one of today's free unlocks. */
  spendsFreeRead: boolean;
  /** Published in the last three days. */
  isNew?: boolean;
};

type SortOrder = "asc" | "desc";
type Filter = "all" | "unread" | "open";
type Shape = "rows" | "numbers";

const shapeStorageKey = "yume-chapter-shape";

/** Rows shown before "Цааш үзэх"; each press shows this many more. */
const PAGE_SIZE = 30;

/** A run of chapter numbers that has no row of its own. */
type ChapterGap = { from: number; to: number };

type ChapterRow =
  | { kind: "chapter"; key: string; sortKey: number; chapter: ChapterListItem }
  | { kind: "gap"; key: string; sortKey: number; gap: ChapterGap };

/**
 * A series whose numbering jumps — 8 straight to 65, say — is missing those
 * chapters rather than never having had them, so the list shows them as locked
 * "being fixed" placeholders instead of silently skipping from 8 to 65.
 *
 * Guards worth knowing about:
 * - Only whole numbers are filled in. A half-chapter like 10.5 counts as
 *   present when it exists, but is never invented.
 * - Only the range between the first and last published chapter is considered,
 *   so a series that has simply not reached chapter 100 yet reports no gap.
 * - One stray chapter number (a typo'd 9999) would otherwise generate
 *   thousands of rows, so an implausible span reports nothing at all.
 */
const MAX_GAP_SPAN = 2000;

function findChapterGaps(items: ChapterListItem[]): ChapterGap[] {
  const present = new Set(items.map((item) => item.chapterNumber));
  const whole = [...present].filter((value) => Number.isInteger(value));

  if (whole.length < 2) {
    return [];
  }

  const min = Math.min(...whole);
  const max = Math.max(...whole);

  if (max - min > MAX_GAP_SPAN) {
    return [];
  }

  const gaps: ChapterGap[] = [];
  let runStart: number | null = null;

  for (let number = min + 1; number < max; number += 1) {
    if (!present.has(number)) {
      runStart ??= number;
    } else if (runStart !== null) {
      gaps.push({ from: runStart, to: number - 1 });
      runStart = null;
    }
  }

  if (runStart !== null) {
    gaps.push({ from: runStart, to: max - 1 });
  }

  return gaps;
}

function formatChapterLabel(chapterNumber: number, title: string | null) {
  return title ? `Бүлэг ${chapterNumber} • ${title}` : `Бүлэг ${chapterNumber}`;
}

function formatGapLabel({ from, to }: ChapterGap) {
  return from === to ? `Бүлэг ${from}` : `Бүлэг ${from}–${to}`;
}

export function ChapterList({
  items,
  freeRemaining = 0,
}: {
  items: ChapterListItem[];
  /** Free unlocks left today; 0 for premium and signed-out readers. */
  freeRemaining?: number;
}) {
  // Readers start at the beginning, so the list opens ascending from chapter 1.
  // "Сүүлээс" (newest first) stays one tap away.
  const [order, setOrder] = useState<SortOrder>("asc");
  const [confirming, setConfirming] = useState<ChapterListItem | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [jumpValue, setJumpValue] = useState("");
  const [jumpError, setJumpError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [shape, setShape] = useState<Shape>("rows");
  const router = useRouter();

  useEffect(() => {
    try {
      if (window.localStorage.getItem(shapeStorageKey) === "numbers") setShape("numbers");
    } catch {
      // Starts as rows.
    }
  }, []);

  function changeShape(next: Shape) {
    setShape(next);
    try {
      window.localStorage.setItem(shapeStorageKey, next);
    } catch {
      // Not remembered for next time.
    }
  }

  // Each filter shows only where it would leave something out.
  const readCount = items.filter((item) => item.isRead).length;
  const lockedCount = items.filter((item) => item.isPaywalled).length;
  const filters: Array<{ value: Filter; label: string }> = [
    { value: "all", label: "Бүгд" },
    ...(readCount > 0 && readCount < items.length
      ? [{ value: "unread" as const, label: `Уншаагүй (${items.length - readCount})` }]
      : []),
    ...(lockedCount > 0 && lockedCount < items.length
      ? [{ value: "open" as const, label: `Үнэгүй (${items.length - lockedCount})` }]
      : []),
  ];

  const lastRead = items.find((item) => item.isLastRead) ?? null;

  const gaps = findChapterGaps(items);
  const missingCount = gaps.reduce(
    (total, gap) => total + (gap.to - gap.from + 1),
    0,
  );

  // A gap contains no real chapters by definition, so keying it on `from` seats
  // it correctly whichever way the list is sorted.
  const rows: ChapterRow[] = [
    ...items
      .filter((item) =>
        filter === "unread" ? !item.isRead : filter === "open" ? !item.isPaywalled : true,
      )
      .map((chapter) => ({
      kind: "chapter" as const,
      key: chapter.id,
      sortKey: chapter.chapterNumber,
      chapter,
    })),
    // Missing chapters are news about the whole run, not about a filtered part.
    ...(filter === "all" ? gaps : []).map((gap) => ({
      kind: "gap" as const,
      key: `gap-${gap.from}`,
      sortKey: gap.from,
      gap,
    })),
  ].sort((left, right) =>
    order === "desc"
      ? right.sortKey - left.sortKey
      : left.sortKey - right.sortKey,
  );

  const shownRows = rows.slice(0, visible);
  const hiddenCount = rows.length - shownRows.length;

  // Opens a chapter the way a tap on its row would, including the free-read
  // confirmation, so the jump box never spends a free read silently.
  function openChapter(chapter: ChapterListItem) {
    if (chapter.spendsFreeRead && freeRemaining > 0) {
      setConfirming(chapter);
      return;
    }

    router.push(`/reader/${chapter.id}`);
  }

  function handleJump(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = Number(jumpValue.trim().replace(",", "."));

    if (!jumpValue.trim() || !Number.isFinite(target)) {
      setJumpError("Бүлгийн дугаар оруулна уу");
      return;
    }

    const chapter = items.find((item) => item.chapterNumber === target);

    if (!chapter) {
      const inGap = gaps.some((gap) => target >= gap.from && target <= gap.to);
      setJumpError(
        inGap ? `Бүлэг ${target} засварт байна` : `Бүлэг ${target} олдсонгүй`,
      );
      return;
    }

    setJumpError(null);
    openChapter(chapter);
  }

  // Only intercept when the tap would actually cost the reader something; with
  // no free reads left the reader page shows the paywall as before.
  function handleChapterClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    chapter: ChapterListItem,
  ) {
    if (
      !chapter.spendsFreeRead ||
      freeRemaining <= 0 ||
      isModifiedClick(event)
    ) {
      return;
    }

    event.preventDefault();
    setConfirming(chapter);
  }

  return (
    <>
      <div className="mb-7 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="yd-section-title">Бүлгүүд</h2>
          <p className="yd-count">
            {items.length} нийт бүлэг
            {missingCount > 0 ? ` · ${missingCount} засварт` : ""}
          </p>
        </div>

        {items.length > 0 ? (
          <div className="yd-sort" role="group" aria-label="Бүлгийн эрэмбэ">
            <button
              type="button"
              onClick={() => {
                setOrder("asc");
                setVisible(PAGE_SIZE);
              }}
              aria-pressed={order === "asc"}
              className={`yd-sort-btn${order === "asc" ? " active" : ""}`}
            >
              <ArrowUp size={13} />
              Эхнээс
            </button>
            <button
              type="button"
              onClick={() => {
                setOrder("desc");
                setVisible(PAGE_SIZE);
              }}
              aria-pressed={order === "desc"}
              className={`yd-sort-btn${order === "desc" ? " active" : ""}`}
            >
              <ArrowDown size={13} />
              Сүүлээс
            </button>
          </div>
        ) : null}
      </div>

      {items.length > PAGE_SIZE || lastRead ? (
        <div className="yd-chapter-tools">
          {items.length > PAGE_SIZE ? (
            <form className="yd-jump" onSubmit={handleJump}>
              <label htmlFor="yd-jump-input" className="sr-only">
                Бүлэг рүү очих
              </label>
              <input
                id="yd-jump-input"
                type="text"
                inputMode="decimal"
                placeholder="Бүлгийн дугаар"
                value={jumpValue}
                onChange={(event) => {
                  setJumpValue(event.target.value);
                  setJumpError(null);
                }}
              />
              <button type="submit">Очих</button>
            </form>
          ) : null}
          {lastRead ? (
            <Link
              href={`/reader/${lastRead.id}`}
              prefetch={false}
              onClick={(event) => handleChapterClick(event, lastRead)}
              className="yd-resume"
            >
              <BookOpen size={14} />
              Үргэлжлүүлэх · Бүлэг {lastRead.chapterNumber}
            </Link>
          ) : null}
          {jumpError ? (
            <p className="yd-jump-error" role="status">
              {jumpError}
            </p>
          ) : null}
        </div>
      ) : null}

      {items.length > 1 ? (
        <div className="yd-chapter-filters">
          {filters.length > 1
            ? filters.map((entry) => (
                <button
                  key={entry.value}
                  type="button"
                  className="yd-filter"
                  aria-pressed={filter === entry.value}
                  onClick={() => {
                    setFilter(entry.value);
                    setVisible(PAGE_SIZE);
                  }}
                >
                  {entry.label}
                </button>
              ))
            : null}
          <div className="yd-shapes" role="group" aria-label="Жагсаалтын хэлбэр">
            <button
              type="button"
              aria-pressed={shape === "rows"}
              aria-label="Зурагтай жагсаалт"
              title="Зурагтай жагсаалт"
              onClick={() => changeShape("rows")}
            >
              <List size={18} />
            </button>
            <button
              type="button"
              aria-pressed={shape === "numbers"}
              aria-label="Зөвхөн дугаар"
              title="Зөвхөн дугаар"
              onClick={() => changeShape("numbers")}
            >
              <Grid3x3 size={18} />
            </button>
          </div>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="yd-empty">Одоогоор бүлэг алга</div>
      ) : shape === "numbers" ? (
        <>
          <div className="yd-nums">
            {rows.map((row) =>
              row.kind === "gap" ? (
                <span
                  key={row.key}
                  className="yd-num is-gap"
                  title={`${formatGapLabel(row.gap)}: засварт байна`}
                  style={row.gap.to > row.gap.from ? { gridColumn: "span 2" } : undefined}
                >
                  {row.gap.from === row.gap.to ? row.gap.from : `${row.gap.from}–${row.gap.to}`}
                </span>
              ) : (
                <Link
                  key={row.key}
                  href={`/reader/${row.chapter.id}`}
                  prefetch={false}
                  onClick={(event) => handleChapterClick(event, row.chapter)}
                  className={`yd-num${row.chapter.isRead ? " is-read" : ""}${row.chapter.isLastRead ? " is-last" : ""}`}
                  aria-label={`${formatChapterLabel(row.chapter.chapterNumber, row.chapter.title)}${row.chapter.isRead ? ", уншсан" : ""}${row.chapter.isPaywalled ? ", багцтай" : ""}`}
                  title={row.chapter.title ?? undefined}
                >
                  {row.chapter.isNew ? <span className="yd-num-new" /> : null}
                  {row.chapter.chapterNumber}
                  {row.chapter.isPaywalled ? <Lock size={11} /> : null}
                </Link>
              ),
            )}
          </div>
          <div className="yd-legend">
            {readCount > 0 ? (
              <span>
                <i style={{ background: "color-mix(in srgb, var(--home-rose) 28%, var(--home-paper))" }} />
                Уншсан
              </span>
            ) : null}
            {lastRead ? (
              <span>
                <i style={{ border: "2px solid var(--home-rose-deep)" }} />
                Сүүлд уншсан
              </span>
            ) : null}
            {lockedCount > 0 ? (
              <span>
                <Lock size={13} style={{ color: "var(--home-gold)" }} />
                Багцтай
              </span>
            ) : null}
          </div>
        </>
      ) : (
        <div className="yd-chapter-grid">
          {shownRows.map((row, index) => {
            const delay = { animationDelay: `${Math.min(index, 8) * 55}ms` };

            if (row.kind === "gap") {
              const { gap } = row;
              const count = gap.to - gap.from + 1;

              return (
                <div
                  key={row.key}
                  className="motion-ink-up yd-chapter yd-gap"
                  style={delay}
                  aria-disabled="true"
                >
                  <div className="yd-chapter-thumb yd-gap-thumb">
                    <Wrench size={24} />
                  </div>

                  <div className="yd-chapter-body">
                    <p className="yd-chapter-title">{formatGapLabel(gap)}</p>
                    <div className="yd-chapter-meta">
                      <span>
                        <Wrench size={14} />
                        Засварт байна
                      </span>
                      {count > 1 ? <span>{count} бүлэг</span> : null}
                    </div>
                  </div>

                  <div className="yd-chapter-go yd-gap-go">Түр хаалттай</div>
                </div>
              );
            }

            const chapter = row.chapter;

            return (
            <Link
              key={row.key}
              href={`/reader/${chapter.id}`}
              // Not prefetched: a long chapter list would run the reader on
              // the server for every row in view.
              prefetch={false}
              onClick={(event) => handleChapterClick(event, chapter)}
              className={`group motion-ink-up yd-chapter${chapter.isRead ? " is-read" : ""}`}
              style={delay}
            >
              {chapter.isLastRead ? (
                <span
                  className="yd-dogear"
                  role="img"
                  aria-label="Энд уншиж зогссон"
                  title="Энд уншиж зогссон"
                />
              ) : null}
              <div className="yd-chapter-thumb">
                {chapter.isPaywalled ? (
                  <span className="yd-chapter-lock" title="Зөвхөн багцтай уншина">
                    <Lock size={10} />
                    Багц
                  </span>
                ) : null}
                {chapter.badgeImage ? (
                  <img
                    src={chapter.badgeImage}
                    alt={`Бүлэг ${chapter.chapterNumber} тэмдэг`}
                    className="badge"
                    style={{
                      width: `${chapter.badgeScale ?? 85}%`,
                      height: `${chapter.badgeScale ?? 85}%`,
                    }}
                  />
                ) : chapter.coverImage ? (
                  <img
                    src={thumb(chapter.coverImage, 256)}
                    loading="lazy"
                    alt={`Бүлэг ${chapter.chapterNumber}`}
                  />
                ) : chapter.fallbackThumb ? (
                  <img
                    src={thumb(chapter.fallbackThumb, 256)}
                    loading="lazy"
                    alt={`Бүлэг ${chapter.chapterNumber}`}
                  />
                ) : (
                  <span className="yd-chapter-num">{chapter.chapterNumber}</span>
                )}
              </div>

              <div className="yd-chapter-body">
                <p className="yd-chapter-title">
                  {formatChapterLabel(chapter.chapterNumber, chapter.title)}
                  {chapter.isNew ? <span className="yd-new-pill">Шинэ</span> : null}
                </p>
                <div className="yd-chapter-meta">
                  <span>
                    <BookOpen size={14} />
                    {chapter.pageCount} хуудас
                  </span>
                  <span>
                    <Clock3 size={14} />
                    {chapter.publishedLabel}
                  </span>
                </div>
              </div>

              <div className="yd-chapter-go">
                Унших
                <ChevronRight size={16} />
              </div>
            </Link>
            );
          })}
        </div>
      )}

      {hiddenCount > 0 && shape === "rows" ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            className="yd-more"
            onClick={() => setVisible((count) => count + PAGE_SIZE)}
          >
            Цааш үзэх ({hiddenCount})
          </button>
        </div>
      ) : null}

      <FreeReadConfirm
        chapterNumber={confirming?.chapterNumber ?? null}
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
    </>
  );
}
