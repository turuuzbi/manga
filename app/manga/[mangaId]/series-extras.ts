/** Styles for the reading progress, readers' reactions, number grid and story picture. */
export const SERIES_EXTRA_STYLES = `
/* Progress */
.yd-progress {
  display: flex; align-items: center; gap: 18px;
  margin-bottom: 26px; padding-bottom: 24px; border-bottom: 1px solid var(--home-line);
}
.yd-ring { position: relative; flex: none; width: 84px; height: 84px; }
.yd-ring svg { display: block; width: 100%; height: 100%; transform: rotate(-90deg); }
.yd-ring circle { fill: none; stroke-width: 8; }
.yd-ring .is-track { stroke: color-mix(in srgb, var(--home-plum-soft) 20%, transparent); }
.yd-ring .is-value { stroke: var(--home-rose-deep); stroke-linecap: round; }
.yd-ring span {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 19px; color: var(--home-plum);
}
.yd-progress-main { font-size: 17px; font-weight: 700; line-height: 1.35; color: var(--home-plum); }
.yd-progress-sub { margin-top: 4px; font-size: 14px; line-height: 1.5; color: var(--home-plum-soft); }

/* Filters and the two list shapes */
.yume-detail .yd-chapter-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: -8px 0 20px; }
.yume-detail .yd-filter {
  min-height: 38px; padding: 0 15px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--home-line-strong); background: transparent;
  font: inherit; font-size: 13.5px; font-weight: 600; color: var(--home-plum);
}
.yume-detail .yd-filter:hover { border-color: var(--home-rose); }
.yume-detail .yd-filter[aria-pressed="true"] { background: var(--home-plum); border-color: var(--home-plum); color: var(--home-paper); }
.yume-detail .yd-shapes { display: flex; margin-left: auto; border: 1px solid var(--home-line-strong); border-radius: 12px; overflow: hidden; }
.yume-detail .yd-shapes button {
  display: flex; align-items: center; justify-content: center; width: 42px; height: 38px;
  border: 0; background: none; color: var(--home-plum-soft); cursor: pointer;
}
.yume-detail .yd-shapes button[aria-pressed="true"] { background: var(--home-plum); color: var(--home-paper); }
.yume-detail :is(.yd-filter, .yd-shapes button, .yd-num):focus-visible { outline: 3px solid var(--home-gold); outline-offset: 2px; }

.yume-detail .yd-nums { display: grid; grid-template-columns: repeat(auto-fill, minmax(50px, 1fr)); gap: 7px; }
.yume-detail .yd-num {
  position: relative; display: flex; align-items: center; justify-content: center;
  height: 46px; border-radius: 11px; text-decoration: none;
  border: 1px solid var(--home-line-strong); background: var(--home-paper);
  font-size: 15px; font-weight: 700; color: var(--home-plum);
}
.yume-detail .yd-num:hover { border-color: var(--home-rose-deep); color: var(--home-rose-deep); }
.yume-detail .yd-num.is-read { background: color-mix(in srgb, var(--home-rose) 16%, var(--home-paper)); border-color: transparent; color: var(--home-plum-soft); }
.yume-detail .yd-num.is-last { border: 2px solid var(--home-rose-deep); color: var(--home-rose-deep); }
.yume-detail .yd-num.is-gap { border-style: dashed; background: none; color: var(--home-plum-soft); font-weight: 500; font-size: 12.5px; opacity: 0.75; }
.yume-detail .yd-num svg { position: absolute; top: 4px; right: 4px; color: var(--home-gold); }
.yume-detail .yd-num-new { position: absolute; top: 5px; left: 5px; width: 7px; height: 7px; border-radius: 999px; background: #d63a5c; }
.yume-detail .yd-legend { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 16px; font-size: 13px; color: var(--home-plum-soft); }
.yume-detail .yd-legend span { display: inline-flex; align-items: center; gap: 7px; }
.yume-detail .yd-legend i { width: 14px; height: 14px; border-radius: 4px; }

/* Reactions */
.yd-mood { display: grid; gap: 26px 48px; }
@media (min-width: 860px) { .yd-mood { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); } }
.yd-mood-rows { display: grid; gap: 11px; }
.yd-mood-row { display: grid; grid-template-columns: 30px 82px minmax(0, 1fr) 38px; align-items: center; gap: 10px; font-size: 14px; color: var(--home-plum); }
.yd-mood-row > span:first-child { font-size: 21px; line-height: 1; }
.yd-mood-bar { height: 12px; border-radius: 999px; overflow: hidden; background: color-mix(in srgb, var(--home-plum-soft) 15%, transparent); }
.yd-mood-bar i { display: block; height: 100%; border-radius: inherit; background: var(--home-rose-deep); }
.yd-mood-row b { text-align: right; font-variant-numeric: tabular-nums; }
.yd-peaks-title { margin-bottom: 10px; font-size: 14px; font-weight: 700; color: var(--home-plum); }
.yd-peak {
  display: flex; align-items: center; gap: 12px; padding: 10px 0;
  border-top: 1px solid var(--home-line); color: var(--home-plum); text-decoration: none; font-size: 15px; font-weight: 600;
}
.yd-peak span:first-child { font-size: 24px; line-height: 1; }
.yd-peak small { margin-left: auto; font-size: 13px; font-weight: 500; color: var(--home-plum-soft); }
.yd-peak:hover { color: var(--home-rose-deep); }

/* Story picture */
.yds { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 14px; background: rgba(14, 9, 12, 0.84); }
.yds-box {
  display: grid; gap: 16px; justify-items: center; width: 100%; max-width: 430px; max-height: 100%; overflow-y: auto;
  padding: 16px 18px 20px; border-radius: 22px; background: var(--home-paper); color: var(--home-plum);
}
.yds-head { display: flex; align-items: center; justify-content: space-between; width: 100%; font-size: 17px; font-weight: 700; }
.yds-head button { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border: 0; border-radius: 999px; background: none; color: inherit; cursor: pointer; }
.yds-picture { width: min(258px, 60vw, 34vh); aspect-ratio: 9 / 16; border-radius: 16px; overflow: hidden; background: #2a1a20; box-shadow: 0 18px 40px -18px rgba(0, 0, 0, 0.6); }
.yds-picture img { display: block; width: 100%; height: 100%; }
.yds-picture p { padding: 24px 18px; font-size: 14px; color: #fff7ee; }
.yds-says { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.yds-says button, .yds-actions button {
  min-height: 42px; padding: 0 16px; border-radius: 999px; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600;
  border: 1px solid var(--home-line-strong); background: none; color: var(--home-plum);
  display: inline-flex; align-items: center; gap: 8px;
}
.yds-says button[aria-pressed="true"] { background: var(--home-plum); border-color: var(--home-plum); color: var(--home-paper); }
.yds-actions { display: flex; gap: 10px; }
.yds-actions button:first-child { background: #a8293f; border-color: transparent; color: #fff; padding: 0 22px; }
.yds-actions button:disabled { opacity: 0.5; cursor: default; }
.yds button:focus-visible { outline: 3px solid var(--home-gold); outline-offset: 2px; }
`;
