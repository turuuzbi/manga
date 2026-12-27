import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookMarked, BookOpen, CheckCircle2, ChevronRight } from "lucide-react";
import { ensureDbUser } from "@/lib/auth";
import { premiumDaysRemaining } from "@/lib/plans";
import { loadReaderLibrary, type LibraryEntry } from "@/lib/library";
import { thumb } from "@/lib/thumb";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import {
  STATUS_LABELS,
  SectionHeader,
  YUME_CARD_STYLES,
  type MangaStatusValue,
} from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Миний сан — ЮҮМЭ Орчуулагч",
  robots: { index: false },
};

type Tab = "reading" | "saved" | "finished";

const TABS: { value: Tab; label: string; empty: string }[] = [
  {
    value: "reading",
    label: "Уншиж байгаа",
    empty: "Уншиж эхэлсэн цуврал энд харагдана.",
  },
  {
    value: "saved",
    label: "Хадгалсан",
    empty: "Цувралын хуудсан дээрх «Хадгалах» товчоор цуврал нэмээрэй.",
  },
  {
    value: "finished",
    label: "Дуусгасан",
    empty: "Гарсан бүх бүлгийг уншсан цуврал энд харагдана.",
  },
];

const SHELF_STYLES = `
.yume-shelf { font-family: var(--font-body), sans-serif; }
.yume-shelf .ysh-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-label), serif;
  font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase;
  color: var(--home-plum-soft); text-decoration: none;
}
.yume-shelf .ysh-back:hover { color: var(--home-rose-deep); }
.yume-shelf .ysh-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 28px; }
.yume-shelf .ysh-count {
  display: inline-block; margin-left: 6px; min-width: 20px;
  padding: 1px 7px; border-radius: 999px; font-size: 10px;
  background: color-mix(in srgb, var(--home-rose) 16%, transparent);
}
.yume-shelf .yume-pill.active .ysh-count { background: rgba(255, 255, 255, 0.25); }
.yume-shelf .ysh-grid {
  display: grid; gap: 14px;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
.yume-shelf .ysh-card {
  display: flex; gap: 14px; align-items: stretch;
  padding: 12px; border-radius: 18px;
  border: 1px solid var(--home-line);
  background: var(--home-paper);
  color: var(--home-plum); text-decoration: none;
  transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
}
.yume-shelf .ysh-card:hover {
  transform: translateY(-2px); border-color: var(--home-rose);
  box-shadow: 0 16px 30px -20px var(--home-rose-deep);
}
.yume-shelf .ysh-cover {
  position: relative; flex: none; width: 76px; aspect-ratio: 3 / 4;
  border-radius: 12px; overflow: hidden; background: var(--home-paper-2);
}
.yume-shelf .ysh-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.yume-shelf .ysh-new {
  position: absolute; top: 5px; left: 5px;
  font-family: var(--font-label), serif; font-size: 8.5px; letter-spacing: 0.08em;
  padding: 2px 6px; border-radius: 999px; color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
}
.yume-shelf .ysh-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 6px; }
.yume-shelf .ysh-status {
  font-family: var(--font-label), serif; font-size: 10px; letter-spacing: 0.14em;
  text-transform: uppercase; color: var(--home-gold);
}
.yume-shelf .ysh-title {
  font-family: var(--font-display), serif; font-weight: 700;
  font-size: 19px; line-height: 1.15; margin: 0;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.yume-shelf .ysh-bar {
  height: 6px; border-radius: 999px; overflow: hidden;
  background: color-mix(in srgb, var(--home-plum-soft) 20%, transparent);
}
.yume-shelf .ysh-bar span {
  display: block; height: 100%; border-radius: inherit;
  background: linear-gradient(90deg, var(--home-gold), #e8637e);
}
.yume-shelf .ysh-meta { font-size: 12px; color: var(--home-plum-soft); }
.yume-shelf .ysh-go {
  margin-top: auto; display: inline-flex; align-items: center; gap: 4px;
  font-family: var(--font-label), serif; font-size: 11px; letter-spacing: 0.14em;
  text-transform: uppercase; color: var(--home-rose-deep);
}
.yume-shelf .ysh-empty {
  padding: 40px 20px; text-align: center; border-radius: 18px;
  border: 1px dashed var(--home-line-strong); color: var(--home-plum-soft);
}
.yume-shelf .ysh-empty a { color: var(--home-rose-deep); }
@media (prefers-reduced-motion: reduce) {
  .yume-shelf .ysh-card, .yume-shelf .ysh-card:hover { transition: none; transform: none; }
}
`;

