"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, RotateCcw } from "lucide-react";
import { CardBack } from "@/app/_components/CardBack";
import {
  STATUS_LABELS,
  formatFontFamily,
  type MangaStatusValue,
} from "@/app/_components/MangaPosterCard";
import { thumb } from "@/lib/thumb";

export type DeckSeries = {
  id: string;
  title: string;
  titleFont: string | null;
  description: string | null;
  status: MangaStatusValue;
  chapterCount: number;
  genres: string[];
  coverUrl: string | null;
};

/** What a reader is in the mood for, and the genres that answer it. */
const MOODS: { label: string; genres: string[] }[] = [
  { label: "Юу ч байсан болно", genres: [] },
  { label: "Инээмээр байна", genres: ["Инээдмийн"] },
  { label: "Ордны явуулга", genres: ["Хаан хатан", "Язгууртан"] },
  { label: "Дахин төрсөн амьдрал", genres: ["Дахин төрөлт"] },
  { label: "Ид шид", genres: ["Ид шид", "Шулам", "Чөтгөр"] },
  { label: "Нууц, гэмт хэрэг", genres: ["Учир битүүлэг", "Гэмт хэрэг", "Нууцлаг"] },
  { label: "Адал явдал", genres: ["Адал явдалт", "Мурим", "Сэлмийн урлаг"] },
];

/** Long enough for the turned cards to be face down again before new ones deal. */
const GATHER_MS = 520;

export const CARD_DRAW_STYLES = `
.ypk-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 13px; font-weight: 600; color: var(--home-plum-soft); text-decoration: none;
}
.ypk-back:hover { color: var(--home-rose-deep); }
.ypk-moods { display: flex; flex-wrap: wrap; gap: 8px; }
.ypk-only {
  display: inline-flex; align-items: center; gap: 9px; margin-top: 16px;
  font-size: 14px; color: var(--home-plum); cursor: pointer;
}
.ypk-only input { width: 18px; height: 18px; accent-color: #b3263a; }

.ypk-table {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(10px, 3vw, 30px); max-width: 720px;
  margin: 34px auto 0; perspective: 1400px;
}
.ypk-card {
  position: relative; aspect-ratio: 3 / 4; padding: 0; border: 0; background: none;
  border-radius: clamp(10px, 2vw, 18px); cursor: pointer;
  transform-style: preserve-3d;
  transition: transform 0.7s cubic-bezier(0.3, 0.9, 0.3, 1), opacity 0.4s;
}
.ypk-card:nth-child(1) { transform: rotate(-3deg); }
.ypk-card:nth-child(3) { transform: rotate(3deg); }
.ypk-card:hover:not(:disabled) { transform: translateY(-12px); }
.ypk-card:focus-visible { outline: 3px solid var(--home-rose-deep); outline-offset: 5px; }
.ypk-card:disabled { cursor: default; }
.ypk-card.is-open { transform: rotateY(180deg); }
.ypk-card.is-left { opacity: 0.38; }
.ypk-card.is-gathering { transform: translateY(16px) scale(0.96); opacity: 0.6; }
.ypk-face {
  position: absolute; inset: 0; overflow: hidden; border-radius: inherit;
  backface-visibility: hidden; -webkit-backface-visibility: hidden;
  box-shadow: 0 22px 40px -22px rgba(40, 10, 30, 0.75);
}
.ypk-front { transform: rotateY(180deg); background: var(--home-paper-2); }
.ypk-front img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ypk-front::after {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  box-shadow: inset 0 0 0 3px #e3bd72; pointer-events: none;
}
.ypk-front-empty { display: flex; height: 100%; align-items: center; justify-content: center; color: var(--home-gold); }

.ypk-prompt { margin-top: 26px; text-align: center; font-size: 15px; color: var(--home-plum-soft); }
.ypk-result { max-width: 640px; margin: 30px auto 0; text-align: center; animation: ink-rise 0.5s 0.35s cubic-bezier(0.22, 1, 0.36, 1) both; }
.ypk-name {
  font-family: var(--font-display), serif; font-weight: 700; font-style: italic;
  font-size: clamp(30px, 6vw, 46px); line-height: 1.04; color: var(--home-plum); text-wrap: balance;
}
.ypk-facts { margin-top: 10px; font-size: 13.5px; color: var(--home-plum-soft); }
.ypk-desc {
  margin: 14px auto 0; font-size: 15px; line-height: 1.7; color: var(--home-plum);
  display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden;
}
.ypk-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 22px; }
.ypk-btn {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 13px 22px; border-radius: 999px; cursor: pointer; text-decoration: none;
  font: inherit; font-size: 14.5px; font-weight: 700;
}
.ypk-btn.is-main { color: #fff; border: 1px solid transparent; background: linear-gradient(135deg, var(--fill-a, #cf4a68), var(--fill-b, #a83350)); }
.ypk-btn.is-quiet { color: var(--home-plum); background: var(--home-paper); border: 1px solid var(--home-line-strong); }
.ypk-btn:focus-visible { outline: 3px solid var(--home-gold); outline-offset: 3px; }
.ypk-none { margin-top: 40px; text-align: center; color: var(--home-plum-soft); }
@media (prefers-reduced-motion: reduce) {
  .ypk-card { transition: none; }
  .ypk-card:hover:not(:disabled) { transform: none; }
  .ypk-result { animation: none; }
}
`;

