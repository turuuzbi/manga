import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MangaTopNav } from "@/app/_components/MangaTopNav";
import { CelestialFrame } from "@/app/_components/CelestialFrame";
import { SectionHeader, YUME_CARD_STYLES } from "@/app/_components/MangaPosterCard";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { FRAME_STYLES } from "@/app/frames/frame-styles";
import { FrameAlbum } from "@/app/frames/FrameAlbum";

export const metadata: Metadata = {
  title: "Миний кадрууд — ЮҮМЭ Орчуулагч",
  description: "Уншиж байхдаа хадгалсан хуудсууд.",
  robots: { index: false },
};

/** The same for everyone: the pages themselves come from the reader's browser. */
export default function FramesPage() {
  return (
    <>
      <style>{YUME_CARD_STYLES}</style>
      <style>{FRAME_STYLES}</style>
      <div className="yume-surface yume-frames relative min-h-screen">
        <CelestialFrame />
        <MangaTopNav />
        <main className="motion-ink-fade relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-8 md:px-8">
          <Link href="/" className="yfr-back">
            <ArrowLeft size={15} />
            Нүүр
          </Link>
          <div className="mt-6">
            <SectionHeader eyebrow="Таны цомог" title="Миний кадрууд" />
          </div>
          <FrameAlbum />
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
