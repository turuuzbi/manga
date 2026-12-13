"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { thumb } from "@/lib/thumb";
import { STATUS_LABELS, type MangaStatusValue } from "@/app/_components/MangaPosterCard";

type Suggestion = {
  id: string;
  title: string;
  author: string | null;
  status: MangaStatusValue;
  cover: string | null;
};

/**
 * The top bar's search box. Typing two or more letters shows up to six
 * matching series under the box; Enter with nothing picked still goes to the
 * full library search, so it works without JavaScript too.
 */
export function SearchSuggest({
  placeholder,
  className,
  inputClassName,
  inputStyle,
  iconTop,
  onFocusChange,
}: {
  placeholder: string;
  className?: string;
  inputClassName?: string;
  inputStyle?: CSSProperties;
  iconTop?: number;
  onFocusChange?: (focused: boolean) => void;
}) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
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

    function handlePointer(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointer);
    return () => document.removeEventListener("pointerdown", handlePointer);
  }, [open]);

  const trimmed = query.trim();
  const showPanel = open && trimmed.length >= 2;

  function go(id: string) {
    setOpen(false);
    setQuery("");
    router.push(`/manga/${id}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (!showPanel || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      go(results[active].id);
    }
  }

  return (
    <form
      ref={wrapRef}
      action="/manga"
      role="search"
      className={`yu-suggest ${className ?? ""}`}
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
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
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

      {showPanel ? (
        <div className="yu-suggest-panel">
          <ul id={listId} role="listbox" aria-label="Хайлтын санал">
            {results.map((item, index) => {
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

          {!loading && results.length === 0 ? (
            <p className="yu-suggest-empty">Илэрц олдсонгүй</p>
          ) : null}
          {loading && results.length === 0 ? (
            <p className="yu-suggest-empty">Хайж байна...</p>
          ) : null}

          <button type="submit" className="yu-suggest-all">
            «{trimmed}» бүх илэрцийг харах
          </button>
        </div>
      ) : null}
    </form>
  );
}
