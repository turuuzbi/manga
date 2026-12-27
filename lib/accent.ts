/**
 * The site's accent colour, picked by the reader and kept in their browser.
 * Applied as `data-accent` on <html>; app/accents.css holds the colours. The
 * root layout's pre-paint script puts the saved one on before the first frame.
 */
export const ACCENTS = ["rose", "ocean", "forest", "violet", "amber"] as const;

export type Accent = (typeof ACCENTS)[number];

/** "rose" is the site's own look, so it sets no attribute at all. */
export const DEFAULT_ACCENT: Accent = "rose";

export const ACCENT_STORAGE_KEY = "yume-accent";
export const ACCENT_CHANGE_EVENT = "yume-accent-change";

export const ACCENT_META: Record<Accent, { label: string; swatch: string }> = {
  rose: { label: "Сарнай", swatch: "#c8436a" },
  ocean: { label: "Далай", swatch: "#2467a8" },
  forest: { label: "Ой", swatch: "#2c7a56" },
  violet: { label: "Ягаан", swatch: "#7446b0" },
  amber: { label: "Нар", swatch: "#b8620f" },
};

export function readAppliedAccent(): Accent {
  const value = document.documentElement.dataset.accent;
  return (ACCENTS as readonly string[]).includes(value ?? "") ? (value as Accent) : DEFAULT_ACCENT;
}

export function applyAccent(accent: Accent) {
  if (accent === DEFAULT_ACCENT) {
    delete document.documentElement.dataset.accent;
  } else {
    document.documentElement.dataset.accent = accent;
  }
  try {
    window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  } catch {
    // Storage blocked: applies to this page only.
  }
  window.dispatchEvent(new Event(ACCENT_CHANGE_EVENT));
}
