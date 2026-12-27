"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Keyboard, Maximize, Minimize, Moon, Settings2, Sun, X } from "lucide-react";

export type ReaderMode = "scroll" | "paged";

export type ReaderWidth = "narrow" | "normal" | "full";
export type ReaderBackground = "black" | "gray" | "sepia";
export type ReaderGap = "none" | "small" | "wide";
/** Minutes of reading before a break is offered; "0" is off. */
export type ReaderRest = "0" | "30" | "60" | "90";

export type ReaderPrefs = {
  /** 40–100: below 100 a dark veil sits over the pages. */
  brightness: number;
  /** 0–100: an amber wash over the pages that takes the blue out at night. */
  warmth: number;
  gap: ReaderGap;
  rest: ReaderRest;
  width: ReaderWidth;
  background: ReaderBackground;
};

const DEFAULT_PREFS: ReaderPrefs = {
  brightness: 100,
  warmth: 0,
  gap: "none",
  rest: "0",
  width: "normal",
  background: "black",
};

const storageKey = "manga-reader-prefs";
const changeEvent = "manga-reader-prefs-change";

export const READER_WIDTHS: Record<ReaderWidth, string> = {
  narrow: "36rem",
  normal: "56rem",
  full: "100%",
};

/** Space between pages in the scroll view, in pixels. */
export const READER_GAPS: Record<ReaderGap, number> = { none: 0, small: 12, wide: 40 };

const RESTS: ReaderRest[] = ["0", "30", "60", "90"];

export const READER_BACKGROUNDS: Record<ReaderBackground, string> = {
  black: "#050505",
  gray: "#1f2023",
  sepia: "#2a2118",
};

// Same approach as the scroll/tap choice: the server and the hydrating render
// both use the defaults, then the saved choice applies right after.
let cachedRaw: string | null | undefined;
let cachedPrefs: ReaderPrefs = DEFAULT_PREFS;
let sessionPrefs: ReaderPrefs | null = null;

function parsePrefs(raw: string | null): ReaderPrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const value = JSON.parse(raw) as Partial<ReaderPrefs>;
    const brightness = Number(value.brightness);
    const warmth = Number(value.warmth);
    return {
      brightness: Number.isFinite(brightness)
        ? Math.min(100, Math.max(40, Math.round(brightness)))
        : DEFAULT_PREFS.brightness,
      warmth: Number.isFinite(warmth)
        ? Math.min(100, Math.max(0, Math.round(warmth)))
        : DEFAULT_PREFS.warmth,
      gap: value.gap && value.gap in READER_GAPS ? value.gap : DEFAULT_PREFS.gap,
      rest: value.rest && RESTS.includes(value.rest) ? value.rest : DEFAULT_PREFS.rest,
      width:
        value.width && value.width in READER_WIDTHS
          ? value.width
          : DEFAULT_PREFS.width,
      background:
        value.background && value.background in READER_BACKGROUNDS
          ? value.background
          : DEFAULT_PREFS.background,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function readPrefs(): ReaderPrefs {
  if (sessionPrefs) return sessionPrefs;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    raw = null;
  }
  // useSyncExternalStore needs the same object back while nothing changed.
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPrefs = parsePrefs(raw);
  }
  return cachedPrefs;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

function savePrefs(next: ReaderPrefs) {
  sessionPrefs = next;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Storage blocked: the in-memory copy still applies for this visit.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function useReaderPrefs(): ReaderPrefs {
  return useSyncExternalStore(subscribe, readPrefs, () => DEFAULT_PREFS);
}

/** Dark veil over the pages; sits under the reader's header. */
export function ReaderDimmer({ brightness }: { brightness: number }) {
  if (brightness >= 100) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 bg-black"
      style={{ opacity: (100 - brightness) / 100 }}
    />
  );
}

/** Amber wash over the pages, multiplied so black lines stay black. */
export function ReaderWarmth({ warmth }: { warmth: number }) {
  if (warmth <= 0) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 mix-blend-multiply"
      style={{ backgroundColor: "#ffb35c", opacity: (warmth / 100) * 0.72 }}
    />
  );
}

function subscribeFullscreen(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

/** iPhones have no full screen for pages, so the button stays away there. */
export function toggleFullscreen() {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => undefined);
  } else if (document.fullscreenEnabled) {
    void document.documentElement.requestFullscreen().catch(() => undefined);
  }
}

const GAP_OPTIONS: { value: ReaderGap; label: string }[] = [
  { value: "none", label: "Зайгүй" },
  { value: "small", label: "Бага" },
  { value: "wide", label: "Их" },
];

const REST_OPTIONS: { value: ReaderRest; label: string }[] = [
  { value: "0", label: "Үгүй" },
  { value: "30", label: "30 мин" },
  { value: "60", label: "60 мин" },
  { value: "90", label: "90 мин" },
];

const MODE_OPTIONS: { value: ReaderMode; label: string }[] = [
  { value: "scroll", label: "Доош гүйлгэх" },
  { value: "paged", label: "Дарж эргүүлэх" },
];

const WIDTH_OPTIONS: { value: ReaderWidth; label: string }[] = [
  { value: "narrow", label: "Нарийн" },
  { value: "normal", label: "Дунд" },
  { value: "full", label: "Өргөн" },
];

