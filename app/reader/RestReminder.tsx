"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

const storageKey = "manga-reader-rest-seconds";
const TICK_SECONDS = 15;

function readSeconds() {
  try {
    return Number(window.sessionStorage.getItem(storageKey)) || 0;
  } catch {
    return 0;
  }
}

function writeSeconds(value: number) {
  try {
    window.sessionStorage.setItem(storageKey, String(value));
  } catch {
    // Counts within this chapter only.
  }
}

/**
 * Offers a break after the reader's chosen number of minutes. Only time with
 * the chapter on screen counts, and the count carries over from one chapter to
 * the next within a visit.
 */
export function RestReminder({ minutes }: { minutes: number }) {
  const [due, setDue] = useState(false);

  useEffect(() => {
    if (minutes <= 0 || due) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const seconds = readSeconds() + TICK_SECONDS;
      writeSeconds(seconds);
      if (seconds >= minutes * 60) setDue(true);
    }, TICK_SECONDS * 1000);

    return () => window.clearInterval(timer);
  }, [minutes, due]);

  if (!due) return null;

  return (
    <div
      role="alertdialog"
      aria-label="Амрах цаг"
      className="fixed inset-x-3 top-[72px] z-50 mx-auto flex max-w-sm items-center gap-4 rounded-[22px] bg-[#f6e7d2] p-4 pl-5 text-[#33211a] shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
    >
      <Eye size={26} className="shrink-0 text-[#8f1d2e]" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold leading-tight">{minutes} минут уншчихлаа</p>
        <p className="mt-1 text-[13.5px] leading-snug">Цонхоор хараад нүдээ жаахан амраагаарай.</p>
      </div>
      <button
        type="button"
        onClick={() => {
          writeSeconds(0);
          setDue(false);
        }}
        className="shrink-0 rounded-full bg-[#8f1d2e] px-4 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-[#7d1626]"
      >
        За
      </button>
    </div>
  );
}
