import type { Metadata } from "next";
import Link from "next/link";
import { ensureDbUser } from "@/lib/auth";
import { getUserDisplayName } from "@/lib/community";
import { RECAP_MIN_CHAPTERS, loadRecap, loadSampleRecap } from "@/lib/recap";
import { RECAP_PATH, RECAP_YEAR } from "@/lib/recap-year";
import { RecapStory } from "@/app/2026/RecapStory";
import { RECAP_STYLES } from "@/app/2026/recap-styles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Миний ${RECAP_YEAR} — ЮҮМЭ Орчуулагч`,
  description: `${RECAP_YEAR} онд хэдэн бүлэг уншсан, аль цувралд хамгийн удаан саатсанаа хараарай.`,
  alternates: { canonical: RECAP_PATH },
};

export default async function YearRecapPage() {
  const user = await ensureDbUser();
  const recap = user
    ? await loadRecap({ id: user.id, name: getUserDisplayName(user) })
    : await loadSampleRecap();

  return (
    <>
      <style>{RECAP_STYLES}</style>
      {recap.chapters < RECAP_MIN_CHAPTERS ? (
        <main
          className="yrc"
          style={{ "--field": "#8f1d2e", "--ink": "#fff7ee" } as React.CSSProperties}
        >
          <div className="yrc-stage" style={{ justifyContent: "center", gap: 20 }}>
            <p className="yrc-title">Таны {RECAP_YEAR} он хараахан хоосон байна</p>
            <p className="yrc-aside">
              Гурван бүлэг уншмагц жилийн тойм тань энд бэлэн болно.
            </p>
            <div className="yrc-buttons" style={{ justifyContent: "flex-start" }}>
              <Link href="/manga" className="yrc-btn">
                Цуврал сонгох
              </Link>
              <Link href="/pick" className="yrc-btn is-line">
                Хөзөр татах
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <RecapStory recap={recap} isSample={!user} />
      )}
    </>
  );
}
