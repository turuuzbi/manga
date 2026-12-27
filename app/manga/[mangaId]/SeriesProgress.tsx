/** Seconds a reader spends on one page, on average. */
const SECONDS_PER_PAGE = 5;

function readingTime(pages: number) {
  const minutes = Math.max(1, Math.round((pages * SECONDS_PER_PAGE) / 60));
  if (minutes < 60) return `${minutes} минут`;
  const hours = Math.round(minutes / 30) / 2;
  return hours < 10 && !Number.isInteger(hours)
    ? `${Math.floor(hours)} цаг хагас`
    : `${Math.round(hours)} цаг`;
}

/** How far into the series the reader is and how much reading is left. */
export function SeriesProgress({
  chapters,
}: {
  chapters: Array<{ isRead: boolean; pageCount: number }>;
}) {
  if (chapters.length === 0) return null;

  const read = chapters.filter((chapter) => chapter.isRead).length;
  const left = chapters.length - read;
  const pagesLeft = chapters.reduce(
    (sum, chapter) => sum + (chapter.isRead ? 0 : chapter.pageCount),
    0,
  );

  if (read === 0) {
    return pagesLeft > 0 ? (
      <div className="yd-progress">
        <p className="yd-progress-sub" style={{ margin: 0 }}>
          Эхнээс нь дуустал уншихад ойролцоогоор {readingTime(pagesLeft)} орно.
        </p>
      </div>
    ) : null;
  }

  // Never a full circle while something is left.
  const percent = left === 0 ? 100 : Math.min(99, Math.max(1, Math.round((read / chapters.length) * 100)));
  const length = 2 * Math.PI * 38;

  return (
    <div className="yd-progress">
      <div className="yd-ring">
        <svg viewBox="0 0 84 84" aria-hidden="true">
          <circle className="is-track" cx="42" cy="42" r="38" />
          <circle
            className="is-value"
            cx="42"
            cy="42"
            r="38"
            strokeDasharray={`${(length * percent) / 100} ${length}`}
          />
        </svg>
        <span>{percent}%</span>
      </div>
      <div>
        <p className="yd-progress-main">
          {chapters.length} бүлгээс {read}-г нь уншжээ
        </p>
        <p className="yd-progress-sub">
          {left === 0
            ? "Гарсан бүх бүлгийг дуусгасан байна."
            : `Үлдсэн ${left} бүлгийг уншихад ойролцоогоор ${readingTime(pagesLeft)} орно.`}
        </p>
      </div>
    </div>
  );
}
