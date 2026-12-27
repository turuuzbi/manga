"use client";

import { useSyncExternalStore } from "react";
import {
  ACCENTS,
  ACCENT_CHANGE_EVENT,
  ACCENT_META,
  DEFAULT_ACCENT,
  applyAccent,
  readAppliedAccent,
} from "@/lib/accent";

function subscribe(onChange: () => void) {
  window.addEventListener(ACCENT_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(ACCENT_CHANGE_EVENT, onChange);
}

/** Five swatches in the footer that recolour the site for this reader. */
export function AccentPicker() {
  const current = useSyncExternalStore(subscribe, readAppliedAccent, () => DEFAULT_ACCENT);

  return (
    <div className="yac" role="group" aria-label="Сайтын өнгө">
      <span>Өнгө</span>
      {ACCENTS.map((accent) => (
        <button
          key={accent}
          type="button"
          aria-pressed={accent === current}
          aria-label={ACCENT_META[accent].label}
          title={ACCENT_META[accent].label}
          onClick={() => applyAccent(accent)}
        >
          <i style={{ background: ACCENT_META[accent].swatch }} />
        </button>
      ))}
    </div>
  );
}