function shuffled<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

/**
 * Three cards face down; the reader turns one over and gets a series. Nothing
 * is decided until the tap, so the server and the first browser render agree.
 */
export function CardDraw({ deck }: { deck: DeckSeries[] }) {
  const [mood, setMood] = useState(0);
  const [completedOnly, setCompletedOnly] = useState(false);
  const [open, setOpen] = useState<{ slot: number; series: DeckSeries } | null>(null);
  const [gathering, setGathering] = useState(false);
  // Drawn in this visit: not offered again until the pile runs out.
  const seen = useRef<Set<string>>(new Set());
  const timer = useRef<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const pile = useMemo(() => {
    const wanted = MOODS[mood].genres;
    return deck.filter(
      (series) =>
        (wanted.length === 0 || series.genres.some((name) => wanted.includes(name))) &&
        (!completedOnly || series.status === "COMPLETED" || series.status === "ONESHOT"),
    );
  }, [deck, mood, completedOnly]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    if (open) resultRef.current?.focus({ preventScroll: true });
  }, [open]);

  function gather() {
    if (!open) return;
    setOpen(null);
    setGathering(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setGathering(false), GATHER_MS);
  }

  function draw(slot: number) {
    if (open || gathering || pile.length === 0) return;
    let fresh = pile.filter((series) => !seen.current.has(series.id));
    if (fresh.length === 0) {
      for (const series of pile) seen.current.delete(series.id);
      fresh = pile;
    }
    const series = shuffled(fresh)[0];
    seen.current.add(series.id);
    setOpen({ slot, series });
  }

  return (
    <div>
      <div className="ypk-moods" role="group" aria-label="Ямар зүйл уншмаар байна?">
        {MOODS.map((entry, index) => (
          <button
            key={entry.label}
            type="button"
            className={`yume-pill${index === mood ? " active" : ""}`}
            aria-pressed={index === mood}
            onClick={() => {
              setMood(index);
              gather();
            }}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <label className="ypk-only">
        <input
          type="checkbox"
          checked={completedOnly}
          onChange={(event) => {
            setCompletedOnly(event.target.checked);
            gather();
          }}
        />
        Зөвхөн дууссан цуврал
      </label>

      {pile.length === 0 ? (
        <p className="ypk-none">Ийм цуврал одоогоор алга. Өөр сонголт хийгээд үзээрэй.</p>
      ) : (
        <>
          <div className="ypk-table">
            {[0, 1, 2].map((slot) => {
              const isOpen = open?.slot === slot;
              const cover = isOpen ? thumb(open.series.coverUrl, 640) : null;
              return (
                <button
                  key={slot}
                  type="button"
                  className={`ypk-card${isOpen ? " is-open" : ""}${
                    open && !isOpen ? " is-left" : ""
                  }${gathering ? " is-gathering" : ""}`}
                  onClick={() => draw(slot)}
                  disabled={Boolean(open) || gathering}
                  aria-label={isOpen ? open.series.title : `${slot + 1}-р хөзөр`}
                >
                  <span className="ypk-face">
                    <CardBack />
                  </span>
                  <span className="ypk-face ypk-front">
                    {isOpen && cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" />
                    ) : isOpen ? (
                      <span className="ypk-front-empty">
                        <BookOpen size={34} />
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          {open ? (
            <div ref={resultRef} tabIndex={-1} className="ypk-result" style={{ outline: "none" }}>
              <h2
                className="ypk-name"
                style={
                  open.series.titleFont
                    ? { fontFamily: formatFontFamily(open.series.titleFont) }
                    : undefined
                }
              >
                {open.series.title}
              </h2>
              <p className="ypk-facts">
                {STATUS_LABELS[open.series.status]}, {open.series.chapterCount} бүлэг.{" "}
                {open.series.genres.slice(0, 4).join(", ")}
              </p>
              {open.series.description ? (
                <p className="ypk-desc">{open.series.description}</p>
              ) : null}
              <div className="ypk-actions">
                <Link
                  href={`/manga/${open.series.id}`}
                  prefetch={false}
                  className="ypk-btn is-main"
                >
                  <BookOpen size={16} />
                  Энийг уншъя
                </Link>
                <button type="button" className="ypk-btn is-quiet" onClick={gather}>
                  <RotateCcw size={15} />
                  Дахин татах
                </button>
              </div>
            </div>
          ) : (
            <p className="ypk-prompt">Нэг хөзөр сонгоод эргүүлээрэй</p>
          )}
        </>
      )}
    </div>
  );
}
