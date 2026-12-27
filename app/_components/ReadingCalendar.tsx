const DAY_MS = 24 * 60 * 60 * 1000;

export const READING_CALENDAR_STYLES = `
.yrh { margin-top: 26px; }
.yrh-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }
.yrh-title { font-size: 15px; font-weight: 700; color: var(--home-plum); }
.yrh-note { font-size: 13px; color: var(--home-plum-soft); }
/* Newest weeks sit on the right; on a phone the older ones scroll off left. */
.yrh-scroll { display: flex; flex-direction: row-reverse; margin-top: 12px; padding-bottom: 6px; overflow-x: auto; scrollbar-width: thin; }
.yrh-grid { display: grid; grid-template-columns: repeat(var(--weeks), minmax(16px, 1fr)); gap: 4px; flex: 1 0 auto; min-width: 100%; }
.yrh-week { display: grid; grid-template-rows: 18px repeat(7, auto); gap: 4px; }
.yrh-month { width: 0; height: 18px; font-size: 12px; line-height: 1; white-space: nowrap; overflow: visible; color: var(--home-plum-soft); }
.yrh-day { min-width: 0; aspect-ratio: 1; border-radius: 5px; background: color-mix(in srgb, var(--home-plum-soft) 15%, transparent); }
@media (max-width: 640px) {
  .yrh-grid { grid-template-columns: repeat(var(--weeks), minmax(9px, 1fr)); gap: 3px; }
  .yrh-week { grid-template-rows: 16px repeat(7, auto); gap: 3px; }
  .yrh-month { font-size: 11px; }
  .yrh-day { border-radius: 3px; }
}
.yrh-day.is-empty { visibility: hidden; }
.yrh-day[data-level="1"] { background: color-mix(in srgb, #c9404f 34%, var(--home-paper)); }
.yrh-day[data-level="2"] { background: color-mix(in srgb, #c9404f 62%, var(--home-paper)); }
.yrh-day[data-level="3"] { background: #c9404f; }
.yrh-day[data-level="4"] { background: #d9a54a; }
`;

function level(count: number) {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 6) return 2;
  if (count <= 14) return 3;
  return 4;
}

/**
 * Half a year of reading, one square a day, a column a week from Monday. The
 * day a chapter counts for is the last time it was opened.
 */
export function ReadingCalendar({
  today,
  calendar,
}: {
  /** Day number (days since 1970-01-01) of the last entry. */
  today: number;
  calendar: number[];
}) {
  const first = today - calendar.length + 1;
  // 1970-01-01 was a Thursday, the fourth day of a week that starts on Monday.
  const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;
  const gridStart = first - weekday(first);
  const weeks = Math.ceil((today - gridStart + 1) / 7);
  const active = calendar.filter((count) => count > 0).length;

  return (
    <div className="yrh">
      <div className="yrh-head">
        <h3 className="yrh-title">Уншлагын хуанли</h3>
        <p className="yrh-note">Сүүлийн хагас жилд {active} өдөр уншсан</p>
      </div>
      <div className="yrh-scroll">
        <div className="yrh-grid" style={{ "--weeks": weeks } as React.CSSProperties}>
          {Array.from({ length: weeks }, (_, week) => {
            const monday = gridStart + week * 7;
            const date = new Date(monday * DAY_MS);
            const isMonthStart = date.getUTCDate() <= 7;

            return (
              <div key={week} className="yrh-week">
                <span className="yrh-month">
                  {isMonthStart ? `${date.getUTCMonth() + 1}-р сар` : ""}
                </span>
                {Array.from({ length: 7 }, (_, row) => {
                  const day = monday + row;
                  if (day < first || day > today) {
                    return <span key={row} className="yrh-day is-empty" />;
                  }
                  const count = calendar[day - first] ?? 0;
                  const when = new Date(day * DAY_MS);
                  return (
                    <span
                      key={row}
                      className="yrh-day"
                      data-level={level(count)}
                      title={`${when.getUTCMonth() + 1}-р сарын ${when.getUTCDate()}: ${count} бүлэг`}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
