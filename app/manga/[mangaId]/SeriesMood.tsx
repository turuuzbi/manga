import { PeakLinks } from "@/app/manga/[mangaId]/PeakLinks";
import { REACTION_KINDS, REACTION_META } from "@/lib/reaction-kinds";
import { loadSeriesMood } from "@/lib/series-mood";

/** Fewer than this says more about one reader than about the series. */
const MIN_REACTIONS = 5;

/** "Уншигчдын сэтгэл хөдлөл": the end-of-chapter emoji added up over the series. */
export async function SeriesMood({
  mangaId,
  freeSpendChapterIds,
  freeRemaining,
}: {
  mangaId: string;
  freeSpendChapterIds: ReadonlySet<string>;
  freeRemaining: number;
}) {
  const mood = await loadSeriesMood(mangaId);
  if (mood.total < MIN_REACTIONS) return null;

  const highest = Math.max(...REACTION_KINDS.map((kind) => mood.counts[kind]));
  const rows = [...REACTION_KINDS].sort((left, right) => mood.counts[right] - mood.counts[left]);

  return (
    <section className="yd-panel" aria-labelledby="yd-mood-title">
      <div className="mb-6">
        <h2 id="yd-mood-title" className="yd-section-title">
          Уншигчдын сэтгэл хөдлөл
        </h2>
        <p className="yd-count">{mood.total} хариу үйлдэл</p>
      </div>
      <div className="yd-mood">
        <div className="yd-mood-rows">
          {rows.map((kind) => (
            <div key={kind} className="yd-mood-row">
              <span aria-hidden="true">{REACTION_META[kind].emoji}</span>
              <span>{REACTION_META[kind].label}</span>
              <span className="yd-mood-bar" aria-hidden="true">
                <i style={{ width: `${(mood.counts[kind] / highest) * 100}%` }} />
              </span>
              <b>{mood.counts[kind]}</b>
            </div>
          ))}
        </div>
        {mood.peaks.length > 0 ? (
          <div>
            <h3 className="yd-peaks-title">Хамгийн их сэтгэл хөдөлгөсөн бүлгүүд</h3>
            <PeakLinks
              freeRemaining={freeRemaining}
              peaks={mood.peaks.map(({ kind, ...peak }) => ({
                ...peak,
                emoji: REACTION_META[kind].emoji,
                spendsFreeRead: freeSpendChapterIds.has(peak.chapterId),
              }))}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
