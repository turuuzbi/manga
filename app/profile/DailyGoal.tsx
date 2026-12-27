"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

const GOALS = [1, 3, 5, 10];
const DEFAULT_GOAL = 3;
const storageKey = "yume-daily-goal";
const WEEKDAYS = ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"];

/**
 * A number of chapters to read each day, picked by the reader and kept in this
 * browser. `week` holds the last seven days' chapters, oldest first, ending
 * today; `today` is today's day number since 1970.
 */
export function DailyGoal({ week, today }: { week: number[]; today: number }) {
  const [goal, setGoal] = useState(DEFAULT_GOAL);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(storageKey));
      if (GOALS.includes(saved)) setGoal(saved);
    } catch {
      // Keeps the default.
    }
  }, []);

  function pick(value: number) {
    setGoal(value);
    try {
      window.localStorage.setItem(storageKey, String(value));
    } catch {
      // Not remembered for next time.
    }
  }

  const done = week[week.length - 1] ?? 0;
  const length = 2 * Math.PI * 53;
  const share = Math.min(1, done / goal);

  return (
    <div className="ydg">
      <div className="ydg-ring">
        <svg viewBox="0 0 118 118" aria-hidden="true">
          <circle className="is-track" cx="59" cy="59" r="53" />
          {share > 0 ? (
            <circle className="is-value" cx="59" cy="59" r="53" strokeDasharray={`${length * share} ${length}`} />
          ) : null}
        </svg>
        <div>
          <b>
            {done}/{goal}
          </b>
          <span>өнөөдөр</span>
        </div>
      </div>

      <div className="ydg-body">
        <p className="ydg-title">
          {done >= goal
            ? "Өнөөдрийн зорилго биелсэн"
            : `Зорилгодоо хүрэхэд ${goal - done} бүлэг үлдлээ`}
        </p>
        <div className="ydg-picks" role="group" aria-label="Өдөрт унших бүлэг">
          Өдөрт
          {GOALS.map((value) => (
            <button key={value} type="button" aria-pressed={value === goal} onClick={() => pick(value)}>
              {value}
            </button>
          ))}
          бүлэг
        </div>
      </div>

      <div className="ydg-week" aria-label="Сүүлийн долоон өдөр">
        {week.map((count, index) => {
          const day = today - (week.length - 1 - index);
          const met = count >= goal;
          return (
            <div
              key={day}
              className={`${met ? "is-met" : ""}${index === week.length - 1 ? " is-today" : ""}`}
              title={`${count} бүлэг`}
            >
              <i>{met ? <Check size={16} strokeWidth={3} /> : count || ""}</i>
              {/* 1970-01-01 was a Thursday. */}
              {WEEKDAYS[(((day + 3) % 7) + 7) % 7]}
            </div>
          );
        })}
      </div>
    </div>
  );
}
