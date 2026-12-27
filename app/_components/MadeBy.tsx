"use client";

import { useRef } from "react";
import { ArrowUpRight, Code2, X } from "lucide-react";

const SITES = [
  { label: "Вэб хөгжүүлэлт", note: "Вэбсайт захиалах", host: "turuu-dev.vercel.app" },
  { label: "IELTS хичээл", note: "Ганцаарчилсан хичээл", host: "turuu-ielts.vercel.app" },
  { label: "Портфолио", note: "Миний хийсэн төслүүд", host: "turuu-portfolio.vercel.app" },
];

const STYLES = `
.ymb-btn { display: inline-flex; align-items: center; gap: 5px; min-height: 32px; padding: 0; border: 0; background: none; cursor: pointer; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--home-plum-soft); transition: color 0.2s; }
.ymb-btn:hover { color: var(--home-rose-deep); }
.ymb-btn:focus-visible, .ymb button:focus-visible, .ymb a:focus-visible { outline: 3px solid var(--home-gold); outline-offset: 2px; border-radius: 10px; }
.ymb { width: min(380px, calc(100vw - 28px)); max-height: calc(100dvh - 28px); margin: auto; padding: 24px; border: 0; border-radius: 24px; background: var(--home-paper, #fff); color: var(--home-plum, #2f2a27); font-family: var(--font-body), sans-serif; box-shadow: 0 30px 80px rgba(0, 0, 0, 0.4); }
.ymb::backdrop { background: rgba(14, 9, 12, 0.66); }
.ymb[open] { animation: ymb-in 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
@keyframes ymb-in { from { opacity: 0; transform: translateY(14px); } }
.ymb-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.ymb-head p:first-child { font-size: 22px; font-weight: 800; line-height: 1.2; }
.ymb-head p + p { margin-top: 5px; font-size: 15px; line-height: 1.5; color: var(--home-plum-soft); }
.ymb-close { flex: none; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; margin: -8px -8px 0 0; border: 0; border-radius: 999px; background: none; color: inherit; cursor: pointer; }
.ymb ul { margin: 16px 0 0; padding: 0; list-style: none; }
.ymb li { border-top: 1px solid var(--home-line); }
.ymb li a { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 2px; color: inherit; text-decoration: none; transition: color 0.2s; }
.ymb li a:hover { color: var(--home-rose-deep); }
.ymb li b { display: block; font-size: 16px; font-weight: 700; }
.ymb li span span { display: block; margin-top: 2px; font-size: 13px; color: var(--home-plum-soft); overflow-wrap: anywhere; }
.ymb li svg { flex: none; }
@media (prefers-reduced-motion: reduce) { .ymb[open] { animation: none; } }
`;

/** A small footer button that says who built the site, with links to their pages. */
export function MadeBy() {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <style>{STYLES}</style>
      <button type="button" className="ymb-btn" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Code2 size={15} aria-hidden="true" />
        Хөгжүүлэгч
      </button>
      <dialog
        ref={dialog}
        className="ymb"
        aria-labelledby="ymb-title"
        // A press on the dark part lands on the dialog itself.
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const box = event.currentTarget.getBoundingClientRect();
          const inside =
            event.clientX >= box.left && event.clientX <= box.right &&
            event.clientY >= box.top && event.clientY <= box.bottom;
          if (!inside) event.currentTarget.close();
        }}
      >
        <div className="ymb-head">
          <div>
            <p id="ymb-title">Сайн байна уу, би Төрөө</p>
            <p>Энэ вэбсайтыг би хөгжүүлсэн.</p>
          </div>
          <button type="button" className="ymb-close" aria-label="Хаах" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </div>
        <ul>
          {SITES.map((site) => (
            <li key={site.host}>
              <a href={`https://${site.host}`} target="_blank" rel="noopener">
                <span>
                  <b>{site.label}</b>
                  <span>{site.note}</span>
                  <span>{site.host}</span>
                </span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </dialog>
    </>
  );
}
