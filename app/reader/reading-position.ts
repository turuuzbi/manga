/**
 * Where a reader stopped inside a chapter, kept in this browser only. Lets the
 * reader offer to carry on from the same spot after a closed tab or a phone
 * that dropped the page.
 */

export type ReadingPosition = {
  /** Zero-based page. */
  page: number;
  /** How far down that page the top of the screen was, 0–1. */
  offset: number;
};

type StoredPosition = ReadingPosition & { at: number };

const storageKey = "manga-reader-positions";
/** Oldest entries go first once there are more than this. */
const MAX_ENTRIES = 40;

function readAll(): Record<string, StoredPosition> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}");
    return value && typeof value === "object"
      ? (value as Record<string, StoredPosition>)
      : {};
  } catch {
    return {};
  }
}

function writeAll(entries: Record<string, StoredPosition>) {
  try {
    const kept = Object.entries(entries)
      .sort(([, left], [, right]) => (right.at ?? 0) - (left.at ?? 0))
      .slice(0, MAX_ENTRIES);
    window.localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Storage blocked or full: the reader just starts from the top next time.
  }
}

/** The saved spot, or null when it is too near the start or end to matter. */
export function loadPosition(chapterId: string, pageCount: number): ReadingPosition | null {
  const saved = readAll()[chapterId];
  if (!saved || !Number.isInteger(saved.page) || !Number.isFinite(saved.offset)) {
    return null;
  }

  const done = (saved.page + saved.offset) / Math.max(pageCount, 1);
  return saved.page >= 0 && saved.page < pageCount && done >= 0.06 && done <= 0.97
    ? { page: saved.page, offset: Math.min(Math.max(saved.offset, 0), 1) }
    : null;
}

export function savePosition(chapterId: string, position: ReadingPosition) {
  const entries = readAll();
  entries[chapterId] = { ...position, at: Date.now() };
  writeAll(entries);
}

export function clearPosition(chapterId: string) {
  const entries = readAll();
  if (chapterId in entries) {
    delete entries[chapterId];
    writeAll(entries);
  }
}
