"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { BookOpen, Trash2, X } from "lucide-react";
import {
  readFrames,
  removeFrame,
  serverFrames,
  subscribeFrames,
  type SavedFrame,
} from "@/lib/saved-frames";

/** Tall webtoon strips are shown as a crop no taller than this, width = 1. */
const TALLEST = 1.7;

function shapeOf(frame: SavedFrame) {
  const ratio = frame.width && frame.height ? frame.height / frame.width : 1.4;
  return {
    aspectRatio: `1 / ${Math.min(ratio, TALLEST)}`,
    objectPosition: `50% ${Math.round((frame.focus || 0) * 100)}%`,
  };
}

function Viewer({ frame, onClose }: { frame: SavedFrame; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="yfr-view" role="dialog" aria-modal="true" aria-label={`${frame.mangaName}, бүлэг ${frame.chapterNumber}`}>
      <div className="yfr-view-scroll" onClick={onClose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={frame.imageUrl}
          alt={`${frame.mangaName}, бүлэг ${frame.chapterNumber}, ${frame.pageNumber}-р хуудас`}
          width={frame.width ?? undefined}
          height={frame.height ?? undefined}
          onClick={(event) => event.stopPropagation()}
          // Opens a long strip at the part that was kept.
          onLoad={(event) => {
            const image = event.currentTarget;
            const box = image.parentElement;
            if (box) box.scrollTop = Math.max(0, image.offsetHeight - box.clientHeight) * (frame.focus || 0);
          }}
        />
      </div>
      <div className="yfr-view-bar">
        <p className="yfr-view-title">
          <strong>{frame.mangaName}</strong>
          Бүлэг {frame.chapterNumber}, {frame.pageNumber}-р хуудас
        </p>
        <div className="yfr-view-actions">
          <Link href={`/reader/${frame.chapterId}`} prefetch={false}>
            <BookOpen size={16} />
            Бүлгийг нээх
          </Link>
          <button
            type="button"
            aria-label="Кадраас хасах"
            title="Кадраас хасах"
            onClick={() => {
              removeFrame(frame.id);
              onClose();
            }}
          >
            <Trash2 size={16} />
          </button>
          <button type="button" autoFocus aria-label="Хаах" title="Хаах" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function FrameAlbum() {
  const frames = useSyncExternalStore(subscribeFrames, readFrames, serverFrames);
  const [open, setOpen] = useState<SavedFrame | null>(null);

  if (frames.length === 0) {
    return (
      <div className="yfr-empty">
        <p>Одоогоор хадгалсан кадр алга.</p>
        <p>Уншиж байхдаа доод самбарын хавчуургыг дарвал тэр хуудас энд ирнэ.</p>
        <Link href="/manga" className="yume-pill active">
          Уншиж эхлэх
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="yfr-note">
        {frames.length} кадр. Зөвхөн энэ төхөөрөмж дээр хадгалагдана.
      </p>
      <div className="yfr-wall">
        {frames.map((frame) => (
          <button key={frame.id} type="button" className="yfr-print" onClick={() => setOpen(frame)}>
            {/* The full page, not a resized copy: it is usually in the browser's
                cache already, and each new size counts against the image plan. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={frame.imageUrl} alt="" loading="lazy" style={shapeOf(frame)} />
            <span className="yfr-caption">
              <strong>{frame.mangaName}</strong>
              <span>
                Бүлэг {frame.chapterNumber}, {frame.pageNumber}-р хуудас
              </span>
            </span>
          </button>
        ))}
      </div>
      {open ? <Viewer frame={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
