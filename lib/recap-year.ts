/** The yearly recap ("Миний 2026"): which year, where, and when it is offered. */
export const RECAP_YEAR = 2026;
export const RECAP_PATH = "/2026";
/** Reading has been recorded since July 2026, so the chart starts there. */
export const RECAP_FIRST_MONTH = 7;

const UB_OFFSET = "+08:00";
/** The year itself, on Ulaanbaatar time. */
export const RECAP_START = new Date(`${RECAP_YEAR}-01-01T00:00:00${UB_OFFSET}`);
export const RECAP_END = new Date(`${RECAP_YEAR + 1}-01-01T00:00:00${UB_OFFSET}`);

/**
 * The homepage band shows from Dec 20 to Jan 14. Not longer: a chapter keeps
 * only its latest open, so re-reads in the new year slowly leave the old one.
 */
const BAND_FROM = new Date(`${RECAP_YEAR}-12-20T00:00:00${UB_OFFSET}`);
const BAND_UNTIL = new Date(`${RECAP_YEAR + 1}-01-15T00:00:00${UB_OFFSET}`);

export function isRecapSeason(now: Date = new Date()): boolean {
  return now >= BAND_FROM && now < BAND_UNTIL;
}