function ShelfCard({ entry, tab }: { entry: LibraryEntry; tab: Tab }) {
  const percent =
    entry.publishedCount > 0
      ? Math.round((entry.readCount / entry.publishedCount) * 100)
      : 0;
  const cover = thumb(entry.coverUrl, 256);
  const started = entry.readCount > 0;
  const href =
    tab === "finished"
      ? `/manga/${entry.id}`
      : started && entry.lastChapterId
        ? `/reader/${entry.lastChapterId}`
        : `/manga/${entry.id}`;
  const action =
    tab === "finished"
      ? "Цуврал руу"
      : started && entry.lastChapterNumber !== null
        ? `Бүлэг ${entry.lastChapterNumber}-с үргэлжлүүлэх`
        : "Уншиж эхлэх";

  return (
    <Link href={href} prefetch={false} className="ysh-card">
      <span className="ysh-cover">
        {cover ? <img src={cover} alt="" loading="lazy" /> : null}
        {entry.newSinceRead > 0 ? (
          <span className="ysh-new">+{entry.newSinceRead} шинэ</span>
        ) : null}
      </span>
      <span className="ysh-body">
        <span className="ysh-status">
          {STATUS_LABELS[entry.status as MangaStatusValue] ?? entry.status}
        </span>
        <h3 className="ysh-title">{entry.title}</h3>
        <span
          className="ysh-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Уншсан хувь"
        >
          <span style={{ width: `${percent}%` }} />
        </span>
        <span className="ysh-meta">
          {entry.readCount} / {entry.publishedCount} бүлэг · {percent}%
        </span>
        <span className="ysh-go">
          {action}
          <ChevronRight size={13} />
        </span>
      </span>
    </Link>
  );
}

export default async function ReaderLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await ensureDbUser();

  if (!user) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent("/library")}`);
  }

  const params = await searchParams;
  const library = await loadReaderLibrary(user.id);
  const requested = TABS.find((entry) => entry.value === params.tab)?.value;
  // With no tab picked, open on whichever shelf has something on it.
  const tab: Tab =
    requested ??
    (library.reading.length > 0
      ? "reading"
      : library.saved.length > 0
        ? "saved"
        : "reading");
  const entries = library[tab];
  const current = TABS.find((entry) => entry.value === tab)!;
  const icon =
    tab === "saved" ? <BookMarked size={18} /> : tab === "finished" ? <CheckCircle2 size={18} /> : <BookOpen size={18} />;

  return (
    <>
      <style>{YUME_CARD_STYLES}</style>
      <style>{SHELF_STYLES}</style>

      <div className="yume-surface yume-shelf relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav
          isAdmin={user.role === "ADMIN"}
          premiumDaysLeft={premiumDaysRemaining(user)}
        />

        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/" className="motion-ink-up ysh-back">
            <ArrowLeft size={15} />
            Нүүр
          </Link>

          <div className="motion-ink-up mt-6">
            <SectionHeader eyebrow="Таны цуглуулга" title="Миний сан" />
          </div>

          <nav className="motion-ink-up ysh-tabs" aria-label="Миний сангийн хэсэг">
            {TABS.map((entry) => (
              <Link
                key={entry.value}
                href={`/library?tab=${entry.value}`}
                className={`yume-pill${entry.value === tab ? " active" : ""}`}
                aria-current={entry.value === tab ? "page" : undefined}
              >
                {entry.label}
                <span className="ysh-count">{library[entry.value].length}</span>
              </Link>
            ))}
          </nav>

          {entries.length === 0 ? (
            <div className="motion-ink-up ysh-empty">
              <p style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                {icon}
                {current.empty}
              </p>
              <p style={{ marginTop: 10 }}>
                <Link href="/manga">Сан руу очих</Link>
              </p>
            </div>
          ) : (
            <div className="motion-ink-up ysh-grid">
              {entries.map((entry) => (
                <ShelfCard key={entry.id} entry={entry} tab={tab} />
              ))}
            </div>
          )}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
