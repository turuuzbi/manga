"use client";

import { useState, useTransition } from "react";
import { setChapterReaction } from "@/app/reader/actions";
import {
  REACTION_KINDS,
  REACTION_META,
  type ReactionKindValue,
  type ReactionSummary,
} from "@/lib/reaction-kinds";

/** Emoji reactions at the end of a chapter. One pick per reader. */
export function ChapterReactions({
  chapterId,
  initial,
}: {
  chapterId: string;
  initial: ReactionSummary;
}) {
  const [summary, setSummary] = useState(initial);
  const [pending, startTransition] = useTransition();

  function pick(kind: ReactionKindValue) {
    const previous = summary;
    // Show the change at once; the server's counts replace it when they land.
    const counts = { ...summary.counts };
    if (summary.mine) counts[summary.mine] = Math.max(0, counts[summary.mine] - 1);
    const mine = summary.mine === kind ? null : kind;
    if (mine) counts[mine] += 1;
    setSummary({ counts, mine });

    startTransition(async () => {
      try {
        const fresh = await setChapterReaction(chapterId, kind);
        setSummary(fresh ?? previous);
      } catch {
        setSummary(previous);
      }
    });
  }

  const total = REACTION_KINDS.reduce((sum, kind) => sum + summary.counts[kind], 0);

  return (
    <section className="mx-auto mb-8 max-w-lg" aria-label="Бүлгийн сэтгэгдэл">
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#b69a64]">
        Энэ бүлэг ямар санагдав?
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {REACTION_KINDS.map((kind) => {
          const active = summary.mine === kind;
          const count = summary.counts[kind];
          return (
            <button
              key={kind}
              type="button"
              onClick={() => pick(kind)}
              disabled={pending}
              aria-pressed={active}
              aria-label={`${REACTION_META[kind].label}${count ? `, ${count}` : ""}`}
              title={REACTION_META[kind].label}
              className={`inline-flex min-w-[64px] items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition active:scale-95 disabled:cursor-wait ${
                active
                  ? "border-[#e8637e] bg-[#e8637e]/20 text-white shadow-[0_0_0_3px_rgba(232,99,126,0.18)]"
                  : "border-white/10 bg-white/[0.05] text-zinc-300 hover:border-white/25 hover:bg-white/10"
              }`}
            >
              <span aria-hidden="true" className="text-lg leading-none">
                {REACTION_META[kind].emoji}
              </span>
              <span className="tabular-nums">{count > 0 ? count : ""}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        {total > 0 ? `${total} уншигч сэтгэгдлээ үлдээсэн` : "Анхны сэтгэгдлийг үлдээгээрэй"}
      </p>
    </section>
  );
}
