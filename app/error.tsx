"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Home, RotateCcw } from "lucide-react";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { LOST_STYLES } from "@/app/_components/lost-styles";

/**
 * Shown when a page fails to render, in place of the browser's blank error.
 * "Дахин оролдох" re-runs the page; most failures are a moment's database
 * wake-up and pass on the second try.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <style>{LOST_STYLES}</style>
      <div className="yume-surface relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav />
        <main
          className="motion-ink-fade relative mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8"
          style={{ zIndex: 1 }}
        >
          <section className="yume-lost">
            <p className="yume-lost-code" aria-hidden="true">
              ⁂
            </p>
            <h1 className="yume-lost-title">Түр алдаа гарлаа</h1>
            <p className="yume-lost-text">
              Хуудсыг ачаалах үед асуудал гарлаа. Дахин оролдоод үзээрэй, ихэвчлэн
              хоёр дахь удаад нээгддэг.
            </p>
            <div className="yume-lost-actions">
              <button type="button" onClick={reset} className="yume-lost-btn is-primary">
                <RotateCcw size={15} /> Дахин оролдох
              </button>
              <Link href="/" className="yume-lost-btn">
                <Home size={15} /> Нүүр хуудас
              </Link>
            </div>
            {error.digest ? (
              <p className="yume-lost-text" style={{ fontSize: 12, opacity: 0.7 }}>
                Код: {error.digest}
              </p>
            ) : null}
          </section>
        </main>
      </div>
    </>
  );
}
