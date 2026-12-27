import Link from "next/link";
import { Instagram } from "lucide-react";
import { SCHEDULE_HREF } from "@/lib/schedule";
import { FloatingActions } from "@/app/_components/FloatingActions";
import { AccentPicker } from "@/app/_components/AccentPicker";
import { MadeBy } from "@/app/_components/MadeBy";
import { InstallAppButton } from "@/app/_components/InstallAppButton";
import { PhoneTabBar } from "@/app/_components/PhoneTabBar";

const INSTAGRAM_HANDLE = "yume_orchuulagch";

const FOOTER_LINKS = [
  { label: "Сан", href: "/manga" },
  { label: "Төрлүүд", href: "/genres" },
  { label: "Сүүлийн шинэчлэл", href: "/updates" },
  { label: "Шилдэг", href: "/ranking" },
  { label: "Мэдээ", href: "/news" },
  { label: "Хуваарь", href: SCHEDULE_HREF },
  { label: "Хөзөр татах", href: "/pick" },
  { label: "Миний кадрууд", href: "/frames" },
  { label: "Багц", href: "/subscribe" },
  { label: "Нууцлалын бодлого", href: "/privacy" },
];

const FOOTER_STYLES = `
/* Short pages (an empty schedule, one news post) keep the footer near the
   bottom of the screen instead of halfway up it. */
main:has(+ .yume-footer) { min-height: calc(100svh - 250px); }
.yume-footer {
  position: relative; z-index: 10;
  margin-top: 8px;
  border-top: 1px solid var(--home-line);
  font-family: var(--font-body), sans-serif;
  color: var(--home-plum-soft);
}
.yume-footer-inner {
  max-width: 80rem; margin: 0 auto;
  padding: 28px 16px 36px;
  display: flex; flex-wrap: wrap; align-items: center;
  justify-content: space-between; gap: 18px 28px;
}
@media (min-width: 768px) { .yume-footer-inner { padding: 32px 32px 40px; } }
.yume-footer-brand {
  font-family: var(--font-display), serif; font-weight: 700; font-style: italic;
  font-size: 20px; color: var(--home-plum); text-decoration: none;
}
.yume-footer-copy { font-size: 12px; margin-top: 2px; }
.yume-footer nav { display: flex; flex-wrap: wrap; gap: 8px 18px; }
.yume-footer a.yume-footer-link {
  font-family: var(--font-label), serif; font-size: 13px; letter-spacing: 0.04em;
  color: var(--home-plum-soft); text-decoration: none;
  transition: color 0.2s;
}
.yume-footer a.yume-footer-link:hover,
.yume-footer a.yume-footer-link:focus-visible { color: var(--home-rose-deep); }
.yume-footer a.yume-footer-social {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 13px; border-radius: 999px;
  border: 1px solid var(--home-line-strong);
  font-size: 13px; font-weight: 600;
  color: var(--home-plum); text-decoration: none;
  transition: border-color 0.2s, color 0.2s;
}
.yume-footer a.yume-footer-social:hover,
.yume-footer a.yume-footer-social:focus-visible {
  border-color: var(--home-rose); color: var(--home-rose-deep);
}
.yume-footer-end { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.yac { display: flex; align-items: center; margin-right: 6px; font-size: 13px; font-weight: 600; }
.yac > span { margin-right: 6px; }
.yac button { display: flex; align-items: center; justify-content: center; width: 32px; height: 40px; padding: 0; border: 0; background: none; cursor: pointer; }
.yac i { display: block; width: 18px; height: 18px; border-radius: 999px; transition: transform 0.2s; }
.yac button:hover i { transform: scale(1.18); }
.yac button[aria-pressed="true"] i { box-shadow: 0 0 0 2px var(--home-paper, #fff), 0 0 0 4px currentColor; }
.yac button { color: var(--home-plum); }
.yac button:focus-visible { outline: 2px solid var(--home-gold); outline-offset: -2px; border-radius: 10px; }
.yume-install { position: relative; }
.yume-footer .yume-install-btn {
  display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
  padding: 7px 13px; border-radius: 999px; border: 1px solid transparent;
  font: inherit; font-size: 13px; font-weight: 600; color: #fff;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
}
.yume-install-help {
  position: absolute; right: 0; bottom: calc(100% + 10px); width: 250px;
  padding: 14px 30px 14px 14px; border-radius: 16px;
  border: 1px solid var(--home-line-strong); background: var(--home-paper);
  box-shadow: 0 16px 40px rgba(60, 30, 50, 0.18);
  font-size: 13px; line-height: 1.6; color: var(--home-plum);
}
.yume-install-close {
  position: absolute; top: 8px; right: 8px; border: 0; background: none;
  color: var(--home-plum-soft); cursor: pointer;
}
`;

/**
 * The links row at the bottom of the reading pages, with the floating
 * back-to-top button (and, given `shareTitle`, the share button) that goes
 * with them.
 */
export function SiteFooter({ shareTitle }: { shareTitle?: string } = {}) {
  return (
    <footer className="yume-footer">
      <FloatingActions shareTitle={shareTitle} />
      <PhoneTabBar />
      <style>{FOOTER_STYLES}</style>
      <div className="yume-footer-inner">
        <div>
          <Link href="/" className="yume-footer-brand">
            ЮҮМЭ Орчуулагч
          </Link>
          <p className="yume-footer-copy" suppressHydrationWarning>
            © {new Date().getFullYear()} yumemanga.mn
          </p>
          <MadeBy />
        </div>

        <nav aria-label="Сайтын холбоос">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="yume-footer-link">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="yume-footer-end">
        <AccentPicker />
        <InstallAppButton />
        <a
          href={`https://instagram.com/${INSTAGRAM_HANDLE}`}
          target="_blank"
          rel="noreferrer"
          className="yume-footer-social"
        >
          <Instagram size={15} aria-hidden="true" />@{INSTAGRAM_HANDLE}
        </a>
        </div>
      </div>
    </footer>
  );
}
