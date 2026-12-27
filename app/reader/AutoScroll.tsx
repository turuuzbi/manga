"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Minus, Pause, Plus } from "lucide-react";

/** Pixels a second for speeds 1–6. */
const SPEEDS = [45, 75, 115, 165, 230, 320];
const DEFAULT_SPEED = 3;
const storageKey = "manga-reader-autoscroll-speed";

function readSavedSpeed(): number {
  try {
    const value = Number(window.localStorage.getItem(storageKey));
    return Number.isInteger(value) && value >= 1 && value <= SPEEDS.length
      ? value
      : DEFAULT_SPEED;
  } catch {
    return DEFAULT_SPEED;
  }
}

/**
 * Hands-free reading for the scroll view: the chapter moves by itself at a
 * speed the reader picks. A finger on the screen holds it still, a tap (the
 * page's own handler) or Escape stops it, and it stops by itself where the
 * pages end. The screen is kept awake meanwhile, since nobody is touching it.
 */
export function AutoScroll({
  endRef,
  onStop,
}: {
  /** The end-of-chapter block. */
  endRef: RefObject<HTMLElement | null>;
  onStop: () => void;
}) {
  const [speed, setSpeed] = useState(readSavedSpeed);
  const speedRef = useRef(speed);
  const stopRef = useRef(onStop);

  useEffect(() => {
    speedRef.current = speed;
    stopRef.current = onStop;
  }, [speed, onStop]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    // Scroll positions are whole pixels on many phones, so the fraction left
    // over is carried to the next frame instead of being lost.
    let carry = 0;
    let held = false;

    const step = (now: number) => {
      const elapsed = Math.min(now - last, 100);
      last = now;

      if (!held && !document.hidden) {
        carry += (SPEEDS[speedRef.current - 1] * elapsed) / 1000;
        const whole = Math.floor(carry);
        if (whole > 0) {
          carry -= whole;
          window.scrollBy(0, whole);
        }
      }

      const end = endRef.current?.getBoundingClientRect().top;
      if (end !== undefined && end <= window.innerHeight * 0.7) {
        stopRef.current();
        return;
      }
      frame = window.requestAnimationFrame(step);
    };

    const hold = () => {
      held = true;
    };
    const release = () => {
      held = false;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") stopRef.current();
    };

    let lock: WakeLockSentinel | null = null;
    let ended = false;
    const keepAwake = async () => {
      if (document.hidden || !("wakeLock" in navigator)) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (ended) void next.release();
        else lock = next;
      } catch {
        // Low battery mode refuses it; reading still works.
      }
    };

    void keepAwake();
    frame = window.requestAnimationFrame(step);
    window.addEventListener("touchstart", hold, { passive: true });
    window.addEventListener("touchend", release);
    window.addEventListener("touchcancel", release);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", keepAwake);

    return () => {
      ended = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("touchstart", hold);
      window.removeEventListener("touchend", release);
      window.removeEventListener("touchcancel", release);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", keepAwake);
      void lock?.release().catch(() => undefined);
    };
  }, [endRef]);

  function change(by: number) {
    const next = Math.min(SPEEDS.length, Math.max(1, speed + by));
    setSpeed(next);
    try {
      window.localStorage.setItem(storageKey, String(next));
    } catch {
      // Not remembered for next time, still used now.
    }
  }

  const round =
    "flex h-11 w-11 items-center justify-center rounded-full text-zinc-100 transition hover:bg-white/10 disabled:opacity-35";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(18px+env(safe-area-inset-bottom,0px))] z-40 flex justify-center">
      <div
        role="group"
        aria-label="Автомат гүйлгэлт"
        className="pointer-events-auto flex items-center rounded-full border border-[#8b6b2d]/60 bg-[#0c0c0e]/90 p-1 shadow-[0_18px_40px_rgba(0,0,0,0.5)] backdrop-blur"
      >
        <button type="button" className={round} onClick={() => change(-1)} disabled={speed === 1} aria-label="Удаашруулах">
          <Minus size={17} />
        </button>
        <span className="min-w-[74px] text-center text-[13px] font-semibold tabular-nums text-zinc-100" aria-live="polite">
          Хурд {speed}
        </span>
        <button
          type="button"
          className={round}
          onClick={() => change(1)}
          disabled={speed === SPEEDS.length}
          aria-label="Хурдасгах"
        >
          <Plus size={17} />
        </button>
        <button
          type="button"
          className="ml-1 flex h-11 items-center gap-2 rounded-full bg-[#e3bd72] pl-4 pr-5 text-[13px] font-bold text-[#21160a] transition hover:bg-[#efcf8f]"
          onClick={onStop}
        >
          <Pause size={15} fill="currentColor" />
          Зогсоох
        </button>
      </div>
    </div>
  );
}
