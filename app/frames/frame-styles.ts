export const FRAME_STYLES = `
.yume-frames { font-family: var(--font-body), sans-serif; }
.yfr-back {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 14px; font-weight: 600; color: var(--home-plum-soft); text-decoration: none;
}
.yfr-back:hover { color: var(--home-rose-deep); }
.yfr-note { margin: -8px 0 24px; max-width: 62ch; font-size: 14px; line-height: 1.6; color: var(--home-plum-soft); }

/* Columns, not a grid: pages keep their own shapes, like prints on a wall. */
.yfr-wall { columns: 2; column-gap: 12px; }
@media (min-width: 700px) { .yfr-wall { columns: 3; column-gap: 18px; } }
@media (min-width: 1024px) { .yfr-wall { columns: 4; } }
.yfr-print {
  display: block; width: 100%; margin: 0 0 14px; padding: 7px 7px 0; break-inside: avoid;
  border: 0; border-radius: 4px; cursor: pointer; text-align: left; font: inherit;
  background: #fffdf8; color: #3a2a2c;
  box-shadow: 0 1px 2px rgba(40, 20, 20, 0.2), 0 16px 30px -18px rgba(40, 20, 20, 0.5);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
@media (min-width: 700px) { .yfr-print { margin-bottom: 18px; } }
.yfr-print:hover { transform: translateY(-4px) rotate(-0.6deg); }
.yfr-print:focus-visible { outline: 3px solid var(--home-gold); outline-offset: 3px; }
.yfr-print img { display: block; width: 100%; object-fit: cover; background: #1a1a1d; }
.yfr-caption { display: block; padding: 9px 4px 11px; font-size: 13px; line-height: 1.35; }
.yfr-caption strong { display: block; font-weight: 700; }
.yfr-caption span { color: #7a6467; }

.yfr-empty { padding: 56px 20px; text-align: center; border-radius: 20px; border: 1px dashed var(--home-line-strong); color: var(--home-plum-soft); }
.yfr-empty p + p { margin-top: 8px; font-size: 14px; }
.yfr-empty .yume-pill { margin-top: 20px; font-size: 14px; padding: 11px 22px; }

.yfr-view { position: fixed; inset: 0; z-index: 90; display: flex; flex-direction: column; background: rgba(12, 9, 11, 0.95); color: #fff7ee; }
.yfr-view-scroll { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; }
.yfr-view-scroll img { display: block; width: min(100%, 720px); height: auto; margin: 0 auto; }
.yfr-view-bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; justify-content: space-between;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); border-top: 1px solid rgba(255, 255, 255, 0.12);
}
.yfr-view-title { min-width: 0; flex: 1 1 180px; font-size: 14px; line-height: 1.35; }
.yfr-view-title strong { display: block; font-size: 15px; }
.yfr-view-actions { display: flex; gap: 8px; }
.yfr-view-actions :is(a, button) {
  display: inline-flex; align-items: center; gap: 7px; min-height: 44px; padding: 0 16px; border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.28); background: none; color: inherit;
  font: inherit; font-size: 14px; font-weight: 700; text-decoration: none; cursor: pointer;
}
.yfr-view-actions a { background: #e3bd72; border-color: transparent; color: #2c1a0c; }
.yfr-view-actions :is(a, button):focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .yfr-print { transition: none; } }
`;
