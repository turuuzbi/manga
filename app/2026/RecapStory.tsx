"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Download, RotateCcw, Share2, X } from "lucide-react";
import { CardBack } from "@/app/_components/CardBack";
import { drawShareCard } from "@/app/2026/share-card";
import type { Recap } from "@/lib/recap";
import { RECAP_PATH, RECAP_YEAR } from "@/lib/recap-year";
import { grouped, hourLine, peakIndex, personaFor } from "@/lib/recap-words";
import { thumb } from "@/lib/thumb";

/** Seconds each scene stays up; the bar at the top runs on it. */
const SCENE_SECONDS = 8;

export const RECAP_STYLES = `
.yrc {
  position: relative; min-height: 100vh; min-height: 100dvh;
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-body), sans-serif;
  color: var(--ink); background: var(--field);
  transition: background-color 0.5s, color 0.5s;
  overflow: hidden;
}
.yrc-stage {
  position: relative; width: 100%; height: 100vh; height: 100dvh; max-width: 560px;
  display: flex; flex-direction: column;
  padding: calc(12px + env(safe-area-inset-top, 0px)) 22px calc(22px + env(safe-area-inset-bottom, 0px));
}
.yrc-bars { display: flex; gap: 5px; position: relative; z-index: 4; }
.yrc-bar { flex: 1; height: 4px; border-radius: 4px; overflow: hidden; background: color-mix(in srgb, var(--ink) 28%, transparent); }
.yrc-bar span { display: block; height: 100%; width: 0; background: var(--ink); }
.yrc-bar.is-done span { width: 100%; }
.yrc-bar.is-now span { width: 100%; transform-origin: left; animation: yrc-fill ${SCENE_SECONDS}s linear both; }
.yrc.is-held .yrc-bar.is-now span { animation-play-state: paused; }
.yrc-bar.is-now.is-last span { animation: none; }
.yrc-top { display: flex; align-items: center; justify-content: space-between; min-height: 48px; margin-top: 6px; position: relative; z-index: 4; }
.yrc-brand { font-weight: 700; font-size: 14px; }
.yrc-close { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; margin-right: -10px; border-radius: 999px; color: inherit; }
.yrc-close:hover { background: color-mix(in srgb, var(--ink) 14%, transparent); }
.yrc-zone { position: absolute; top: 80px; bottom: 0; z-index: 2; border: 0; background: none; cursor: pointer; }
.yrc-zone.is-back { left: 0; width: 32%; }
.yrc-zone.is-next { right: 0; width: 68%; }
.yrc-zone:focus-visible { outline: 3px solid var(--ink); outline-offset: -8px; border-radius: 24px; }
.yrc :is(a, button):focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }

.yrc-scene { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: clamp(14px, 3vh, 28px); animation: yrc-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
.yrc-say { font-size: clamp(19px, 2.9vh, 25px); line-height: 1.35; font-weight: 600; max-width: 24ch; text-wrap: balance; }
.yrc-aside { font-size: clamp(15px, 2.1vh, 18px); line-height: 1.55; max-width: 36ch; opacity: 0.88; }
.yrc-huge { font-weight: 800; font-size: clamp(104px, 21vh, 190px); line-height: 0.82; letter-spacing: -0.065em; font-variant-numeric: tabular-nums; }
.yrc-huge.is-long { font-size: clamp(80px, 16vh, 140px); }
.yrc-title { font-family: var(--font-display), serif; font-style: italic; font-weight: 700; font-size: clamp(42px, 7.4vh, 68px); line-height: 0.98; text-wrap: balance; }

.yrc-year { display: grid; grid-template-columns: 1fr 1fr; font-weight: 800; font-size: clamp(190px, 36vh, 330px); line-height: 0.76; letter-spacing: -0.08em; width: fit-content; margin-left: -0.05em; }
.yrc-year span { padding: 0.05em 0.08em 0.05em 0; color: #e3bd72; background-size: cover; background-position: 50% 25%; }
@supports ((background-clip: text) or (-webkit-background-clip: text)) {
  .yrc-year span.has-art { color: transparent; -webkit-text-fill-color: transparent; -webkit-background-clip: text; background-clip: text; }
}

.yrc-top3 { display: grid; grid-template-columns: 1.55fr 1fr; grid-template-rows: 1fr 1fr; gap: 12px; height: min(46vh, 430px); }
.yrc-top3 figure { position: relative; margin: 0; min-height: 0; overflow: hidden; border-radius: 16px; background: rgba(255, 255, 255, 0.12); }
.yrc-top3 figure:first-child { grid-row: span 2; }
.yrc-top3 figure:only-child { grid-column: span 2; }
.yrc-top3 img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; display: block; }
.yrc-top3 figcaption { position: absolute; left: 8px; bottom: 8px; padding: 5px 11px; border-radius: 999px; font-size: 13.5px; font-weight: 700; color: #14362a; background: #f3e2b8; }

.yrc-clock { width: min(100%, 40vh, 340px); align-self: center; display: block; overflow: visible; }
.yrc-months { display: grid; grid-template-columns: repeat(12, 1fr); gap: 6px; align-items: end; height: min(30vh, 260px); }
.yrc-month { display: flex; flex-direction: column; justify-content: flex-end; height: 100%; text-align: center; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; }
.yrc-month i { display: block; min-height: 4px; margin-bottom: 7px; border-radius: 6px 6px 2px 2px; background: color-mix(in srgb, var(--ink) 32%, transparent); transform-origin: bottom; animation: yrc-grow 0.7s 0.15s cubic-bezier(0.22, 1, 0.36, 1) both; }
.yrc-month.is-peak i { background: var(--ink); }

.yrc-persona { position: relative; align-self: center; width: min(74%, 40vh); aspect-ratio: 3 / 4; perspective: 1400px; }
.yrc-persona-in { position: absolute; inset: 0; transform-style: preserve-3d; animation: yrc-turn 1.1s 0.35s cubic-bezier(0.3, 0.9, 0.3, 1) both; }
.yrc-persona-face { position: absolute; inset: 0; border-radius: 20px; overflow: hidden; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 30px 50px -24px rgba(0, 0, 0, 0.7); }
.yrc-persona-face.is-name { transform: rotateY(180deg); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 26px; text-align: center; color: #3a1530; background: #f3e2b8; box-shadow: inset 0 0 0 10px #f3e2b8, inset 0 0 0 12px #a8762a, 0 30px 50px -24px rgba(0, 0, 0, 0.7); }
.yrc-persona-name { font-family: var(--font-display), serif; font-style: italic; font-weight: 700; font-size: clamp(32px, 5.4vh, 48px); line-height: 1; text-wrap: balance; }

.yrc-share { position: relative; z-index: 3; flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; }
.yrc-picture { flex: 0 1 auto; min-height: 0; height: min(64vh, 640px); aspect-ratio: 9 / 16; border-radius: 18px; overflow: hidden; background: rgba(255, 255, 255, 0.12); box-shadow: 0 30px 60px -28px rgba(0, 0, 0, 0.7); }
.yrc-picture img { width: 100%; height: 100%; display: block; }
.yrc-buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.yrc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; min-height: 48px; padding: 0 22px; border-radius: 999px; font: inherit; font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer; color: var(--field); background: var(--ink); border: 2px solid var(--ink); }
.yrc-btn.is-line { color: var(--ink); background: transparent; border-color: color-mix(in srgb, var(--ink) 55%, transparent); }
.yrc-btn:disabled { opacity: 0.55; cursor: progress; }
.yrc-sample { padding: 5px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; color: var(--field); background: var(--ink); }

@keyframes yrc-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes yrc-in { from { opacity: 0; transform: translateY(18px); } }
@keyframes yrc-grow { from { transform: scaleY(0); } }
@keyframes yrc-turn { from { transform: rotateY(0deg); } to { transform: rotateY(180deg); } }
@media (prefers-reduced-motion: reduce) {
  .yrc, .yrc-scene, .yrc-month i { transition: none; animation: none; }
  /* No timer either: scenes move on only when asked. */
  .yrc-bar.is-now span { animation: none; }
  .yrc-persona-in { animation: none; transform: rotateY(180deg); }
}
`;

