"use client";

import { useEffect, useState } from "react";
import { ArrowUp, Check, Share2 } from "lucide-react";

/** How far down the page the back-to-top button shows up, in pixels. */
const SHOW_TOP_AFTER = 700;

const FLOATING_STYLES = `
.yume-fab-stack {
  position: fixed; z-index: 60;
  right: calc(16px + env(safe-area-inset-right, 0px));
  bottom: calc(18px + env(safe-area-inset-bottom, 0px));
  display: flex; flex-direction: column; align-items: flex-end; gap: 10px;
  pointer-events: none;
}
@media (min-width: 768px) {
  .yume-fab-stack { right: 24px; bottom: 26px; }
}
.yume-fab {
  pointer-events: auto;
  width: 48px; height: 48px; border-radius: 999px;
  display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid color-mix(in srgb, var(--home-gold, #c8a24c) 55%, transparent);
  color: #fff;
  background: linear-gradient(135deg, var(--fill-a, var(--home-rose, #d9587a)), var(--fill-b, var(--home-rose-deep, #b93d61)));
  box-shadow: 0 14px 30px -12px rgba(80, 20, 40, 0.6);
  cursor: pointer;
  transition: transform 0.25s ease, opacity 0.25s ease, visibility 0.25s;
}
html[data-theme="dark"]:not([data-season="christmas"]) .yume-fab {
  background: linear-gradient(135deg, #d9587a, #9d3354);
}
.yume-fab:hover { transform: translateY(-2px); }
.yume-fab:focus-visible { outline: 2px solid var(--home-gold, #c8a24c); outline-offset: 3px; }
.yume-fab.is-quiet {
  width: 42px; height: 42px;
  color: var(--home-plum, #3a2430);
  background: color-mix(in srgb, var(--home-paper, #fff) 88%, transparent);
  border-color: var(--home-line-strong, rgba(200,162,76,0.6));
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.yume-fab.is-hidden { opacity: 0; visibility: hidden; transform: translateY(8px); }
.yume-fab-toast {
  pointer-events: none;
  position: absolute; right: 58px; bottom: 10px;
  white-space: nowrap;
  padding: 7px 12px; border-radius: 999px;
  font-family: var(--font-body), sans-serif; font-size: 12px; font-weight: 600;
  color: #fff; background: rgba(20, 12, 16, 0.86);
}
@media (prefers-reduced-motion: reduce) {
  .yume-fab { transition: none; }
}
@media print { .yume-fab-stack { display: none; } }
`;

/**
 * The round buttons that float in the bottom-right corner: back to the top
 * once the reader is well down a long page, and, on a series page, sharing
 * it. Share opens the phone's own share menu where there is one; elsewhere it
 * copies the page's address.
 */
export function FloatingActions({ shareTitle }: { shareTitle?: string }) {
  const [showTop, setShowTop] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setShowTop(window.scrollY > SHOW_TOP_AFTER);
    };
    const onScroll = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function share() {
    const url = window.location.href.split("#")[0];

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareTitle, url });
        return;
      } catch (error) {
        // Closing the share menu is not a failure.
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Холбоосыг хуулна уу:", url);
    }
  }

  function toTop() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className="yume-fab-stack">
      <style>{FLOATING_STYLES}</style>

      <button
        type="button"
        className={`yume-fab is-quiet${showTop ? "" : " is-hidden"}`}
        onClick={toTop}
        aria-label="Дээш буцах"
        title="Дээш буцах"
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
      >
        <ArrowUp size={18} />
      </button>

      {shareTitle ? (
        <div style={{ position: "relative" }}>
          {copied ? (
            <span className="yume-fab-toast" role="status">
              Холбоос хуулагдлаа
            </span>
          ) : null}
          <button
            type="button"
            className="yume-fab"
            onClick={share}
            aria-label={`«${shareTitle}»-г хуваалцах`}
            title="Хуваалцах"
          >
            {copied ? <Check size={20} /> : <Share2 size={19} />}
          </button>
        </div>
      ) : null}
    </div>
  );
}
