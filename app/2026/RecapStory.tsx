"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Download, RotateCcw, Share2, X } from "lucide-react";
import { CardBack } from "@/app/_components/CardBack";
import { drawShareCard } from "@/app/2026/share-card";
import type { Recap } from "@/lib/recap";
import { RECAP_FIRST_MONTH, RECAP_PATH, RECAP_YEAR } from "@/lib/recap-year";
import { grouped, hourLine, peakIndex, personaFor } from "@/lib/recap-words";
import { thumb } from "@/lib/thumb";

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
            {" "}Уншлагыг {RECAP_FIRST_MONTH}-р сараас эхэлж тоолсон.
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
            {recap.months.map((value, index) => index + 1 < RECAP_FIRST_MONTH ? null : (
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
