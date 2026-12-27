"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Crown,
  Home,
  List,
  Play,
  RotateCw,
  X,
} from "lucide-react";
import { markChapterRead } from "@/app/reader/actions";
import { YumeComment } from "@/app/reader/YumeComment";
import { ChapterReactions } from "@/app/reader/ChapterReactions";
import type { ReactionSummary } from "@/lib/reaction-kinds";
import { ContentWarningModal } from "@/app/reader/ContentWarningModal";
import type { ContentWarningValue } from "@/lib/content-warning";
import { ChapterCommentsCard } from "@/app/_components/comments/ChapterCommentsCard";
import type { CommentPreview } from "@/lib/comment-rules";
import {
  FreeReadConfirm,
  isModifiedClick,
} from "@/app/_components/FreeReadConfirm";
import { FREE_CHAPTERS_PER_DAY } from "@/lib/plans";
import { AutoScroll } from "@/app/reader/AutoScroll";
import { RestReminder } from "@/app/reader/RestReminder";
import { ShortcutHelp } from "@/app/reader/ShortcutHelp";
import { readFrames, serverFrames, subscribeFrames, toggleFrame } from "@/lib/saved-frames";
import { ChapterDrawer, type ReaderChapterEntry } from "@/app/reader/ChapterDrawer";
import {
  ChapterEndNav,
  type NextChapterCard,
  type SeriesEnd,
} from "@/app/reader/ChapterEndNav";
import {
  clearPosition,
  loadPosition,
  savePosition,
  type ReadingPosition,
} from "@/app/reader/reading-position";
import {
  READER_BACKGROUNDS,
  READER_GAPS,
  READER_WIDTHS,
  ReaderDimmer,
  ReaderSettingsButton,
  ReaderWarmth,
  toggleFullscreen,
  useReaderPrefs,
  type ReaderMode,
} from "@/app/reader/ReaderSettings";

type ReaderExperienceProps = {
  manga: {
    id: string;
    name: string;
  };
  chapter: {
    id: string;
    number: number;
    title: string | null;
    /** Yume's end-of-chapter note; null/empty renders nothing. */
    yumeComment?: string | null;
    /** The account that wrote the note (its avatar and name). */
    yumeCommentAuthor?: { name: string; avatarUrl: string | null } | null;
    /** 18+ / violence notice to accept before the pages load; null = none. */
    contentWarning?: ContentWarningValue | null;
  };
  /** The chapter's comment count and newest two, for the end screen. */
  comments: CommentPreview;
  /** Emoji counts at the chapter's end, and this reader's own pick. */
  reactions: ReactionSummary;
  isPremium?: boolean;
  /** Free chapter unlocks left for the user today (null when premium). */
  freeRemaining?: number | null;
  pages: Array<ReaderPage>;
  previousChapter: ReaderNeighbourChapter | null;
  nextChapter: NextChapterCard | null;
  /** Every chapter, in reading order, for the chapter list. */
  chapters: ReaderChapterEntry[];
  /** Set only when there is no next chapter. */
  seriesEnd: SeriesEnd | null;
};

type ReaderNeighbourChapter = {
  id: string;
  number: number;
  /** Opening it would spend one of today's free unlocks. */
  spendsFreeRead: boolean;
};

type ReaderPage = {
  id: string;
  pageNumber: number;
  imageUrl: string;
  /** Pixel size stored at import; null for a few older rows. */
  width?: number | null;
  height?: number | null;
};

const readerModeStorageKey = "manga-reader-mode";
const readerModeChangeEvent = "manga-reader-mode-change";

// The reader's saved scroll/tap choice. Read through useSyncExternalStore so
// the server render and the browser's hydrating render agree (both "scroll")
// and React switches to the saved mode right after. Reading localStorage in
// useState's initializer made the browser's first render differ from the
// server HTML for every tap-mode reader — React error #418 on each chapter,
// with the page briefly unresponsive while React re-rendered it.
let sessionReaderMode: ReaderMode | null = null;

function subscribeReaderMode(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(readerModeChangeEvent, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(readerModeChangeEvent, onChange);
  };
}

function readSavedReaderMode(): ReaderMode {
  if (sessionReaderMode) {
    return sessionReaderMode;
  }

  try {
    return window.localStorage.getItem(readerModeStorageKey) === "paged"
      ? "paged"
      : "scroll";
  } catch {
    return "scroll";
  }
}

function saveReaderMode(mode: ReaderMode) {
  // Kept in memory too, so switching still works when storage is blocked
  // (private browsing); it just will not survive a reload there.
  sessionReaderMode = mode;

  try {
    window.localStorage.setItem(readerModeStorageKey, mode);
  } catch {
    // Storage unavailable: the in-memory choice above still applies.
  }

  window.dispatchEvent(new Event(readerModeChangeEvent));
}
const mobileChromeHideDelayMs = 2600;

