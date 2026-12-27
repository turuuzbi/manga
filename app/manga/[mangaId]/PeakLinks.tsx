"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FreeReadConfirm, isModifiedClick } from "@/app/_components/FreeReadConfirm";

export type PeakLink = {
  chapterId: string;
  chapterNumber: number;
  total: number;
  emoji: string;
  /** Opening it would spend one of today's free unlocks. */
  spendsFreeRead: boolean;
};

/** Links to the chapters readers reacted to most, asking before a free unlock is spent. */
export function PeakLinks({ peaks, freeRemaining }: { peaks: PeakLink[]; freeRemaining: number }) {
  const [confirming, setConfirming] = useState<PeakLink | null>(null);
  const router = useRouter();

  return (
    <>
      {peaks.map((peak) => (
        <Link
          key={peak.chapterId}
          href={`/reader/${peak.chapterId}`}
          prefetch={false}
          className="yd-peak"
          onClick={(event) => {
            if (!peak.spendsFreeRead || freeRemaining <= 0 || isModifiedClick(event)) return;
            event.preventDefault();
            setConfirming(peak);
          }}
        >
          <span aria-hidden="true">{peak.emoji}</span>
          Бүлэг {peak.chapterNumber}
          <small>{peak.total} хариу</small>
        </Link>
      ))}
      <FreeReadConfirm
        chapterNumber={confirming?.chapterNumber ?? null}
        remaining={freeRemaining}
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const target = confirming;
          setConfirming(null);
          if (target) router.push(`/reader/${target.chapterId}`);
        }}
      />
    </>
  );
}
