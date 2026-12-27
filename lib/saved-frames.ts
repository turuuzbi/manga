/**
 * Pages a reader kept ("Миний кадрууд"), stored in this browser only. Nothing
 * goes to the server, so it works signed out and costs no database time; the
 * album page says that it stays on this device.
 */

export type SavedFrame = {
  /** The page's id. */
  id: string;
  imageUrl: string;
  width: number | null;
  height: number | null;
  /** The part of a tall page that was on screen, 0–1 from its top. */
  focus: number;
  mangaId: string;
  mangaName: string;
  chapterId: string;
  chapterNumber: number;
  pageNumber: number;
  savedAt: number;
};

const storageKey = "yume-frames";
const changeEvent = "yume-frames-change";
/** Oldest go first past this. */
const MAX_FRAMES = 200;

const EMPTY: SavedFrame[] = [];
let cachedRaw: string | null | undefined;
let cachedFrames: SavedFrame[] = EMPTY;

function isFrame(value: unknown): value is SavedFrame {
  const frame = value as Partial<SavedFrame> | null;
  return (
    typeof frame?.id === "string" &&
    typeof frame.imageUrl === "string" &&
    frame.imageUrl.startsWith("https://") &&
    typeof frame.mangaId === "string" &&
    typeof frame.mangaName === "string" &&
    typeof frame.chapterId === "string" &&
    typeof frame.chapterNumber === "number"
  );
}

/** Newest first. The same array comes back while nothing changed. */
export function readFrames(): SavedFrame[] {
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
      cachedFrames = Array.isArray(value) ? value.filter(isFrame) : EMPTY;
    } catch {
      cachedFrames = EMPTY;
    }
  }
  return cachedFrames;
}

export function serverFrames(): SavedFrame[] {
  return EMPTY;
}

export function subscribeFrames(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

function write(frames: SavedFrame[]): boolean {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(frames.slice(0, MAX_FRAMES)));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(changeEvent));
  return true;
}

export function removeFrame(id: string): boolean {
  return write(readFrames().filter((frame) => frame.id !== id));
}

/** Keeps the page, or lets it go if it was kept already. Null when storage is blocked. */
export function toggleFrame(frame: SavedFrame): "saved" | "removed" | null {
  const frames = readFrames();
  if (frames.some((entry) => entry.id === frame.id)) {
    return removeFrame(frame.id) ? "removed" : null;
  }
  return write([frame, ...frames]) ? "saved" : null;
}
