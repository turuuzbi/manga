"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { History, Search, X } from "lucide-react";
import { thumb } from "@/lib/thumb";
import { STATUS_LABELS, type MangaStatusValue } from "@/app/_components/MangaPosterCard";

type Suggestion = {
  id: string;
  title: string;
  author: string | null;
  status: MangaStatusValue;
  cover: string | null;
};

const recentStorageKey = "yume-recent-searches";
const MAX_RECENT = 6;

function readRecent(): string[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(recentStorageKey) ?? "[]");
    return Array.isArray(value)
      ? value.filter((entry): entry is string => typeof entry === "string").slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

function writeRecent(entries: string[]) {
  try {
    window.localStorage.setItem(recentStorageKey, JSON.stringify(entries.slice(0, MAX_RECENT)));
  } catch {
    // Storage blocked: nothing to show next time.
  }
}

/** Asked for once per visit, the first time a search box is opened. */
let popularRequest: Promise<Suggestion[]> | null = null;

function loadPopular() {
  popularRequest ??= fetch("/api/search?popular=1")
    .then((response) => response.json() as Promise<{ results?: Suggestion[] }>)
    .then((data) => data.results ?? [])
    .catch(() => {
      popularRequest = null;
      return [];
    });
  return popularRequest;
}

/**
 * The top bar's search box. Typing two or more letters shows up to six
 * matching series under the box; Enter with nothing picked still goes to the
 * full library search, so it works without JavaScript too. Before anything is
 * typed the panel offers the last searches and the most read series.
 */
export function SearchSuggest({
  placeholder,
  className,
  inputClassName,
  inputStyle,
  iconTop,
  onFocusChange,
  autoFocus = false,
  inline = false,
  onDone,
}: {
  placeholder: string;
  className?: string;
  inputClassName?: string;
  inputStyle?: CSSProperties;
  iconTop?: number;
  onFocusChange?: (focused: boolean) => void;
  autoFocus?: boolean;
  /** The panel sits in the page under the box (the phone search screen) and stays open. */
  inline?: boolean;
  /** Called when a result was picked or Escape pressed. */
  onDone?: () => void;
}) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(inline);
  const [recent, setRecent] = useState<string[]>([]);
  const [popular, setPopular] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as { results?: Suggestion[] };
        setResults(data.results ?? []);
        setActive(-1);
      } catch (error) {
        if ((error as Error)?.name !== "AbortError") {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 220);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    setRecent(readRecent());
    void loadPopular().then((results) => {
      if (!cancelled) setPopular(results);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || inline) return;

    function handlePointer(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointer);
    return () => document.removeEventListener("pointerdown", handlePointer);
  }, [open, inline]);

  const trimmed = query.trim();
  const isSearching = trimmed.length >= 2;
  const showPanel = open && (isSearching || recent.length > 0 || popular.length > 0);
  // The arrow keys walk whichever list is up.
  const listed = isSearching ? results : popular;

  function remember(text: string) {
    const value = text.trim();
    if (value.length < 2) return;
    writeRecent([value, ...readRecent().filter((entry) => entry.toLowerCase() !== value.toLowerCase())]);
  }

  function go(id: string) {
    if (isSearching) remember(trimmed);
    if (!inline) setOpen(false);
    setQuery("");
    onDone?.();
    router.push(`/manga/${id}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (inline) onDone?.();
      else setOpen(false);
      return;
    }

    if (!showPanel || listed.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % listed.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index <= 0 ? listed.length - 1 : index - 1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      go(listed[active].id);
    }
  }

  return (
    <form
      ref={wrapRef}
      action="/manga"
      role="search"
      className={`yu-suggest${inline ? " is-inline" : ""} ${className ?? ""}`}
      // The form then opens the library page itself, so nothing is closed here.
      onSubmit={() => remember(trimmed)}
    >
      <Search
        size={13}
        style={{
          position: "absolute",
          left: 12,
          top: iconTop,
          color: "var(--manga-muted-2)",
          pointerEvents: "none",
        }}
      />
      <input
        type="search"
        name="q"
        aria-label="Хайх"
        placeholder={placeholder}
        autoComplete="off"
        autoFocus={autoFocus}
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => {
          setOpen(true);
          onFocusChange?.(true);
        }}
        onBlur={() => onFocusChange?.(false)}
        onKeyDown={handleKeyDown}
        className={inputClassName}
        style={inputStyle}
      />
      {inline && query ? (
        <button type="button" className="yu-suggest-clear" aria-label="Арилгах" onClick={() => setQuery("")}>
          <X size={17} />
        </button>
      ) : null}

      {showPanel ? (
        <div className="yu-suggest-panel">
          {!isSearching && recent.length > 0 ? (
            <div className="yu-recent">
              <p className="yu-suggest-head">
                Сүүлд хайсан
                <button
                  type="button"
                  onClick={() => {
                    writeRecent([]);
                    setRecent([]);
                  }}
                >
                  Арилгах
                </button>
              </p>
              <div className="yu-recent-list">
                {recent.map((entry) => (
                  <button key={entry} type="button" onClick={() => setQuery(entry)}>
                    <History size={13} />
                    {entry}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {!isSearching && popular.length > 0 ? (
            <p className="yu-suggest-head">Их уншигддаг</p>
          ) : null}
          <ul id={listId} role="listbox" aria-label={isSearching ? "Хайлтын санал" : "Их уншигддаг"}>
            {listed.map((item, index) => {
              const cover = thumb(item.cover, 128);

              return (
                <li
                  key={item.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                >
                  <a
                    href={`/manga/${item.id}`}
                    className={`yu-suggest-item${index === active ? " is-active" : ""}`}
                    onMouseEnter={() => setActive(index)}
                    onClick={(event) => {
                      event.preventDefault();
                      go(item.id);
                    }}
                  >
                    <span className="yu-suggest-cover">
                      {cover ? <img src={cover} alt="" loading="lazy" /> : null}
                    </span>
                    <span className="yu-suggest-text">
                      <span className="yu-suggest-title">{item.title}</span>
                      <span className="yu-suggest-meta">
                        {[item.author, STATUS_LABELS[item.status]]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          {isSearching && !loading && results.length === 0 ? (
            <p className="yu-suggest-empty">Илэрц олдсонгүй</p>
          ) : null}
          {isSearching && loading && results.length === 0 ? (
            <p className="yu-suggest-empty">Хайж байна...</p>
          ) : null}

          {isSearching ? (
            <button type="submit" className="yu-suggest-all">
              «{trimmed}» бүх илэрцийг харах
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
