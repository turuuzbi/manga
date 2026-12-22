"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Clock3, Home, Library, Trophy } from "lucide-react";

const TABS = [
  { label: "Нүүр", href: "/", icon: Home },
  { label: "Сан", href: "/manga", icon: Library },
  { label: "Шинэ", href: "/updates", icon: Clock3 },
  { label: "Шилдэг", href: "/ranking", icon: Trophy },
  { label: "Миний сан", href: "/library", icon: Bookmark },
] as const;

const TAB_STYLES = `
.yume-footer nav.yume-tabbar { display: none; }
@media (max-width: 1023.98px) {
  .yume-footer nav.yume-tabbar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 70;
    display: grid; grid-template-columns: repeat(5, minmax(0, 1fr));
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom, 0px));
    background: color-mix(in srgb, var(--home-paper, #fffaf6) 88%, transparent);
    backdrop-filter: blur(14px) saturate(1.2);
    -webkit-backdrop-filter: blur(14px) saturate(1.2);
    border-top: 1px solid var(--home-line-strong, rgba(0,0,0,0.12));
    box-shadow: 0 -10px 30px -18px rgba(40, 10, 30, 0.5);
  }
  .yume-tab {
    display: flex; flex-direction: column; align-items: center; gap: 3px;
    padding: 5px 0 3px; border-radius: 12px;
    font-family: 'Plus Jakarta Sans', sans-serif; font-size: 10.5px; font-weight: 600;
    color: var(--home-plum-soft, #7a6470); text-decoration: none;
    -webkit-tap-highlight-color: transparent;
    transition: color 0.2s, background 0.2s;
  }
  .yume-tab svg { transition: transform 0.2s; }
  .yume-tab.is-active { color: var(--home-rose-deep, #b8405c); }
  .yume-tab.is-active svg { transform: translateY(-1px); }
  .yume-tab.is-active .yume-tab-dot { opacity: 1; }
  .yume-tab-dot {
    width: 4px; height: 4px; border-radius: 999px; margin-top: -1px;
    background: currentColor; opacity: 0;
  }
  /* Room for the bar under the footer, and the round buttons sit above it. */
  .yume-footer { padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px)); }
  .yume-fab-stack { bottom: calc(80px + env(safe-area-inset-bottom, 0px)) !important; }
}
`;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/manga") return pathname === "/manga" || pathname.startsWith("/manga/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The five main places as a bar along the bottom of the screen on phones and
 * tablets, where the top menu folds into a button. Rendered by SiteFooter, so
 * it is on every browsing page and never in the reader.
 */
export function PhoneTabBar() {
  const pathname = usePathname() ?? "/";

  return (
    <>
      <style>{TAB_STYLES}</style>
      <nav className="yume-tabbar" aria-label="Үндсэн цэс">
        {TABS.map(({ label, href, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={`yume-tab${active ? " is-active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
              {label}
              <span className="yume-tab-dot" aria-hidden="true" />
            </Link>
          );
        })}
      </nav>
    </>
  );
}
