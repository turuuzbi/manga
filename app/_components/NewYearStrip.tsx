"use client";

import { useEffect, useRef, useState } from "react";

// Every year on Ulaanbaatar time (UTC+8, no daylight saving).
const UB_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** The countdown runs from Dec 26, the greeting to the end of Jan 3. */
const COUNT_FROM_DAY = 26;
const GREET_DAYS = 3;

const STYLES = `
.yny {
  position: relative; overflow: hidden; isolation: isolate;
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 28px;
  min-height: 76px; margin-bottom: 22px; padding: 14px clamp(18px, 3vw, 34px);
  border-radius: 20px; background: #14204a; color: #f7f1e4;
}
.yny canvas { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
.yny-title { font-family: var(--font-display), serif; font-style: italic; font-weight: 700; font-size: clamp(23px, 2.7vw, 31px); line-height: 1.1; }
.yny-title b { color: #f0c66f; font-weight: 700; }
.yny-clock { display: flex; gap: 16px; }
.yny-clock span { display: grid; justify-items: center; min-width: 40px; font-size: 12.5px; color: rgba(247, 241, 228, 0.78); }
.yny-clock b { font-size: 27px; line-height: 1.1; font-weight: 800; color: #f0c66f; font-variant-numeric: tabular-nums lining-nums; }
@media (max-width: 767px) { .yny { margin-top: 14px; } }
@media (max-width: 520px) { .yny-clock { width: 100%; justify-content: space-between; } }
`;

type Phase =
  | { kind: "count"; year: number; until: number }
  | { kind: "greet"; year: number };

function phaseAt(now: number): Phase | null {
  const local = new Date(now + UB_OFFSET_MS);
  const year = local.getUTCFullYear();
  if (local.getUTCMonth() === 11 && local.getUTCDate() >= COUNT_FROM_DAY) {
    return { kind: "count", year: year + 1, until: Date.UTC(year + 1, 0, 1) - UB_OFFSET_MS };
  }
  if (local.getUTCMonth() === 0 && local.getUTCDate() <= GREET_DAYS) {
    return { kind: "greet", year };
  }
  return null;
}

/** Slow fireworks behind the words. Drawn, so there is nothing to download. */
function Fireworks({ busy }: { busy: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const colors = ["#f0c66f", "#e86a7c", "#8fb7f2", "#f7f1e4"];
    type Burst = { x: number; y: number; born: number; color: string; rays: number };
    let bursts: Burst[] = [];
    let next = 0;
    let frame = 0;
    let visible = true;
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    watch.observe(canvas);

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);

      if (now > next) {
        bursts.push({
          x: width * (0.3 + Math.random() * 0.45),
          y: height * (0.15 + Math.random() * 0.6),
          born: now,
          color: colors[Math.floor(Math.random() * colors.length)],
          rays: 14 + Math.floor(Math.random() * 8),
        });
        next = now + (busy ? 420 : 1300);
      }
      bursts = bursts.filter((burst) => now - burst.born < 1900);
      for (const burst of bursts) {
        const age = (now - burst.born) / 1900;
        const reach = 52 * (1 - (1 - age) ** 3);
        context.strokeStyle = burst.color;
        context.globalAlpha = (1 - age) * 0.5;
        context.lineWidth = 1.6;
        context.lineCap = "round";
        for (let ray = 0; ray < burst.rays; ray += 1) {
          const angle = (ray / burst.rays) * Math.PI * 2;
          const drop = age * age * 12;
          context.beginPath();
          context.moveTo(burst.x + Math.cos(angle) * reach * 0.72, burst.y + Math.sin(angle) * reach * 0.72 + drop);
          context.lineTo(burst.x + Math.cos(angle) * reach, burst.y + Math.sin(angle) * reach + drop);
          context.stroke();
        }
      }
      context.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [busy]);

  return <canvas ref={ref} aria-hidden="true" />;
}

/**
 * Counts down to the new year from Dec 26 and wishes readers a happy one until
 * Jan 3, by itself every year. `serverNow` keeps the first paint in step with
 * the server's.
 */
export function NewYearStrip({ serverNow }: { serverNow: number }) {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const phase = phaseAt(now);
  if (!phase) return null;

  if (phase.kind === "greet") {
    return (
      <div className="yny">
        <style>{STYLES}</style>
        <Fireworks busy />
        <p className="yny-title">
          <b>{phase.year}</b> оны мэнд хүргэе!
        </p>
        <p style={{ fontSize: 15 }}>Шинэ онд олон сайхан түүх уншаарай.</p>
      </div>
    );
  }

  const left = Math.max(0, phase.until - now);
  const parts = [
    { value: Math.floor(left / DAY_MS), label: "өдөр" },
    { value: Math.floor(left / 3_600_000) % 24, label: "цаг" },
    { value: Math.floor(left / 60_000) % 60, label: "минут" },
    { value: Math.floor(left / 1000) % 60, label: "секунд" },
  ];

  return (
    <div className="yny">
      <style>{STYLES}</style>
      <Fireworks busy={false} />
      <p className="yny-title">
        <b>{phase.year}</b> он гарахад
      </p>
      <div className="yny-clock" role="timer" aria-label={`${phase.year} он гарахад ${parts[0].value} өдөр ${parts[1].value} цаг`}>
        {parts.map((part) => (
          <span key={part.label} aria-hidden="true">
            <b suppressHydrationWarning>{String(part.value).padStart(2, "0")}</b>
            {part.label}
          </span>
        ))}
      </div>
    </div>
  );
}