type Scene = { key: string; field: string; ink: string; body: ReactNode };

function buildScenes(recap: Recap): Scene[] {
  const peakHour = peakIndex(recap.hours);
  const peakMonth = peakIndex(recap.months);
  const persona = personaFor(recap.genre);
  const [first] = recap.topSeries;
  const covers = recap.topSeries.flatMap((series) => (series.coverUrl ? [series.coverUrl] : []));

  const scenes: Scene[] = [
    {
      key: "year",
      field: "#8f1d2e",
      ink: "#fff7ee",
      body: (
        <>
          <div className="yrc-year" aria-label={String(RECAP_YEAR)}>
            {String(RECAP_YEAR)
              .split("")
              .map((digit, index) => {
                const cover = covers.length > 0 ? covers[index % covers.length] : null;
                return (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={cover ? "has-art" : undefined}
                    style={cover ? { backgroundImage: `url("${thumb(cover, 640)}")` } : undefined}
                  >
                    {digit}
                  </span>
                );
              })}
          </div>
          <p className="yrc-say">
            {recap.name ? `${recap.name}, т` : "Т"}аны уншлагын жил ингэж өнгөрчээ
          </p>
        </>
      ),
    },
    {
      key: "chapters",
      field: "#f6e7d2",
      ink: "#7d1626",
      body: (
        <>
          <p className="yrc-say">Та энэ жил</p>
          <p className={`yrc-huge${recap.chapters > 999 ? " is-long" : ""}`}>
            {grouped(recap.chapters)}
          </p>
          <p className="yrc-title">бүлэг уншжээ</p>
          <p className="yrc-aside">
            Нийт {grouped(recap.pages)} хуудас. {recap.days} өдөр, {recap.series} цуврал.
          </p>
        </>
      ),
    },
  ];

  if (first) {
    scenes.push({
      key: "series",
      field: "#14493a",
      ink: "#f3e2b8",
      body: (
        <>
          <p className="yrc-say">Хамгийн их цагийг тань авсан цуврал</p>
          <div className="yrc-top3">
            {recap.topSeries.map((series) => {
              const cover = thumb(series.coverUrl, 640);
              return (
                <figure key={series.id}>
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt={series.title} />
                  ) : null}
                  <figcaption>{series.chapters} бүлэг</figcaption>
                </figure>
              );
            })}
          </div>
          <p className="yrc-title" style={{ fontSize: "clamp(32px, 5.4vh, 50px)" }}>
            {first.title}
          </p>
        </>
      ),
    });
  }

  scenes.push(
    {
      key: "hours",
      field: "#1f2a63",
      ink: "#ffe9c4",
      body: (
        <>
          <HourClock hours={recap.hours} peak={peakHour} />
          <p className="yrc-title">{peakHour} цагт</p>
          <p className="yrc-aside">
            та хамгийн их уншдаг байжээ. {hourLine(peakHour)}
          </p>
        </>
      ),
    },
    {
      key: "months",
      field: "#e3bd72",
      ink: "#4a1c3d",
      body: (
        <>
          <p className="yrc-title">
            {peakMonth + 1}-р сард {grouped(recap.months[peakMonth])} бүлэг
          </p>
          <div className="yrc-months" aria-hidden="true">
            {recap.months.map((value, index) => (
              <span key={index} className={`yrc-month${index === peakMonth ? " is-peak" : ""}`}>
                <i style={{ height: `${(value / Math.max(recap.months[peakMonth], 1)) * 86}%` }} />
                {index + 1}
              </span>
            ))}
          </div>
          <p className="yrc-aside">
            {recap.bestStreak > 1
              ? `Хамгийн урт цуваа тань ${recap.bestStreak} өдөр. Нэг ч өдөр алгасаагүй.`
              : "Хамгийн завгүй, бас хамгийн сайхан сар."}
          </p>
        </>
      ),
    },
    {
      key: "persona",
      field: "#4a1c3d",
      ink: "#fff0e4",
      body: (
        <>
          <div className="yrc-persona">
            <div className="yrc-persona-in">
              <div className="yrc-persona-face">
                <CardBack />
              </div>
              <div className="yrc-persona-face is-name">
                <p className="yrc-persona-name">{persona.name}</p>
                {recap.genre ? (
                  <p style={{ fontSize: 15, fontWeight: 600 }}>{recap.genre}</p>
                ) : null}
              </div>
            </div>
          </div>
          <p className="yrc-say" style={{ alignSelf: "center", textAlign: "center" }}>
            {persona.line}
          </p>
          {recap.topPercent !== null ? (
            <p className="yrc-aside" style={{ alignSelf: "center", textAlign: "center" }}>
              Хамгийн их уншсан {recap.topPercent} хувийн уншигчийн нэг нь та.
            </p>
          ) : null}
        </>
      ),
    },
  );

  return scenes;
}

