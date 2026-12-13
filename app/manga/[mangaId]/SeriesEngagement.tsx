"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Star } from "lucide-react";
import {
  rateMangaAction,
  toggleBookmarkAction,
} from "@/app/manga/[mangaId]/actions";

function goToSignIn(router: ReturnType<typeof useRouter>) {
  const back =
    typeof window !== "undefined" ? window.location.pathname : "/";
  router.push(`/sign-in?redirect_url=${encodeURIComponent(back)}`);
}

export function SaveSeriesButton({
  mangaId,
  initialSaved,
}: {
  mangaId: string;
  initialSaved: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setError(null);
    const previous = saved;
    setSaved(!previous);

    startTransition(async () => {
      const result = await toggleBookmarkAction(mangaId);

      if (result.needsSignIn) {
        setSaved(previous);
        goToSignIn(router);
        return;
      }

      if (!result.ok) {
        setSaved(previous);
        setError(result.message ?? "Хадгалж чадсангүй.");
        return;
      }

      setSaved(result.saved);
    });
  }

  return (
    <span className="yd-save-wrap">
      <button
        type="button"
        className={`yd-save-btn${saved ? " is-saved" : ""}`}
        aria-pressed={saved}
        disabled={pending}
        onClick={handleClick}
        title={
          saved
            ? "Шинэ бүлэг гарахад мэдэгдэл ирнэ"
            : "Хадгалвал шинэ бүлэг гарахад мэдэгдэл ирнэ"
        }
      >
        {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
        {saved ? "Хадгалсан" : "Хадгалах"}
      </button>
      {error ? (
        <span className="yd-save-error" role="status">
          {error}
        </span>
      ) : null}
    </span>
  );
}

function formatAverage(value: number) {
  return value.toFixed(1).replace(/\.0$/, "");
}

export function RatingStars({
  mangaId,
  initialAverage,
  initialCount,
  initialScore,
}: {
  mangaId: string;
  initialAverage: number;
  initialCount: number;
  initialScore: number | null;
}) {
  const router = useRouter();
  const [average, setAverage] = useState(initialAverage);
  const [count, setCount] = useState(initialCount);
  const [score, setScore] = useState<number | null>(initialScore);
  const [hover, setHover] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const shown = hover ?? score ?? 0;

  function rate(value: number) {
    setMessage(null);
    const previous = score;
    setScore(value);

    startTransition(async () => {
      const result = await rateMangaAction(mangaId, value);

      if (result.needsSignIn) {
        setScore(previous);
        goToSignIn(router);
        return;
      }

      if (!result.ok) {
        setScore(previous);
        setMessage(result.message ?? "Үнэлж чадсангүй.");
        return;
      }

      setAverage(result.average ?? value);
      setCount(result.count ?? count);
      setMessage("Баярлалаа!");
    });
  }

  return (
    <div className="yd-rating">
      <div className="yd-rating-summary">
        <Star size={18} className="yd-rating-icon" aria-hidden="true" />
        {count > 0 ? (
          <>
            <strong>{formatAverage(average)}</strong>
            <span>/ 5 · {count} үнэлгээ</span>
          </>
        ) : (
          <span>Одоохондоо үнэлгээгүй</span>
        )}
      </div>

      <div className="yd-rating-mine">
        <span className="yd-rating-label">
          {score ? "Таны үнэлгээ" : "Үнэлэх"}
        </span>
        <div
          className="yd-rating-stars"
          role="radiogroup"
          aria-label="Цувралыг үнэлэх"
          onMouseLeave={() => setHover(null)}
        >
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={score === value}
              aria-label={`${value} од`}
              disabled={pending}
              className={`yd-star${value <= shown ? " is-on" : ""}`}
              onMouseEnter={() => setHover(value)}
              onFocus={() => setHover(value)}
              onBlur={() => setHover(null)}
              onClick={() => rate(value)}
            >
              <Star size={22} />
            </button>
          ))}
        </div>
        {message ? (
          <span className="yd-rating-note" role="status">
            {message}
          </span>
        ) : null}
      </div>
    </div>
  );
}
