"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ["J", "K"], label: "Дараагийн, өмнөх хуудас" },
  { keys: ["N", "P"], label: "Дараагийн, өмнөх бүлэг" },
  { keys: ["L"], label: "Бүлгийн жагсаалт" },
  { keys: ["A"], label: "Автоматаар гүйлгэх" },
  { keys: ["S"], label: "Хуудсыг кадрт хадгалах" },
  { keys: ["F"], label: "Бүтэн дэлгэц" },
  { keys: ["H"], label: "Цэсийг нуух, гаргах" },
  { keys: ["?"], label: "Энэ жагсаалт" },
];

/** The reader's keyboard shortcuts, opened with "?" or from the settings. */
export function ShortcutHelp({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Гарын товчлол"
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-[22px] border border-white/10 bg-[#151417] p-5 text-zinc-100 shadow-[0_30px_80px_rgba(0,0,0,0.7)]"
      >
        <div className="flex items-center justify-between">
          <p className="text-[17px] font-bold">Гарын товчлол</p>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Хаах"
            className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        <ul className="mt-3 divide-y divide-white/[0.07]">
          {SHORTCUTS.map(({ keys, label }) => (
            <li key={label} className="flex items-center justify-between gap-4 py-2.5 text-[14.5px]">
              <span className="text-zinc-300">{label}</span>
              <span className="flex shrink-0 gap-1.5">
                {keys.map((key) => (
                  <kbd
                    key={key}
                    className="flex h-7 min-w-7 items-center justify-center rounded-lg border border-white/20 bg-white/[0.07] px-1.5 font-[inherit] text-[13px] font-bold"
                  >
                    {key}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