/** Twenty-four rays, midnight at the top, as long as that hour was busy. */
function HourClock({ hours, peak }: { hours: number[]; peak: number }) {
  const most = Math.max(...hours, 1);

  return (
    <svg className="yrc-clock" viewBox="0 0 300 300" role="img" aria-label={`Хамгийн их уншдаг цаг: ${peak}`}>
      {hours.map((value, hour) => (
        <line
          key={hour}
          x1="150"
          x2="150"
          y1={150 - 52}
          y2={150 - 56 - (value / most) * 84}
          stroke={hour === peak ? "#ff9f7a" : "currentColor"}
          strokeWidth={hour === peak ? 13 : 9}
          strokeLinecap="round"
          opacity={hour === peak ? 1 : 0.55}
          transform={`rotate(${hour * 15} 150 150)`}
        />
      ))}
      <text x="150" y="151" textAnchor="middle" dominantBaseline="middle" fill="currentColor" fontSize="46" fontWeight="800">
        {peak}
      </text>
    </svg>
  );
}

/**
 * The yearly recap as a story: tap right for the next scene, left for the last
 * one, hold to stay. Ends on a picture made in the browser, to share or save.
 */
export function RecapStory({ recap, isSample }: { recap: Recap; isSample: boolean }) {
  const scenes = useMemo(() => buildScenes(recap), [recap]);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const last = scenes.length;
  const isShare = index === last;
  const { field, ink } = isShare ? { field: "#17382d", ink: "#fff7ee" } : scenes[index];

  const next = useCallback(() => setIndex((value) => Math.min(value + 1, last)), [last]);
  const back = useCallback(() => setIndex((value) => Math.max(value - 1, 0)), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") next();
      if (event.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back]);

  // Letting go after a long hold only carries on; it does not turn the scene.
  const pressedAt = useRef(0);
  const unlessHeld = (move: () => void) => () => {
    if (performance.now() - pressedAt.current < 400 || pressedAt.current === 0) move();
    pressedAt.current = 0;
  };
  const hold = {
    onPointerDown: () => {
      pressedAt.current = performance.now();
      setHeld(true);
    },
    onPointerUp: () => setHeld(false),
    onPointerLeave: () => setHeld(false),
    onPointerCancel: () => setHeld(false),
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  };

  return (
    <main
      className={`yrc${held ? " is-held" : ""}`}
      style={{ "--field": field, "--ink": ink } as React.CSSProperties}
    >
      <div className="yrc-stage">
        <div className="yrc-bars" aria-hidden="true">
          {[...scenes.map((scene) => scene.key), "share"].map((key, position) => (
            <span
              key={key}
              className={`yrc-bar${position < index ? " is-done" : ""}${
                position === index ? " is-now" : ""
              }${position === last ? " is-last" : ""}`}
            >
              <span onAnimationEnd={position === index && !isShare ? next : undefined} />
            </span>
          ))}
        </div>

        <div className="yrc-top">
          {isSample ? (
            <span className="yrc-sample">Жишээ</span>
          ) : (
            <span className="yrc-brand">ЮҮМЭ Орчуулагч</span>
          )}
          <Link href="/" className="yrc-close" aria-label="Хаах">
            <X size={24} />
          </Link>
        </div>

        {isShare ? (
          <ShareScene recap={recap} isSample={isSample} onReplay={() => setIndex(0)} />
        ) : (
          <>
            <div key={scenes[index].key} className="yrc-scene" aria-live="polite">
              {scenes[index].body}
            </div>
            <button type="button" className="yrc-zone is-back" aria-label="Өмнөх" onClick={unlessHeld(back)} {...hold} />
            <button type="button" className="yrc-zone is-next" aria-label="Дараах" onClick={unlessHeld(next)} {...hold} />
          </>
        )}
      </div>
    </main>
  );
}