const BACKGROUND_OPTIONS: { value: ReaderBackground; label: string }[] = [
  { value: "black", label: "Хар" },
  { value: "gray", label: "Саарал" },
  { value: "sepia", label: "Шаргал" },
];

function OptionRow<T extends string>({
  label,
  value,
  options,
  onChange,
  swatches,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  swatches?: Record<T, string>;
}) {
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-[#d9bf8b]">
        {label}
      </p>
      <div
        className={`grid gap-1.5 ${
          { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" }[options.length] ?? "grid-cols-3"
        }`}
        role="radiogroup"
        aria-label={label}
      >
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                active
                  ? "border-[#e7c98a] bg-white/10 text-white"
                  : "border-white/10 text-zinc-300 hover:bg-white/5"
              }`}
            >
              {swatches ? (
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-full border border-white/30"
                  style={{ background: swatches[option.value] }}
                />
              ) : null}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Gear button in the reader header, with a small panel of display choices. */
export function ReaderSettingsButton({
  prefs,
  mode,
  onModeChange,
  onShowShortcuts,
}: {
  prefs: ReaderPrefs;
  mode: ReaderMode;
  onModeChange: (mode: ReaderMode) => void;
  onShowShortcuts: () => void;
}) {
  const [open, setOpen] = useState(false);
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => Boolean(document.fullscreenElement),
    () => false,
  );
  const canFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenEnabled === true,
    () => false,
  );
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const update = (patch: Partial<ReaderPrefs>) => savePrefs({ ...prefs, ...patch });

  return (
    <div ref={wrapRef} className="relative" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Уншигчийн тохиргоо"
        className={`flex h-10 w-10 items-center justify-center rounded-full text-zinc-100 transition hover:bg-white/10 ${
          open ? "bg-white/15" : ""
        }`}
      >
        <Settings2 size={19} />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Уншигчийн тохиргоо"
          className="absolute right-0 top-12 z-50 max-h-[calc(100dvh-76px)] w-[min(320px,calc(100vw-16px))] overflow-y-auto overscroll-contain rounded-2xl border border-[#8b6b2d]/50 bg-[#0c0c0e]/[0.97] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur"
        >
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-white">Тохиргоо</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Хаах"
              className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <OptionRow
              label="Унших хэлбэр"
              value={mode}
              options={MODE_OPTIONS}
              onChange={onModeChange}
            />

            <div>
              <p className="mb-2 flex items-center justify-between text-[13px] font-semibold text-[#d9bf8b]">
                Гэрэлтүүлэг
                <span className="text-zinc-300">{prefs.brightness}%</span>
              </p>
              <div className="flex items-center gap-2 text-zinc-400">
                <Sun size={13} aria-hidden="true" />
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={prefs.brightness}
                  onChange={(event) => update({ brightness: Number(event.target.value) })}
                  aria-label="Гэрэлтүүлэг"
                  className="w-full accent-[#d27d9c]"
                />
                <Sun size={17} aria-hidden="true" />
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center justify-between text-[13px] font-semibold text-[#d9bf8b]">
                Шөнийн дулаан өнгө
                <span className="text-zinc-300">{prefs.warmth > 0 ? `${prefs.warmth}%` : "Унтраалттай"}</span>
              </p>
              <div className="flex items-center gap-2 text-zinc-400">
                <Sun size={15} aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={prefs.warmth}
                  onChange={(event) => update({ warmth: Number(event.target.value) })}
                  aria-label="Шөнийн дулаан өнгө"
                  className="w-full accent-[#e39a4a]"
                />
                <Moon size={15} aria-hidden="true" />
              </div>
            </div>

            <OptionRow
              label="Хуудасны өргөн"
              value={prefs.width}
              options={WIDTH_OPTIONS}
              onChange={(width) => update({ width })}
            />

            {mode === "scroll" ? (
              <OptionRow
                label="Хуудас хоорондын зай"
                value={prefs.gap}
                options={GAP_OPTIONS}
                onChange={(gap) => update({ gap })}
              />
            ) : null}

            <OptionRow
              label="Амрахыг сануулах"
              value={prefs.rest}
              options={REST_OPTIONS}
              onChange={(rest) => update({ rest })}
            />

            <OptionRow
              label="Арын өнгө"
              value={prefs.background}
              options={BACKGROUND_OPTIONS}
              onChange={(background) => update({ background })}
              swatches={READER_BACKGROUNDS}
            />

            <div className="flex flex-wrap gap-2">
              {canFullscreen ? (
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/10 px-3 py-2.5 text-[13px] font-semibold text-zinc-200 transition hover:bg-white/5"
                >
                  {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
                  {isFullscreen ? "Дэлгэц багасгах" : "Бүтэн дэлгэц"}
                </button>
              ) : null}
              {/* Only where there is a real keyboard. */}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onShowShortcuts();
                }}
                className="hidden flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/10 px-3 py-2.5 text-[13px] font-semibold text-zinc-200 transition hover:bg-white/5 pointer-fine:flex"
              >
                <Keyboard size={15} />
                Товчлол
              </button>
            </div>

            <button
              type="button"
              onClick={() => savePrefs(DEFAULT_PREFS)}
              className="self-start text-[13px] font-semibold text-zinc-400 hover:text-white"
            >
              Анхны тохиргоо
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
