"use client";

import { useEffect } from "react";

const REVEAL_STYLES = `
[data-reveal-root] > section.is-waiting { animation: none; opacity: 0; transform: translateY(32px); }
[data-reveal-root] > section.is-shown {
  animation: ink-rise 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: 0s;
}
`;

/**
 * Home sections below the first screen rise into place as they scroll into
 * view, instead of all playing their entrance at load where nobody sees it.
 * Sections already on screen are left alone, nothing hides before JavaScript
 * runs, and readers who ask for less motion get none.
 */
export function ScrollReveal() {
  useEffect(() => {
    const root = document.querySelector("[data-reveal-root]");
    if (
      !root ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const below = Array.from(root.querySelectorAll<HTMLElement>(":scope > section")).filter(
      (section) => section.getBoundingClientRect().top > window.innerHeight,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = entry.target as HTMLElement;
          section.classList.remove("is-waiting");
          section.classList.add("is-shown");
          observer.unobserve(section);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );

    for (const section of below) {
      section.classList.add("is-waiting");
      observer.observe(section);
    }

    return () => {
      observer.disconnect();
      for (const section of below) section.classList.remove("is-waiting");
    };
  }, []);

  return <style>{REVEAL_STYLES}</style>;
}