function ShareScene({
  recap,
  isSample,
  onReplay,
}: {
  recap: Recap;
  isSample: boolean;
  onReplay: () => void;
}) {
  const [picture, setPicture] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;

    drawShareCard(recap)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setFailed(true);
          return;
        }
        url = URL.createObjectURL(blob);
        setPicture({
          url,
          file: new File([blob], `yume-${RECAP_YEAR}.png`, { type: "image/png" }),
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [recap]);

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
    <div className="yrc-share">
      <div className="yrc-picture" aria-busy={!picture && !failed}>
        {picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picture.url} alt={`Миний ${RECAP_YEAR}: ${recap.chapters} бүлэг`} />
        ) : failed ? (
          <p style={{ padding: 24 }}>Зургийг бэлдэж чадсангүй. Хуудсаа дахин ачаална уу.</p>
        ) : null}
      </div>
      <div className="yrc-buttons">
        {isSample ? (
          <Link
            href={`/sign-in?redirect_url=${encodeURIComponent(RECAP_PATH)}`}
            className="yrc-btn"
          >
            Нэвтрээд өөрийнхөө жилийг үзэх
          </Link>
        ) : (
          <>
            <button type="button" className="yrc-btn" onClick={share} disabled={!picture}>
              <Share2 size={18} />
              Хуваалцах
            </button>
            <button type="button" className="yrc-btn is-line" onClick={save} disabled={!picture}>
              <Download size={18} />
              Татах
            </button>
          </>
        )}
        <button type="button" className="yrc-btn is-line" onClick={onReplay}>
          <RotateCcw size={17} />
          Дахин үзэх
        </button>
      </div>
    </div>
  );
}
