import Link from "next/link";
import {
  MangaPosterCard,
  SectionHeader,
  type MangaSeries,
} from "@/app/_components/MangaPosterCard";
import { BadgeShelf } from "@/app/profile/BadgeShelf";
import type { Badge } from "@/lib/badges";
import type { ReadingStats } from "@/lib/reading-stats";
import { readerTitle } from "@/lib/reader-title";
import { thumb } from "@/lib/thumb";

export const PUBLIC_PROFILE_STYLES = `
.yume-reader { font-family: var(--font-body), sans-serif; color: var(--home-plum); }
.ypr-back { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; color: var(--home-plum-soft); text-decoration: none; }
.ypr-back:hover { color: var(--home-rose-deep); }

/* The covers the reader keeps are the banner; without any it is plain plum. */
.ypr-banner { display: flex; height: 176px; margin-top: 18px; overflow: hidden; border-radius: 24px; background: #4a1c3d; }
.ypr-banner img { flex: 1 1 0; min-width: 0; height: 100%; object-fit: cover; object-position: 50% 25%; filter: brightness(0.72) saturate(1.05); }
@media (max-width: 640px) { .ypr-banner { height: 128px; border-radius: 18px; } .ypr-banner img:nth-child(n + 5) { display: none; } }

.ypr-head { position: relative; display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px 22px; margin-top: -58px; padding: 0 clamp(14px, 3vw, 34px); }
.ypr-avatar {
  flex: none; display: flex; align-items: center; justify-content: center;
  width: 124px; height: 124px; border-radius: 999px; object-fit: cover;
  border: 5px solid var(--home-paper); background: #8f1d2e; color: #fff7ee; font-size: 50px; font-weight: 800;
}
.ypr-who { flex: 1 1 240px; min-width: 0; padding-bottom: 4px; }
.ypr-who h1 { font-family: var(--font-body), sans-serif; font-size: clamp(25px, 3.6vw, 36px); font-weight: 800; line-height: 1.12; overflow-wrap: anywhere; }
.ypr-who p { margin-top: 4px; font-size: 15px; color: var(--home-plum-soft); }
.ypr-who strong { color: var(--home-rose-deep); }

.ypr-facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 28px; border-block: 1px solid var(--home-line-strong); }
.ypr-facts div { padding: 16px 14px 14px; }
.ypr-facts b { display: block; font-size: 27px; font-weight: 800; line-height: 1.1; overflow-wrap: anywhere; }
.ypr-facts b.is-word { font-size: 20px; line-height: 1.35; }
.ypr-facts span { display: block; margin-top: 3px; font-size: 13.5px; color: var(--home-plum-soft); }
@media (min-width: 760px) {
  .ypr-facts { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .ypr-facts div + div { border-left: 1px solid var(--home-line); }
}

.ypr-comments { display: grid; gap: 0 48px; }
@media (min-width: 860px) { .ypr-comments { grid-template-columns: 1fr 1fr; } }
.ypr-comment { padding: 16px 0; border-top: 1px solid var(--home-line); }
.ypr-comment p { font-size: 15.5px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.ypr-comment p.is-hidden { color: var(--home-plum-soft); }
.ypr-comment footer { margin-top: 7px; font-size: 13.5px; color: var(--home-plum-soft); }
.ypr-comment a { font-weight: 700; color: var(--home-rose-deep); text-decoration: none; }
.ypr-comment a:hover { text-decoration: underline; }
.ypr-none { font-size: 15px; color: var(--home-plum-soft); }
`;

export type PublicProfileData = {
  name: string;
  initial: string;
  avatarUrl: string | null;
  joinedLabel: string;
  stats: ReadingStats;
  commentCount: number;
  badges: Badge[];
  saved: MangaSeries[];
  comments: Array<{
    id: string;
    body: string;
    isSpoiler: boolean;
    when: string;
    mangaId: string;
    mangaName: string;
  }>;
};

/** Someone's page as other readers see it. */
export function PublicProfile({ data }: { data: PublicProfileData }) {
  const { stats } = data;
  const earned = data.badges.filter((badge) => badge.earned);
  const covers = data.saved.flatMap((series) => (series.coverUrl ? [series] : [])).slice(0, 7);

  return (
    <>
      <div className="ypr-banner" aria-hidden="true">
        {covers.map((series) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={series.id} src={thumbOf(series.coverUrl)} alt="" />
        ))}
      </div>

      <header className="ypr-head">
        {data.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.avatarUrl} alt="" className="ypr-avatar" />
        ) : (
          <span className="ypr-avatar" aria-hidden="true">
            {data.initial}
          </span>
        )}
        <div className="ypr-who">
          <h1>{data.name}</h1>
          <p>
            <strong>{readerTitle(stats.chaptersRead)}</strong>, {data.joinedLabel}-нд нэгдсэн
          </p>
        </div>
      </header>

      <div className="ypr-facts">
        <div>
          <b>{stats.chaptersRead}</b>
          <span>уншсан бүлэг</span>
        </div>
        <div>
          <b>{stats.currentStreak} өдөр</b>
          <span>дараалан уншиж байна</span>
        </div>
        <div>
          <b>{data.commentCount}</b>
          <span>сэтгэгдэл</span>
        </div>
        <div>
          <b className="is-word">{stats.favouriteGenre ?? "—"}</b>
          <span>дуртай төрөл</span>
        </div>
      </div>

      {earned.length > 0 ? (
        <section className="mt-12">
          <SectionHeader eyebrow="Цуглуулга" title="Авсан тэмдэг" />
          <BadgeShelf badges={earned} />
        </section>
      ) : null}

      {data.saved.length > 0 ? (
        <section className="mt-12">
          <SectionHeader eyebrow="Хадгалсан" title="Дуртай цуврал" />
          <div className="yume-rail">
            {data.saved.map((series) => (
              <MangaPosterCard key={series.id} manga={series} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-12">
        <SectionHeader eyebrow="Яриа" title="Сүүлийн сэтгэгдэл" />
        {data.comments.length === 0 ? (
          <p className="ypr-none">Одоогоор сэтгэгдэл бичээгүй байна.</p>
        ) : (
          <div className="ypr-comments">
            {data.comments.map((comment) => (
              <article key={comment.id} className="ypr-comment">
                {/* No reveal button on this page, so spoilers stay hidden. */}
                <p className={comment.isSpoiler ? "is-hidden" : undefined}>
                  {comment.isSpoiler ? "Спойлертой тул нуусан." : comment.body}
                </p>
                <footer>
                  <Link href={`/manga/${comment.mangaId}`} prefetch={false}>
                    {comment.mangaName}
                  </Link>
                  , {comment.when}
                </footer>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function thumbOf(url: string | undefined) {
  return thumb(url, 384) ?? undefined;
}
