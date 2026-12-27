"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Crown, X } from "lucide-react";

export type ReaderChapterEntry = {
  id: string;
  number: number;
  title: string | null;
  isRead: boolean;
  /** Subscriber-only for this reader. */
  isLocked: boolean;
  /** Opening it would spend one of today's free unlocks. */
  spendsFreeRead: boolean;
};

/**
 * Every chapter of the series, opened from the reader's bottom bar: a sheet
 * from the bottom on phones, a panel on the right on wider screens. Opens on
 * the current chapter; typing a number narrows the list.
 */
export function ChapterDrawer({
  chapters,
  currentId,
  seriesName,
  onClose,
  onOpenChapter,
}: {
  chapters: ReaderChapterEntry[];
  currentId: string;
  seriesName: string;
  onClose: () => void;
  onOpenChapter: (
    event: React.MouseEvent<HTMLAnchorElement>,
    chapter: ReaderChapterEntry,
  ) => void;
}) {
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (list && current) {
      list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.clientHeight / 2;
    }
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const wanted = query.trim();
  const shown = wanted
    ? chapters.filter((chapter) => String(chapter.number).startsWith(wanted))
    : chapters;
  const readCount = chapters.filter((chapter) => chapter.isRead).length;

  return (
    <div className="yrd-overlay" onClick={onClose}>
      <style>{DRAWER_STYLES}</style>
      <div
        className="yrd-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Бүлгүүд"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="yrd-head">
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold text-white">{seriesName}</p>
            <p className="mt-0.5 text-[13px] text-zinc-400">
              {readCount} / {chapters.length} бүлэг уншсан
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Хаах" className="yrd-close">
            <X size={18} />
          </button>
        </div>
        <input
          className="yrd-find"
          type="text"
          inputMode="decimal"
          placeholder="Бүлгийн дугаар"
          aria-label="Бүлгийн дугаараар хайх"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <ul ref={listRef} className="yrd-list">
          {shown.map((chapter) => {
            const current = chapter.id === currentId;
            return (
              <li key={chapter.id}>
                <Link
                  href={`/reader/${chapter.id}`}
                  prefetch={false}
                  aria-current={current ? "page" : undefined}
                  className={`yrd-row${current ? " is-current" : ""}${chapter.isRead ? " is-read" : ""}`}
                  onClick={(event) => {
                    if (current) {
                      event.preventDefault();
                      onClose();
                      return;
                    }
                    onOpenChapter(event, chapter);
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">
                    Бүлэг {chapter.number}
                    {chapter.title ? <span className="yrd-sub"> {chapter.title}</span> : null}
                  </span>
                  {current ? (
                    <span className="yrd-here">Энд байна</span>
                  ) : chapter.isRead ? (
                    <Check size={16} aria-label="Уншсан" />
                  ) : chapter.isLocked ? (
                    <Crown size={15} className="yrd-crown" aria-label="Зөвхөн багцтай" />
                  ) : null}
                </Link>
              </li>
            );
          })}
          {shown.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-zinc-400">Ийм дугаартай бүлэг алга</li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}

const DRAWER_STYLES = `
.yrd-overlay {
  position: fixed; inset: 0; z-index: 60;
  display: flex; align-items: flex-end; justify-content: center;
  background: rgba(0, 0, 0, 0.6);
  animation: yrd-fade 0.18s ease;
}
.yrd-panel {
  display: flex; flex-direction: column; width: 100%; height: min(78dvh, 680px);
  padding: 18px 14px calc(8px + env(safe-area-inset-bottom, 0px));
  border-radius: 22px 22px 0 0; background: #17161a;
  border-top: 1px solid rgba(227, 189, 114, 0.35);
  animation: yrd-up 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.yrd-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 0 4px 12px; }
.yrd-close {
  flex: none; display: flex; align-items: center; justify-content: center;
  width: 40px; height: 40px; margin: -4px -4px 0 0; border-radius: 999px;
  color: #d8d6dd; background: rgba(255, 255, 255, 0.07);
}
.yrd-close:hover { background: rgba(255, 255, 255, 0.14); }
.yrd-find {
  height: 44px; padding: 0 14px; border-radius: 12px; font-size: 16px; color: #fff;
  background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); outline: none;
}
.yrd-find:focus { border-color: #e3bd72; }
.yrd-find::placeholder { color: #98959f; }
.yrd-list { position: relative; flex: 1; min-height: 0; margin: 10px 0 0; padding: 0; overflow-y: auto; overscroll-behavior: contain; list-style: none; }
.yrd-row {
  display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 14px;
  border-radius: 12px; font-size: 15px; font-weight: 600; color: #f3f1f6; text-decoration: none;
}
.yrd-row:hover { background: rgba(255, 255, 255, 0.06); }
.yrd-row:focus-visible, .yrd-close:focus-visible { outline: 2px solid #e3bd72; outline-offset: -2px; }
.yrd-row.is-read { color: #98959f; font-weight: 500; }
.yrd-row.is-current { color: #21160a; background: #e3bd72; font-weight: 700; }
.yrd-sub { font-weight: 400; opacity: 0.75; }
.yrd-here { font-size: 12.5px; font-weight: 600; }
.yrd-crown { color: #e3bd72; }
@keyframes yrd-fade { from { opacity: 0; } }
@keyframes yrd-up { from { transform: translateY(100%); } }
@media (min-width: 768px) {
  .yrd-overlay { align-items: stretch; justify-content: flex-end; }
  .yrd-panel {
    width: 380px; height: 100%; padding: 20px 16px 12px; border-radius: 0;
    border-top: 0; border-left: 1px solid rgba(227, 189, 114, 0.35);
    animation-name: yrd-side;
  }
  @keyframes yrd-side { from { transform: translateX(100%); } }
}
@media (prefers-reduced-motion: reduce) { .yrd-overlay, .yrd-panel { animation: none; } }
`;