function formatChapterLabel(number: number, title: string | null) {
  return title ? `Бүлэг ${number} • ${title}` : `Бүлэг ${number}`;
}

const barButton =
  "flex h-14 w-14 shrink-0 items-center justify-center text-zinc-100 transition hover:bg-white/[0.08] focus-visible:bg-white/[0.12] focus-visible:outline-none";

/** Bottom bar: the page slider and keep button, then previous, the chapter list, hands-free scrolling, next. */
function ReaderBottomBar({
  previousChapter,
  currentChapterNumber,
  pageLabel,
  pageIndex,
  pageCount,
  isPageSaved,
  onSeek,
  onSavePage,
  nextChapter,
  onChapterLinkClick,
  onOpenList,
  onAutoScroll,
}: {
  previousChapter: ReaderNeighbourChapter | null;
  currentChapterNumber: number;
  pageLabel: string;
  /** Zero-based; the end screen counts as the last page. */
  pageIndex: number;
  pageCount: number;
  isPageSaved: boolean;
  onSeek: (index: number) => void;
  onSavePage: () => void;
  nextChapter: ReaderNeighbourChapter | null;
  onChapterLinkClick: (
    event: React.MouseEvent<HTMLAnchorElement>,
    chapter: ReaderNeighbourChapter,
  ) => void;
  onOpenList: () => void;
  /** Null in the tap view, where there is nothing to scroll. */
  onAutoScroll: (() => void) | null;
}) {
  return (
    <div className="pointer-events-auto mx-auto w-full max-w-md overflow-hidden rounded-[20px] border border-[#8b6b2d]/60 bg-[#0c0c0e]/92 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur">
      <div className="flex items-center gap-1 border-b border-white/10 pl-4 pr-1">
        <input
          type="range"
          min={1}
          max={Math.max(pageCount, 1)}
          step={1}
          value={Math.min(pageIndex + 1, Math.max(pageCount, 1))}
          onChange={(event) => onSeek(Number(event.target.value) - 1)}
          aria-label="Хуудас сонгох"
          aria-valuetext={`Хуудас ${pageLabel}`}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-[#e3bd72]"
        />
        <button
          type="button"
          onClick={onSavePage}
          aria-pressed={isPageSaved}
          aria-label={isPageSaved ? "Кадраас хасах" : "Хуудсыг кадрт хадгалах"}
          title={isPageSaved ? "Кадраас хасах" : "Хуудсыг кадрт хадгалах"}
          className={`flex h-11 w-12 shrink-0 items-center justify-center rounded-full transition hover:bg-white/[0.08] focus-visible:bg-white/[0.12] focus-visible:outline-none ${
            isPageSaved ? "text-[#e3bd72]" : "text-zinc-200"
          }`}
        >
          {isPageSaved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
        </button>
      </div>
      <div className="flex items-stretch">
      {previousChapter ? (
        <Link
          href={`/reader/${previousChapter.id}`}
          // Never prefetched, here or at the chapter end: opening a chapter
          // can spend a daily free unlock, so only a real tap may run it.
          prefetch={false}
          onClick={(event) => onChapterLinkClick(event, previousChapter)}
          className={barButton}
          aria-label={`Өмнөх: Бүлэг ${previousChapter.number}`}
        >
          <ChevronLeft size={21} />
        </Link>
      ) : (
        <span className={`${barButton} pointer-events-none opacity-25`} aria-hidden="true">
          <ChevronLeft size={21} />
        </span>
      )}

      <button
        type="button"
        onClick={onOpenList}
        className="flex min-w-0 flex-1 items-center justify-center gap-3 border-x border-white/10 px-2 text-left transition hover:bg-white/[0.08] focus-visible:bg-white/[0.12] focus-visible:outline-none"
        aria-label={`Бүлэг ${currentChapterNumber}, хуудас ${pageLabel}. Бүлгийн жагсаалт нээх`}
      >
        <List size={19} className="shrink-0 text-[#e3bd72]" />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-bold leading-tight text-white">
            Бүлэг {currentChapterNumber}
          </span>
          <span className="block text-[12.5px] leading-tight tabular-nums text-zinc-400">
            Хуудас {pageLabel}
          </span>
        </span>
      </button>

      {onAutoScroll ? (
        <button
          type="button"
          onClick={onAutoScroll}
          className={`${barButton} border-r border-white/10`}
          aria-label="Автоматаар гүйлгэх"
          title="Автоматаар гүйлгэх"
        >
          <Play size={18} fill="currentColor" />
        </button>
      ) : null}

      {nextChapter ? (
        <Link
          href={`/reader/${nextChapter.id}`}
          prefetch={false}
          onClick={(event) => onChapterLinkClick(event, nextChapter)}
          className={barButton}
          aria-label={`Дараагийнх: Бүлэг ${nextChapter.number}`}
        >
          <ChevronRight size={21} />
        </Link>
      ) : (
        <span className={`${barButton} pointer-events-none opacity-25`} aria-hidden="true">
          <ChevronRight size={21} />
        </span>
      )}
      </div>
    </div>
  );
}

/**
 * Waits before each silent retry, then the page shows its "try again" button.
 * Retrying at once used all attempts inside one dropped-signal moment on a
 * phone, so a page failed for good over a blip of a second or two.
 */
const pageImageRetryDelaysMs = [1000, 3000];

/**
 * One chapter page. A failed load is retried with a cache-busting query (R2
 * ignores the query and serves the same object, and the browser cannot answer
 * from a broken cached copy); after that the page says it failed and offers a
 * button, instead of leaving a bare line of alt text. A failed page also
 * retries by itself when the phone comes back online.
 */
function ReaderPageImage({
  page,
  alt,
  className,
  fallbackClassName,
  loading,
}: {
  page: ReaderPage;
  alt: string;
  className: string;
  fallbackClassName: string;
  loading?: "eager" | "lazy";
}) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const handledSrcRef = useRef<string | null>(null);
  const retryTimeoutRef = useRef<number | null>(null);
  const src =
    attempt === 0
      ? page.imageUrl
      : `${page.imageUrl}${page.imageUrl.includes("?") ? "&" : "?"}retry=${attempt}`;

  // The server-rendered first pages start loading before hydration, and React
  // does not replay an error that fired before it was listening. Fire it
  // again so those pages get the same retry.
  useEffect(() => {
    const image = imageRef.current;

    if (image?.complete && image.naturalWidth === 0) {
      image.dispatchEvent(new Event("error"));
    }
  }, []);

  useEffect(
    () => () => {
      if (retryTimeoutRef.current !== null) {
        window.clearTimeout(retryTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!failed) {
      return;
    }

    function retryWhenOnline() {
      setFailed(false);
      setAttempt((current) => current + 1);
    }

    window.addEventListener("online", retryWhenOnline);
    return () => window.removeEventListener("online", retryWhenOnline);
  }, [failed]);

  function handleError() {
    // Once per URL: the replay above can race the browser's own event.
    if (handledSrcRef.current === src) {
      return;
    }

    handledSrcRef.current = src;

    if (attempt < pageImageRetryDelaysMs.length) {
      const next = attempt + 1;
      setWaiting(true);
      retryTimeoutRef.current = window.setTimeout(() => {
        retryTimeoutRef.current = null;
        setWaiting(false);
        setAttempt(next);
      }, pageImageRetryDelaysMs[attempt]);
    } else {
      setFailed(true);
    }
  }

  if (failed) {
    return (
      <div className={fallbackClassName}>
        <p className="text-sm text-zinc-400">
          {page.pageNumber}-р хуудсыг ачаалж чадсангүй.
        </p>
        <button
          type="button"
          onClick={(event) => {
            // The scroll view toggles the reader controls on any tap.
            event.stopPropagation();
            setFailed(false);
            setAttempt(attempt + 1);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] py-2 pl-3 pr-4 text-xs font-semibold text-zinc-200 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCw size={14} />
          Дахин оролдох
        </button>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imageRef}
      src={src}
      alt={alt}
      // Lets the page hold its height before it loads, so lazy pages stay
      // lazy instead of collapsing and all starting at once.
      width={page.width ?? undefined}
      height={page.height ?? undefined}
      loading={loading}
      onError={handleError}
      // Hides the broken-image icon and alt text while a retry is pending.
      className={waiting ? `${className} invisible` : className}
    />
  );
}

/**
 * A thin line along the very top of the reader that fills as the chapter is
 * read: by scroll position in the scroll view, by page in the tap view. It
 * stays put when the header slides away, so the reader always sees how far
 * they are. Moved with a transform, without re-rendering the reader.
 */
function ReadingProgress({
  mode,
  pagedValue,
}: {
  mode: ReaderMode;
  pagedValue: number;
}) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) {
      return;
    }

    if (mode !== "scroll") {
      bar.style.transform = `scaleX(${Math.min(Math.max(pagedValue, 0), 1)})`;
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const value = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = `scaleX(${Math.min(Math.max(value, 0), 1)})`;
    };
    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [mode, pagedValue]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-white/5"
    >
      <div
        ref={barRef}
        className="h-full origin-left bg-gradient-to-r from-[#e7c98a] via-[#d27d9c] to-[#b93d61] shadow-[0_0_8px_rgba(210,125,156,0.7)] transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

export function ReaderExperience({
  manga,
  chapter,
  comments,
  reactions,
  isPremium = false,
  freeRemaining = null,
  pages,
  previousChapter,
  nextChapter,
  chapters,
  seriesEnd,
}: ReaderExperienceProps) {
  const readerMode = useSyncExternalStore<ReaderMode>(
    subscribeReaderMode,
    readSavedReaderMode,
    () => "scroll",
  );
  const prefs = useReaderPrefs();
  const pageBackground = READER_BACKGROUNDS[prefs.background];
  const scrollWidth = READER_WIDTHS[prefs.width];
  const pagedWidth = prefs.width === "normal" ? "72rem" : READER_WIDTHS[prefs.width];
  const [currentPage, setCurrentPage] = useState(0);
  const [showChrome, setShowChrome] = useState(true);
  const [confirming, setConfirming] = useState<ReaderNeighbourChapter | null>(
    null,
  );
  // The chapter whose warning the reader accepted. Held as an id rather than
  // a flag so the next or previous chapter asks again even when this
  // component stays mounted across the navigation; never stored, so every
  // open asks.
  const [acceptedWarningFor, setAcceptedWarningFor] = useState<string | null>(
    null,
  );
  const warningPending =
    Boolean(chapter.contentWarning) && acceptedWarningFor !== chapter.id;
  const pageRefs = useRef<Array<HTMLDivElement | null>>([]);
  const chapterEndRef = useRef<HTMLDivElement>(null);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notice, setNotice] = useState<{ text: string; album: boolean } | null>(null);
  const frames = useSyncExternalStore(subscribeFrames, readFrames, serverFrames);
  const [resumeAt, setResumeAt] = useState<ReadingPosition | null>(null);
  const chromeHideTimeoutRef = useRef<number | null>(null);
  const router = useRouter();

  // Confirm before navigating to a chapter that would spend a free unlock.
  // With no free reads left the reader page shows the paywall as before.
  function handleChapterLinkClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    target: ReaderNeighbourChapter,
  ) {
    if (
      !target.spendsFreeRead ||
      (freeRemaining ?? 0) <= 0 ||
      isModifiedClick(event)
    ) {
      return;
    }

    event.preventDefault();
    setConfirming(target);
  }

  function clearChromeHideTimeout() {
    if (chromeHideTimeoutRef.current) {
      window.clearTimeout(chromeHideTimeoutRef.current);
      chromeHideTimeoutRef.current = null;
    }
  }

  function isTouchDevice() {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia("(pointer: coarse)").matches;
  }

  const stopAutoScroll = useCallback(() => {
    setAutoScrolling(false);
    setShowChrome(true);
  }, []);

  function toggleChrome() {
    // While the chapter moves by itself, a tap anywhere stops it.
    if (autoScrolling) {
      stopAutoScroll();
      return;
    }

    setShowChrome((value) => !value);
  }

  const closeList = useCallback(() => setListOpen(false), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);

  function changeMode(mode: ReaderMode) {
    setAutoScrolling(false);
    setResumeAt(null);
    saveReaderMode(mode);
  }

  function resumeReading() {
    if (!resumeAt) {
      return;
    }

    if (readerMode === "paged") {
      setCurrentPage(resumeAt.page);
    } else {
      const page = pageRefs.current[resumeAt.page];
      if (page) {
        const box = page.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + box.top + box.height * resumeAt.offset });
      }
    }
    setResumeAt(null);
  }

  /** Jumps to a page: the slider, and J/K on a keyboard. */
  function seekPage(index: number) {
    const target = Math.min(Math.max(index, 0), Math.max(pages.length - 1, 0));
    setResumeAt(null);
    setCurrentPage(target);
    if (readerMode === "scroll") {
      const box = pageRefs.current[target]?.getBoundingClientRect();
      // A page shorter than the screen goes in the middle, so it is also the one
      // the page count settles on.
      const lead = box ? Math.max(0, (window.innerHeight - box.height) / 2) : 0;
      if (box) window.scrollTo({ top: window.scrollY + box.top - lead, behavior: "instant" });
    }
  }

  /** The same way on as the bar's links, asking before a free unlock is spent. */
  function openNeighbour(target: ReaderNeighbourChapter | null) {
    if (!target) return;
    if (target.spendsFreeRead && (freeRemaining ?? 0) > 0) {
      setConfirming(target);
    } else {
      router.push(`/reader/${target.id}`);
    }
  }

  const shownPage = pages[Math.min(currentPage, pages.length - 1)] ?? null;
  const isPageSaved = shownPage !== null && frames.some((frame) => frame.id === shownPage.id);

  function saveShownPage() {
    if (!shownPage) return;
    // A webtoon page can be many screens tall, so remember which part was up.
    let focus = 0;
    const box = pageRefs.current[pages.indexOf(shownPage)]?.getBoundingClientRect();
    if (readerMode === "scroll" && box && box.height > window.innerHeight) {
      focus = Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight)));
    }
    const result = toggleFrame({
      id: shownPage.id,
      imageUrl: shownPage.imageUrl,
      width: shownPage.width ?? null,
      height: shownPage.height ?? null,
      focus,
      mangaId: manga.id,
      mangaName: manga.name,
      chapterId: chapter.id,
      chapterNumber: chapter.number,
      pageNumber: shownPage.pageNumber,
      savedAt: Date.now(),
    });
    setNotice(
      result === "saved"
        ? { text: "Кадрт хадгаллаа", album: true }
        : result === "removed"
          ? { text: "Кадраас хаслаа", album: false }
          : { text: "Энэ хөтөч хадгалахыг зөвшөөрөхгүй байна", album: false },
    );
  }

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Keyboard shortcuts. Matched on the key's place (event.code), so they work
  // the same with the Mongolian layout on.
  const shortcutsRef = useRef<(event: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    shortcutsRef.current = (event) => {
      if (
        warningPending || listOpen || confirming || event.ctrlKey || event.metaKey || event.altKey ||
        (event.target instanceof HTMLElement &&
          event.target.closest("input:not([type='range']), textarea, select, [contenteditable='true'], [role='dialog']"))
      ) {
        return;
      }
      const actions: Record<string, () => void> = {
        KeyJ: () => seekPage(currentPage + 1),
        KeyK: () => seekPage(currentPage - 1),
        KeyN: () => openNeighbour(nextChapter),
        KeyP: () => openNeighbour(previousChapter),
        KeyL: () => setListOpen(true),
        KeyS: saveShownPage,
        KeyF: toggleFullscreen,
        KeyH: () => setShowChrome((value) => !value),
        KeyA: () => {
          if (autoScrolling) {
            stopAutoScroll();
          } else if (readerMode === "scroll") {
            setResumeAt(null);
            setShowChrome(false);
            setAutoScrolling(true);
          }
        },
        Slash: () => setHelpOpen((open) => !open),
      };
      const action = actions[event.code];
      if (action && !event.repeat) {
        event.preventDefault();
        action();
      }
    };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => shortcutsRef.current(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Mark this chapter as read once the reader actually mounts in the browser.
  // The series is resolved server-side from the chapter, so it is not passed.
  // A chapter behind a warning counts as read once the warning is accepted.
  useEffect(() => {
    if (!warningPending) {
      void markChapterRead(chapter.id);
    }
  }, [chapter.id, warningPending]);

  // Offer to carry on from where this chapter was left, unless the browser has
  // already put the reader back there (a reload keeps the scroll position).
  useEffect(() => {
    if (warningPending) {
      return;
    }

    const saved = loadPosition(chapter.id, pages.length);
    if (!saved) {
      return;
    }

    let hide = 0;
    const show = window.setTimeout(() => {
      if (window.scrollY < window.innerHeight) {
        setResumeAt(saved);
        hide = window.setTimeout(() => setResumeAt(null), 12000);
      }
    }, 500);

    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [chapter.id, pages.length, warningPending]);

  // Remember the spot. In the scroll view that is the page under the top edge
  // of the screen and how far down it; at most once every 0.8 s.
  useEffect(() => {
    if (readerMode !== "scroll" || warningPending) {
      return;
    }

    let timer = 0;
    const remember = () => {
      timer = 0;
      const end = chapterEndRef.current?.getBoundingClientRect().top;
      if (end !== undefined && end <= window.innerHeight) {
        clearPosition(chapter.id);
        return;
      }

      for (let index = pageRefs.current.length - 1; index >= 0; index -= 1) {
        const box = pageRefs.current[index]?.getBoundingClientRect();
        if (box && box.height > 0 && box.top <= 1) {
          savePosition(chapter.id, {
            page: index,
            offset: Math.min(1, Math.max(0, -box.top / box.height)),
          });
          return;
        }
      }
    };
    const onScroll = () => {
      if (!timer) {
        timer = window.setTimeout(remember, 800);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, [chapter.id, readerMode, warningPending]);

  useEffect(() => {
    if (readerMode !== "paged" || warningPending || currentPage === 0) {
      return;
    }

    if (currentPage >= pages.length - 1) {
      clearPosition(chapter.id);
    } else {
      savePosition(chapter.id, { page: currentPage, offset: 0 });
    }
  }, [chapter.id, currentPage, pages.length, readerMode, warningPending]);

  useEffect(() => {
    // The chapter list and hands-free scrolling have their own controls up.
    if (listOpen || autoScrolling) {
      clearChromeHideTimeout();
      return;
    }

    if (!showChrome || !isTouchDevice()) {
      clearChromeHideTimeout();
      return;
    }

    clearChromeHideTimeout();
    chromeHideTimeoutRef.current = window.setTimeout(() => {
      setShowChrome(false);
    }, mobileChromeHideDelayMs);

    return () => clearChromeHideTimeout();
  }, [showChrome, readerMode, currentPage, chapter.id, listOpen, autoScrolling]);

  useEffect(() => () => clearChromeHideTimeout(), []);

  useEffect(() => {
    if (readerMode !== "paged") {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      // Arrow keys in a text field move the caret, not the page.
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      if (event.key === "ArrowRight") {
        setCurrentPage((page) => Math.min(page + 1, pages.length));
      }

      if (event.key === "ArrowLeft") {
        setCurrentPage((page) => Math.max(page - 1, 0));
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pages.length, readerMode]);

  useEffect(() => {
    if (readerMode !== "scroll") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          const index = Number(
            (entry.target as HTMLElement).dataset.pageIndex ?? 0,
          );
          setCurrentPage(index);
        }
      },
      {
        rootMargin: "-35% 0px -35% 0px",
        threshold: 0.15,
      },
    );

    for (const ref of pageRefs.current) {
      if (ref) {
        observer.observe(ref);
      }
    }

    return () => observer.disconnect();
  }, [pages.length, readerMode, warningPending]);

  const chapterLabel = formatChapterLabel(chapter.number, chapter.title);
  // Tap mode has one extra step after the last page: the end-of-chapter
  // screen (index pages.length). Scroll mode never goes past the last page.
  const atChapterEnd = readerMode === "paged" && currentPage >= pages.length;
  const pageLabel = `${Math.min(currentPage + 1, pages.length)} / ${pages.length}`;

  function goNextPage() {
    setCurrentPage((page) => Math.min(page + 1, pages.length));
  }

  function goPreviousPage() {
    setCurrentPage((page) => Math.max(page - 1, 0));
  }

  // End of chapter, shared by both modes: Yume's note (if any), the "done"
  // line, and the way on.
  const chapterEnd = (
    <>
      <YumeComment
        comment={chapter.yumeComment}
        author={chapter.yumeCommentAuthor ?? null}
      />
      <ChapterReactions chapterId={chapter.id} initial={reactions} />
      <ChapterEndNav
        mangaId={manga.id}
        chapterNumber={chapter.number}
        next={nextChapter}
        seriesEnd={seriesEnd}
        onOpenNext={(event) => {
          if (nextChapter) {
            handleChapterLinkClick(event, nextChapter);
          }
        }}
      />
      <ChapterCommentsCard
        chapterId={chapter.id}
        heading={`${manga.name} – ${chapter.number}-р бүлэг`}
        initial={comments}
      />
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        {previousChapter ? (
          <Link
            href={`/reader/${previousChapter.id}`}
            prefetch={false}
            onClick={(event) => handleChapterLinkClick(event, previousChapter)}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
          >
            <ChevronLeft size={16} />
            Бүлэг {previousChapter.number}
          </Link>
        ) : null}
        <Link
          href={`/manga/${manga.id}`}
          className="inline-flex items-center justify-center rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:bg-white/10"
        >
          Цувралын хуудас
        </Link>
      </div>
    </>
  );

  // Nothing of the chapter is rendered until the warning is accepted, so no
  // page image is requested before "УНШИХ".
  if (warningPending && chapter.contentWarning) {
    return (
      <ContentWarningModal
        warning={chapter.contentWarning}
        chapterLabel={`${manga.name} · ${chapterLabel}`}
        mangaId={manga.id}
        onAccept={() => setAcceptedWarningFor(chapter.id)}
      />
    );
  }

  return (
    <div
      className="min-h-screen text-zinc-100 transition-colors"
      style={{ backgroundColor: pageBackground }}
    >
      <ReaderDimmer brightness={prefs.brightness} />
      <ReaderWarmth warmth={prefs.warmth} />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_top,rgba(249,115,22,0.08),transparent_28%),radial-gradient(circle_at_bottom,rgba(56,189,248,0.08),transparent_24%)]" />
      <ReadingProgress
        mode={readerMode}
        pagedValue={pages.length > 0 ? Math.min(currentPage + 1, pages.length) / pages.length : 0}
      />

      <header
        className={`fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/72 backdrop-blur-xl transition-transform duration-300 ${
          showChrome ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-2 sm:gap-3 sm:px-4">
          <Link
            href={`/manga/${manga.id}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-100 transition hover:bg-white/10"
            aria-label="Цувралын хуудас руу буцах"
          >
            <ChevronLeft size={22} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold leading-tight text-white">
              {manga.name}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] leading-tight text-zinc-400">
              {isPremium ? (
                <Crown size={12} className="shrink-0 text-[#e3bd72]" aria-label="Багц идэвхтэй" />
              ) : null}
              <span className="truncate">{chapterLabel}</span>
            </p>
          </div>
          {!isPremium && typeof freeRemaining === "number" ? (
            <Link
              href="/subscribe"
              className="shrink-0 rounded-full bg-white/[0.08] px-3 py-2 text-[12.5px] font-semibold leading-none text-zinc-200 transition hover:bg-white/15"
              aria-label={`Өнөөдөр ${freeRemaining} үнэгүй бүлэг үлдсэн`}
            >
              {freeRemaining}/{FREE_CHAPTERS_PER_DAY} үнэгүй
            </Link>
          ) : null}
          <Link
            href="/"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-100 transition hover:bg-white/10 sm:flex"
            aria-label="Нүүр"
          >
            <Home size={18} />
          </Link>
          <ReaderSettingsButton
            prefs={prefs}
            mode={readerMode}
            onModeChange={changeMode}
            onShowShortcuts={() => setHelpOpen(true)}
          />
        </div>
      </header>

      {readerMode === "scroll" ? (
        <main
          className="relative z-10 mx-auto flex min-h-screen w-full flex-col px-0 pb-36 pt-14 transition-[max-width]"
          style={{ maxWidth: scrollWidth }}
          onClick={toggleChrome}
        >
          <div>
            {pages.map((page, index) => (
              <div
                key={page.id}
                ref={(node) => {
                  pageRefs.current[index] = node;
                }}
                data-page-index={index}
                className="overflow-hidden"
                style={{
                  backgroundColor: pageBackground,
                  marginTop: index > 0 ? READER_GAPS[prefs.gap] : 0,
                }}
              >
                <ReaderPageImage
                  page={page}
                  alt={`${chapterLabel}, ${page.pageNumber}-р хуудас`}
                  className="block h-auto w-full select-none object-contain"
                  fallbackClassName="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center"
                  loading={index < 2 ? "eager" : "lazy"}
                />
              </div>
            ))}
          </div>

          <div
            ref={chapterEndRef}
            className="mx-auto mt-0 w-full bg-[#1a1a1d] px-5 py-10 text-center sm:px-6"
            // Taps on the buttons here are not taps on the page.
            onClick={(event) => event.stopPropagation()}
          >
            {chapterEnd}
          </div>
        </main>
      ) : (
        <main className="relative z-10 flex min-h-screen items-center justify-center px-0 pb-36 pt-16 sm:px-4 sm:pt-20">
          {atChapterEnd ? (
            // One tap past the last page. No tap zones here: they would sit
            // over the chapter buttons. The pill (or ←) goes back to the last
            // page; it sits in the flow so the reader header cannot cover it.
            <div className="flex h-[calc(100vh-7.5rem)] w-full max-w-4xl flex-col overflow-y-auto bg-[#1a1a1d] shadow-[0_26px_90px_rgba(0,0,0,0.45)]">
              <div className="my-auto px-6 pb-12 pt-8 text-center">
                <button
                  type="button"
                  onClick={goPreviousPage}
                  className="mb-8 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] py-2 pl-3 pr-4 text-xs font-semibold text-zinc-300 transition hover:bg-white/10 hover:text-white"
                >
                  <ChevronLeft size={16} />
                  Сүүлийн хуудас
                </button>
                {chapterEnd}
              </div>
            </div>
          ) : (
          <div
            className="relative flex h-[calc(100vh-7.5rem)] w-full items-center justify-center overflow-hidden shadow-[0_26px_90px_rgba(0,0,0,0.45)]"
            style={{ maxWidth: pagedWidth, backgroundColor: pageBackground }}
          >
            <button
              type="button"
              onClick={goPreviousPage}
              className="absolute inset-y-0 left-0 z-20 flex w-[24%] items-center justify-start pl-3 text-zinc-400 transition hover:bg-white/5 hover:text-white sm:pl-5"
              aria-label="Өмнөх хуудас"
            >
              <ChevronLeft size={30} />
            </button>

            <button
              type="button"
              onClick={toggleChrome}
              className="absolute inset-y-0 left-[24%] z-20 w-[52%]"
              aria-label="Удирдлагыг харуулах, нуух"
            />

            <button
              type="button"
              onClick={goNextPage}
              className="absolute inset-y-0 right-0 z-20 flex w-[24%] items-center justify-end pr-3 text-zinc-400 transition hover:bg-white/5 hover:text-white sm:pr-5"
              aria-label="Дараагийн хуудас"
            >
              <ChevronRight size={30} />
            </button>

            {pages[currentPage] ? (
              <ReaderPageImage
                // A fresh retry count for every page turned to.
                key={pages[currentPage].id}
                page={pages[currentPage]}
                alt={`${chapterLabel}, ${pages[currentPage].pageNumber}-р хуудас`}
                className="relative z-10 h-full w-full select-none object-contain"
                // Above the tap zones (z-20) so the button can be pressed.
                fallbackClassName="relative z-30 flex flex-col items-center gap-4 px-6 text-center"
              />
            ) : null}

            {showChrome ? null : (
              // The bottom bar carries the page number; this stands in for it
              // while the bar is out of the way.
              <span className="pointer-events-none absolute bottom-3 z-20 rounded-full bg-black/70 px-3 py-1.5 text-[12.5px] font-semibold tabular-nums text-zinc-200">
                {pageLabel}
              </span>
            )}
          </div>
          )}
        </main>
      )}

      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(14px+env(safe-area-inset-bottom,0px))] z-40 px-3 transition-transform duration-300 ${
          showChrome && !autoScrolling ? "translate-y-0" : "translate-y-[160%]"
        }`}
      >
        <ReaderBottomBar
          previousChapter={previousChapter}
          currentChapterNumber={chapter.number}
          pageLabel={pageLabel}
          pageIndex={currentPage}
          pageCount={pages.length}
          isPageSaved={isPageSaved}
          onSeek={seekPage}
          onSavePage={saveShownPage}
          nextChapter={nextChapter}
          onChapterLinkClick={handleChapterLinkClick}
          onOpenList={() => setListOpen(true)}
          onAutoScroll={
            readerMode === "scroll"
              ? () => {
                  setResumeAt(null);
                  setShowChrome(false);
                  setAutoScrolling(true);
                }
              : null
          }
        />
      </div>

      {autoScrolling ? (
        <AutoScroll endRef={chapterEndRef} onStop={stopAutoScroll} />
      ) : null}

      {resumeAt && !autoScrolling ? (
        <div
          role="status"
          className="fixed inset-x-0 top-[68px] z-30 mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-1 rounded-full bg-[#e3bd72] py-1 pl-5 pr-1 text-[#21160a] shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
        >
          <button
            type="button"
            onClick={resumeReading}
            className="py-2.5 text-left text-[14px] font-bold leading-tight"
          >
            {resumeAt.page + 1}-р хуудаснаас үргэлжлүүлэх
          </button>
          <button
            type="button"
            onClick={() => setResumeAt(null)}
            aria-label="Хаах"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-black/10"
          >
            <X size={17} />
          </button>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="fixed inset-x-0 bottom-[calc(132px+env(safe-area-inset-bottom,0px))] z-50 mx-auto flex w-fit max-w-[calc(100vw-24px)] items-center gap-3 rounded-full bg-[#f6e7d2] px-5 py-3 text-[14px] font-semibold text-[#33211a] shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
        >
          {notice.text}
          {notice.album ? (
            <Link href="/frames" prefetch={false} className="font-bold text-[#8f1d2e] underline underline-offset-4">
              Кадрууд үзэх
            </Link>
          ) : null}
        </div>
      ) : null}

      <RestReminder minutes={Number(prefs.rest)} />
      {helpOpen ? <ShortcutHelp onClose={closeHelp} /> : null}

      {listOpen ? (
        <ChapterDrawer
          chapters={chapters}
          currentId={chapter.id}
          seriesName={manga.name}
          onClose={closeList}
          onOpenChapter={(event, target) => {
            setListOpen(false);
            handleChapterLinkClick(event, target);
          }}
        />
      ) : null}

      <FreeReadConfirm
        chapterNumber={confirming?.number ?? null}
        remaining={freeRemaining ?? 0}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const target = confirming;
          setConfirming(null);

          if (target) {
            router.push(`/reader/${target.id}`);
          }
        }}
      />
    </div>
  );
}
