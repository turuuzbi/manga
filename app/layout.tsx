import { type Metadata, type Viewport } from "next";
import { Cormorant_Garamond, Onest, Philosopher } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { mongolianLocalization } from "@/lib/clerk-auth-ui";
import {
  DEFAULT_THEME,
  SEASONAL_CONFIG,
  THEMES,
  THEME_STORAGE_KEY,
} from "@/lib/theme";
import { USER_BG_STORAGE_KEY } from "@/lib/news-client";
import { NewsNotifier } from "@/app/_components/NewsNotifier";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

/**
 * The site's three faces, self-hosted at build time. Every one carries the full
 * Mongolian alphabet: `cyrillic` holds the shared letters and `cyrillic-ext`
 * holds Ө/ө/Ү/ү. (The faces used before had only one of the two, or neither,
 * so a word like "үргэлжлүүлэн" was drawn in two different fonts.)
 *
 *   --font-display  titles
 *   --font-body     reading text, buttons, menus
 *   --font-label    small captions beside titles
 */
const display = Cormorant_Garamond({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  // Eight files; the browser fetches only the ones a heading draws from.
  preload: false,
  variable: "--font-display",
});

const body = Onest({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  display: "swap",
  variable: "--font-body",
});

const label = Philosopher({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
  variable: "--font-label",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "mn_MN",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: ["/yume-logo.jpeg"],
  },
  // Home-screen app on iPhone (the manifest covers Android and desktop).
  appleWebApp: {
    capable: true,
    title: "ЮҮМЭ",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#e8637e",
};

/**
 * Deliberately free of `auth()` and any database access. This layout wraps every
 * route, so a call here would cost a round trip on every request — and would opt
 * the whole app out of static rendering. Pages that show the floating account
 * dock render it themselves with the admin flag they already have.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      afterSignOutUrl="/"
      localization={mongolianLocalization as never}
    >
      <html lang="mn" className={`${display.variable} ${body.variable} ${label.variable}`} suppressHydrationWarning>
        <body className="antialiased">
          {/* Runs before paint so the saved theme is on <html> for the first
              frame — otherwise the page flashes light before hydration. The
              theme list comes from lib/theme so it cannot drift from the
              header's cycle order. The seasonal rule (isChristmasEnabled in
              lib/theme) is repeated here from the same config, because the
              date has to be read in the browser: this layout is static. The
              reader's applied background (cached by lib/news-client) goes on
              in the same pass for the same reason. */}
          <script
            dangerouslySetInnerHTML={{
              __html: `
                try {
                  var themes = ${JSON.stringify(THEMES)};
                  var season = ${JSON.stringify(SEASONAL_CONFIG)};
                  var month = new Date(Date.now() + season.offsetHours * 36e5).getUTCMonth();
                  var christmas =
                    season.setting === "christmas" ||
                    (season.setting === "auto" && season.months.indexOf(month) !== -1);
                  var saved = null;
                  try { saved = window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch (error) {}
                  var theme =
                    themes.indexOf(saved) === -1 || (saved === "christmas" && !christmas)
                      ? (christmas ? "christmas" : ${JSON.stringify(DEFAULT_THEME)})
                      : saved;
                  document.documentElement.dataset.theme = theme;
                  if (christmas) document.documentElement.dataset.season = "christmas";
                  var bg = window.localStorage.getItem(${JSON.stringify(USER_BG_STORAGE_KEY)});
                  if (bg && /^https:\\/\\//.test(bg)) {
                    document.documentElement.style.setProperty(
                      "--user-bg-image",
                      'url("' + bg.replace(/["\\\\\\n\\r]/g, "") + '")'
                    );
                    document.documentElement.dataset.userBg = "on";
                  }
                } catch (error) {}
              `,
            }}
          />
          {children}
          {/* Client-only: fetches its own state after load, so this layout
              stays free of auth() and database access. */}
          <NewsNotifier />
        </body>
      </html>
    </ClerkProvider>
  );
}
