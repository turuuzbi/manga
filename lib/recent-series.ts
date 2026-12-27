/**
 * Series pages opened in this browser ("Саяхан үзсэн"), newest first. Kept in
 * the browser only, so visitors without an account have it too and no visit
 * writes to the database.
 */
export type RecentSeries = { id: string; title: string; coverUrl: string | null };

const storageKey = "yume-recent-series";
const MAX_SERIES = 14;

const EMPTY: RecentSeries[] = [];
let cachedRaw: string | null | undefined;
let cachedSeries: RecentSeries[] = EMPTY;

export function readRecentSeries(): RecentSeries[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    return EMPTY;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const value: unknown = JSON.parse(raw ?? "[]");
      cachedSeries = Array.isArray(value)
        ? value.filter(
            (entry): entry is RecentSeries =>
              typeof entry?.id === "string" && typeof entry?.title === "string",
          )
        : EMPTY;
    } catch {
      cachedSeries = EMPTY;
    }
  }
  return cachedSeries;
}

export function serverRecentSeries(): RecentSeries[] {
  return EMPTY;
}

export function subscribeRecentSeries(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function rememberSeries(series: RecentSeries) {
  try {
    const next = [series, ...readRecentSeries().filter((entry) => entry.id !== series.id)];
    window.localStorage.setItem(storageKey, JSON.stringify(next.slice(0, MAX_SERIES)));
  } catch {
    // Storage blocked: the row on the home page just stays away.
  }
}
