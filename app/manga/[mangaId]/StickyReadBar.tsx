"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";

const READBAR_STYLES = `
.yd-readbar {
  position: fixed; left: 12px; right: 12px; z-index: 80;
  bottom: calc(12px + env(safe-area-inset-bottom, 0px));
  display: flex; align-items: center; gap: 12px;
  padding: 8px 8px 8px 10px; border-radius: 18px;
  background: color-mix(in srgb, var(--home-paper, #fffaf6) 90%, transparent);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--home-line-strong, rgba(0,0,0,0.12));
  box-shadow: 0 18px 40px -20px rgba(40, 10, 30, 0.6);
  transform: translateY(140%); opacity: 0; visibility: hidden;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s, visibility 0.35s;
}
.yd-readbar.is-shown { transform: none; opacity: 1; visibility: visible; }
.yd-readbar img {
  width: 34px; height: 46px; border-radius: 8px; object-fit: cover; flex-shrink: 0;
}
.yd-readbar-title {
  flex: 1; min-width: 0;
  font-family: var(--font-display), serif; font-style: italic; font-weight: 700;
  font-size: 16px; line-height: 1.15; color: var(--home-plum, #3a2433);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.yd-readbar-btn {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  padding: 10px 14px; border-radius: 14px; text-decoration: none;
  font-family: var(--font-body), sans-serif; font-size: 13px; font-weight: 700; color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
}
@media (max-width: 1023.98px) {
  /* Above the phone tab bar, and the round buttons above both. */
  .yd-readbar { bottom: calc(78px + env(safe-area-inset-bottom, 0px)); }
  body:has(.yd-readbar.is-shown) .yume-fab-stack {
    bottom: calc(150px + env(safe-area-inset-bottom, 0px)) !important;
  }
}
@media (min-width: 1024px) {
  .yd-readbar { left: 50%; right: auto; width: 460px; transform: translate(-50%, 140%); }
  .yd-readbar.is-shown { transform: translate(-50%, 0); }
}
`;

/**
 * Once the series header has scrolled away, a small bar with the cover and a
 * read button follows the reader down the page, so the chapter list and the
 * comments never leave them without a way to start (or carry on) reading.
 */
export function StickyReadBar({
  title,
  cover,
  chapterId,
  label,
}: {
  title: string;
  cover: string | null;
  chapterId: string;
  label: string;
}) {
  const [shown, setShown] = useState(false);
  const [mounted, setMounted] = useState(false);
  // In <body> the bar sits outside the page wrapper that defines the theme
  // colours, so it copies the ones it uses from there.
  const [themeVars, setThemeVars] = useState<Record<string, string>>({});

  useEffect(() => {
    setMounted(true);
    const surface = document.querySelector(".yume-surface");
    if (surface) {
      const computed = getComputedStyle(surface);
      const vars: Record<string, string> = {};
      for (const name of ["--home-paper", "--home-plum", "--home-line-strong"]) {
        const value = computed.getPropertyValue(name).trim();
        if (value) vars[name] = value;
      }
      setThemeVars(vars);
    }
    const hero = document.querySelector(".yd-hero");
    if (!hero || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setShown(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0),
      { threshold: 0 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // Drawn straight into <body>, so no animated or layered wrapper on the page
  // can pin it inside itself or paint over it.
  if (!mounted) return null;

  return createPortal(
    <>
      <style>{READBAR_STYLES}</style>
      <div
        className={`yd-readbar${shown ? " is-shown" : ""}`}
        aria-hidden={!shown}
        style={themeVars as React.CSSProperties}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" />
        ) : null}
        <p className="yd-readbar-title">{title}</p>
        <Link
          href={`/reader/${chapterId}`}
          prefetch={false}
          className="yd-readbar-btn"
          tabIndex={shown ? 0 : -1}
        >
          <BookOpen size={15} />
          {label}
          <ChevronRight size={15} />
        </Link>
      </div>
    </>,
    document.body,
  );
}
