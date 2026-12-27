/** Kept out of the client file: a server page cannot read a string from one. */
export const DAILY_GOAL_STYLES = `
.ydg { display: flex; flex-wrap: wrap; align-items: center; gap: 22px 36px; margin-top: 26px; padding: 22px clamp(18px, 3vw, 30px); border-radius: 22px; background: var(--home-plum); color: var(--home-paper); }
.ydg-ring { position: relative; flex: none; width: 118px; height: 118px; }
.ydg-ring svg { display: block; width: 100%; height: 100%; transform: rotate(-90deg); }
.ydg-ring circle { fill: none; stroke-width: 11; }
.ydg-ring .is-track { stroke: color-mix(in srgb, var(--home-paper) 20%, transparent); }
.ydg-ring .is-value { stroke: #e3a63f; stroke-linecap: round; transition: stroke-dasharray 0.6s cubic-bezier(0.22, 1, 0.36, 1); }
.ydg-ring div { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; }
.ydg-ring b { font-size: 31px; font-weight: 800; line-height: 1; }
.ydg-ring span { margin-top: 3px; font-size: 13px; opacity: 0.85; }
.ydg-body { flex: 1 1 260px; min-width: 0; }
.ydg-title { font-size: 19px; font-weight: 700; line-height: 1.3; }
.ydg-picks { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin-top: 13px; font-size: 14px; }
.ydg-picks button { min-width: 44px; height: 40px; border-radius: 12px; cursor: pointer; border: 1px solid color-mix(in srgb, var(--home-paper) 38%, transparent); background: none; color: inherit; font: inherit; font-weight: 700; }
.ydg-picks button[aria-pressed="true"] { background: var(--home-paper); border-color: transparent; color: var(--home-plum); }
.ydg-picks button:focus-visible { outline: 3px solid #e3a63f; outline-offset: 2px; }
.ydg-week { display: flex; gap: 9px; }
.ydg-week div { display: grid; justify-items: center; gap: 6px; font-size: 12.5px; opacity: 0.95; }
.ydg-week i { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 999px; border: 2px solid color-mix(in srgb, var(--home-paper) 32%, transparent); font-style: normal; font-size: 13px; font-weight: 700; }
.ydg-week .is-met i { background: #e3a63f; border-color: #e3a63f; color: #2c1a0c; }
.ydg-week .is-today { font-weight: 800; }
@media (prefers-reduced-motion: reduce) { .ydg-ring .is-value { transition: none; } }
`;
