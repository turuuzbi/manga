"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, ImagePlus, Share2, X } from "lucide-react";
import { drawStory, type StorySeries } from "@/app/manga/[mangaId]/draw-story";

const LINES = ["Одоо уншиж байна", "Заавал уншаарай", "Дуусгачихлаа"];

/** Makes a picture of the series for an Instagram story. */
export function StoryPicture({ series }: { series: StorySeries }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="yd-poster-btn" onClick={() => setOpen(true)}>
        <ImagePlus size={15} />
        Story зураг
      </button>
      {open
        ? createPortal(<StoryDialog series={series} onClose={() => setOpen(false)} />, portalRoot())
        : null}
    </>
  );
}

/** Inside the page's themed shell, so the dialog keeps the site's colours. */
function portalRoot() {
  return document.querySelector(".yume-detail") ?? document.body;
}

function StoryDialog({ series, onClose }: { series: StorySeries; onClose: () => void }) {
  const [line, setLine] = useState(LINES[0]);
  const [picture, setPicture] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;

    drawStory(series, line)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setFailed(true);
          return;
        }
        url = URL.createObjectURL(blob);
        setPicture({ url, file: new File([blob], "yume-story.png", { type: "image/png" }) });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [series, line]);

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

  function save() {
    if (!picture) return;
    const link = document.createElement("a");
    link.href = picture.url;
    link.download = picture.file.name;
    link.click();
  }

  async function share() {
    if (!picture) return;
    const data = { files: [picture.file] };
    if (typeof navigator.canShare === "function" && navigator.canShare(data)) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        // Closing the share menu is not a failure.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    save();
  }

  return (
    <div className="yds" role="dialog" aria-modal="true" aria-label="Story зураг" onClick={onClose}>
      <div className="yds-box" onClick={(event) => event.stopPropagation()}>
        <div className="yds-head">
          Story зураг
          <button type="button" autoFocus onClick={onClose} aria-label="Хаах">
            <X size={20} />
          </button>
        </div>
        <div className="yds-picture" aria-busy={!picture && !failed}>
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture.url} alt={`${line}: ${series.title}`} />
          ) : failed ? (
            <p>Зургийг бэлдэж чадсангүй. Хуудсаа дахин ачаална уу.</p>
          ) : null}
        </div>
        <div className="yds-says" role="group" aria-label="Зураг дээрх үг">
          {LINES.map((entry) => (
            <button key={entry} type="button" aria-pressed={entry === line} onClick={() => setLine(entry)}>
              {entry}
            </button>
          ))}
        </div>
        <div className="yds-actions">
          <button type="button" onClick={share} disabled={!picture}>
            <Share2 size={17} />
            Хуваалцах
          </button>
          <button type="button" onClick={save} disabled={!picture}>
            <Download size={17} />
            Татах
          </button>
        </div>
      </div>
    </div>
  );
}
